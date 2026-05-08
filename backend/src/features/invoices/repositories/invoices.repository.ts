import { Injectable } from '@nestjs/common';
import { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { DatabaseService } from '../../../common/database/database.service';

export interface InvoiceRow extends RowDataPacket {
  id: number;
  invoiceNumber: string;
  customerId: number;
  totalAmount: string;
  status: string;
  issuedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface InvoiceItemRow extends RowDataPacket {
  id: number;
  invoiceId: number;
  productId: number;
  quantity: number;
  unitPrice: string;
  lineTotal: string;
}

export type CreateInvoiceInput = {
  invoiceNumber: string;
  customerId: number;
  totalAmount: string;
  status: string;
  issuedAt: Date;
};

export type CreateInvoiceItemInput = {
  invoiceId: number;
  productId: number;
  quantity: number;
  unitPrice: string;
  lineTotal: string;
};

export type InvoiceWithItems = InvoiceRow & { items: InvoiceItemRow[] };

@Injectable()
export class InvoicesRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async createInvoice(data: CreateInvoiceInput, connection?: PoolConnection) {
    const sql = `INSERT INTO invoices
      (invoiceNumber, customerId, totalAmount, status, issuedAt)
      VALUES (?, ?, ?, ?, ?)`;
    const params = [
      data.invoiceNumber,
      data.customerId,
      data.totalAmount,
      data.status,
      data.issuedAt,
    ];

    const [result] = connection
      ? await this.databaseService.rawQuery<ResultSetHeader>(
          connection,
          sql,
          params,
        )
      : await this.databaseService.execute<ResultSetHeader>(sql, params);

    const invoice = await this.findById(result.insertId, connection);
    if (!invoice) {
      throw new Error('Failed to load created invoice');
    }

    return invoice;
  }

  async createInvoiceItems(
    data: CreateInvoiceItemInput[],
    connection?: PoolConnection,
  ) {
    if (data.length === 0) {
      return;
    }

    const placeholders = data.map(() => '(?, ?, ?, ?, ?)').join(', ');
    const params = data.flatMap((item) => [
      item.invoiceId,
      item.productId,
      item.quantity,
      item.unitPrice,
      item.lineTotal,
    ]);
    const sql = `INSERT INTO invoice_items
      (invoiceId, productId, quantity, unitPrice, lineTotal)
      VALUES ${placeholders}`;

    if (connection) {
      await this.databaseService.rawQuery<ResultSetHeader>(
        connection,
        sql,
        params,
      );
      return;
    }

    await this.databaseService.execute<ResultSetHeader>(sql, params);
  }

  async findAll() {
    const [invoiceRows] = await this.databaseService.query<InvoiceRow[]>(
      'SELECT * FROM invoices ORDER BY id DESC',
    );

    if (invoiceRows.length === 0) {
      return [];
    }

    const invoiceIds = invoiceRows.map((invoice) => invoice.id);
    const placeholders = invoiceIds.map(() => '?').join(', ');
    const [itemRows] = await this.databaseService.query<InvoiceItemRow[]>(
      `SELECT * FROM invoice_items WHERE invoiceId IN (${placeholders}) ORDER BY id ASC`,
      invoiceIds,
    );

    return this.attachItems(invoiceRows, itemRows);
  }

  async findById(id: number, connection?: PoolConnection) {
    const [invoiceRows] = connection
      ? await this.databaseService.rawQuery<InvoiceRow[]>(
          connection,
          'SELECT * FROM invoices WHERE id = ? LIMIT 1',
          [id],
        )
      : await this.databaseService.query<InvoiceRow[]>(
          'SELECT * FROM invoices WHERE id = ? LIMIT 1',
          [id],
        );

    const invoice = invoiceRows[0];
    if (!invoice) {
      return null;
    }

    const [itemRows] = connection
      ? await this.databaseService.rawQuery<InvoiceItemRow[]>(
          connection,
          'SELECT * FROM invoice_items WHERE invoiceId = ? ORDER BY id ASC',
          [id],
        )
      : await this.databaseService.query<InvoiceItemRow[]>(
          'SELECT * FROM invoice_items WHERE invoiceId = ? ORDER BY id ASC',
          [id],
        );

    return { ...invoice, items: itemRows };
  }

  private attachItems(
    invoices: InvoiceRow[],
    items: InvoiceItemRow[],
  ): InvoiceWithItems[] {
    const itemsByInvoice = new Map<number, InvoiceItemRow[]>();

    for (const item of items) {
      const existing = itemsByInvoice.get(item.invoiceId) ?? [];
      existing.push(item);
      itemsByInvoice.set(item.invoiceId, existing);
    }

    return invoices.map((invoice) => ({
      ...invoice,
      items: itemsByInvoice.get(invoice.id) ?? [],
    }));
  }
}
