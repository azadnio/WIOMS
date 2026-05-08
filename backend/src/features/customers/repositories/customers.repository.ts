import { Injectable } from '@nestjs/common';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { DatabaseService } from '../../../common/database/database.service';

export interface CustomerRow extends RowDataPacket {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type CreateCustomerInput = {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
};

export type UpdateCustomerInput = Partial<CreateCustomerInput>;

@Injectable()
export class CustomersRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async create(data: CreateCustomerInput) {
    const [result] = await this.databaseService.execute<ResultSetHeader>(
      `INSERT INTO customers (name, email, phone, address)
       VALUES (?, ?, ?, ?)`,
      [data.name, data.email ?? null, data.phone ?? null, data.address ?? null],
    );

    return this.findById(result.insertId);
  }

  async findAll() {
    const [rows] = await this.databaseService.query<CustomerRow[]>(
      'SELECT * FROM customers ORDER BY id DESC',
    );
    return rows;
  }

  async findById(id: number) {
    const [rows] = await this.databaseService.query<CustomerRow[]>(
      'SELECT * FROM customers WHERE id = ? LIMIT 1',
      [id],
    );
    return rows[0] ?? null;
  }

  async update(id: number, data: UpdateCustomerInput) {
    const fields: string[] = [];
    const params: unknown[] = [];

    if (data.name !== undefined) {
      fields.push('name = ?');
      params.push(data.name);
    }
    if (data.email !== undefined) {
      fields.push('email = ?');
      params.push(data.email);
    }
    if (data.phone !== undefined) {
      fields.push('phone = ?');
      params.push(data.phone);
    }
    if (data.address !== undefined) {
      fields.push('address = ?');
      params.push(data.address);
    }

    if (fields.length === 0) {
      return this.findById(id);
    }

    params.push(id);
    await this.databaseService.execute<ResultSetHeader>(
      `UPDATE customers SET ${fields.join(', ')} WHERE id = ?`,
      params,
    );

    return this.findById(id);
  }

  async remove(id: number) {
    await this.databaseService.execute<ResultSetHeader>(
      'DELETE FROM customers WHERE id = ?',
      [id],
    );
  }
}
