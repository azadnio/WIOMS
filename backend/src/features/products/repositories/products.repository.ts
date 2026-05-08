import { Injectable } from '@nestjs/common';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { DatabaseService } from '../../../common/database/database.service';

export interface ProductRow extends RowDataPacket {
  id: number;
  sku: string;
  name: string;
  unitPrice: string;
  stockQty: number;
  createdAt: Date;
  updatedAt: Date;
}

export type CreateProductInput = {
  sku: string;
  name: string;
  unitPrice: string;
  stockQty: number;
};

export type UpdateProductInput = Partial<CreateProductInput>;

@Injectable()
export class ProductsRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async create(data: CreateProductInput) {
    const [result] = await this.databaseService.execute<ResultSetHeader>(
      `INSERT INTO products (sku, name, unitPrice, stockQty)
       VALUES (?, ?, ?, ?)`,
      [data.sku, data.name, data.unitPrice, data.stockQty],
    );

    return this.findById(result.insertId);
  }

  async findAll() {
    const [rows] = await this.databaseService.query<ProductRow[]>(
      'SELECT * FROM products ORDER BY id DESC',
    );
    return rows;
  }

  async findById(id: number) {
    const [rows] = await this.databaseService.query<ProductRow[]>(
      'SELECT * FROM products WHERE id = ? LIMIT 1',
      [id],
    );
    return rows[0] ?? null;
  }

  async update(id: number, data: UpdateProductInput) {
    const fields: string[] = [];
    const params: unknown[] = [];

    if (data.name !== undefined) {
      fields.push('name = ?');
      params.push(data.name);
    }
    if (data.sku !== undefined) {
      fields.push('sku = ?');
      params.push(data.sku);
    }
    if (data.unitPrice !== undefined) {
      fields.push('unitPrice = ?');
      params.push(data.unitPrice);
    }
    if (data.stockQty !== undefined) {
      fields.push('stockQty = ?');
      params.push(data.stockQty);
    }

    if (fields.length === 0) {
      return this.findById(id);
    }

    params.push(id);
    await this.databaseService.execute<ResultSetHeader>(
      `UPDATE products SET ${fields.join(', ')} WHERE id = ?`,
      params,
    );

    return this.findById(id);
  }

  async decreaseStock(id: number, quantity: number) {
    await this.databaseService.execute<ResultSetHeader>(
      'UPDATE products SET stockQty = stockQty - ? WHERE id = ?',
      [quantity, id],
    );

    return this.findById(id);
  }

  async remove(id: number) {
    await this.databaseService.execute<ResultSetHeader>(
      'DELETE FROM products WHERE id = ?',
      [id],
    );
  }
}
