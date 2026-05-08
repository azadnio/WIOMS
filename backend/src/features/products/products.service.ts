import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductsRepository } from './repositories/products.repository';

@Injectable()
export class ProductsService {
  constructor(private readonly productsRepository: ProductsRepository) {}

  async create(createProductDto: CreateProductDto) {
    const allProducts = await this.productsRepository.findAll();
    if (allProducts.some((item) => item.sku === createProductDto.sku)) {
      throw new ConflictException('SKU already exists');
    }

    return this.productsRepository.create({
      ...createProductDto,
      unitPrice: createProductDto.unitPrice.toFixed(2),
    });
  }

  findAll() {
    return this.productsRepository.findAll();
  }

  async findOne(id: number) {
    const product = await this.productsRepository.findById(id);
    if (!product) {
      throw new NotFoundException(`Product ${id} not found`);
    }

    return product;
  }

  async update(id: number, updateProductDto: UpdateProductDto) {
    await this.findOne(id);

    const payload: {
      name?: string;
      sku?: string;
      unitPrice?: string;
      stockQty?: number;
    } = {
      ...(updateProductDto.name !== undefined
        ? { name: updateProductDto.name }
        : {}),
      ...(updateProductDto.sku !== undefined
        ? { sku: updateProductDto.sku }
        : {}),
      ...(updateProductDto.stockQty !== undefined
        ? { stockQty: updateProductDto.stockQty }
        : {}),
      ...(updateProductDto.unitPrice !== undefined
        ? { unitPrice: updateProductDto.unitPrice.toFixed(2) }
        : {}),
    };

    return this.productsRepository.update(id, payload);
  }

  async decreaseStock(id: number, quantity: number) {
    await this.findOne(id);
    return this.productsRepository.decreaseStock(id, quantity);
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.productsRepository.remove(id);
    return { deleted: true };
  }
}
