import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../../common/database/database.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { InvoicesRepository } from './repositories/invoices.repository';
import { CustomersService } from '../customers/customers.service';
import { ProductsService } from '../products/products.service';

type ProductSnapshot = {
  id: number;
  unitPrice: string;
  stockQty: number;
};

@Injectable()
export class InvoicesService {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly invoicesRepository: InvoicesRepository,
    private readonly customersService: CustomersService,
    private readonly productsService: ProductsService,
  ) {}

  async create(createInvoiceDto: CreateInvoiceDto) {
    await this.customersService.findOne(createInvoiceDto.customerId);

    const productsById = new Map<number, ProductSnapshot>();
    let totalAmount = 0;

    for (const item of createInvoiceDto.items) {
      const product = await this.productsService.findOne(item.productId);
      if (product.stockQty < item.quantity) {
        throw new BadRequestException(
          `Insufficient stock for product ${product.id}`,
        );
      }

      productsById.set(item.productId, product);
      totalAmount += Number(product.unitPrice) * item.quantity;
    }

    const invoiceNumber = `INV-${Date.now()}`;

    return this.databaseService.transaction(async (connection) => {
      const invoice = await this.invoicesRepository.createInvoice(
        {
          invoiceNumber,
          customerId: createInvoiceDto.customerId,
          totalAmount: totalAmount.toFixed(2),
          status: 'issued',
          issuedAt: new Date(),
        },
        connection,
      );

      await this.invoicesRepository.createInvoiceItems(
        createInvoiceDto.items.map((item) => {
          const product = productsById.get(item.productId)!;
          return {
            invoiceId: invoice.id,
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: Number(product.unitPrice).toFixed(2),
            lineTotal: (Number(product.unitPrice) * item.quantity).toFixed(2),
          };
        }),
        connection,
      );

      for (const item of createInvoiceDto.items) {
        await this.databaseService.rawQuery(
          connection,
          'UPDATE products SET stockQty = stockQty - ? WHERE id = ?',
          [item.quantity, item.productId],
        );
      }

      return this.invoicesRepository.findById(invoice.id, connection);
    });
  }

  findAll() {
    return this.invoicesRepository.findAll();
  }

  async findOne(id: number) {
    const invoice = await this.invoicesRepository.findById(id);
    if (!invoice) {
      throw new NotFoundException(`Invoice ${id} not found`);
    }

    return invoice;
  }
}
