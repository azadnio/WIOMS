import { Injectable } from '@nestjs/common';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { DatabaseService } from '../../../common/database/database.service';

export interface UserRow extends RowDataPacket {
  id: number;
  email: string;
  passwordHash: string;
  name: string;
  role: string;
  createdAt: Date;
  updatedAt: Date;
}

export type CreateUserInput = {
  email: string;
  passwordHash: string;
  name: string;
  role: string;
};

export type UpdateUserInput = Partial<CreateUserInput>;

@Injectable()
export class UsersRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async create(data: CreateUserInput) {
    const [result] = await this.databaseService.execute<ResultSetHeader>(
      `INSERT INTO users (email, passwordHash, name, role)
       VALUES (?, ?, ?, ?)`,
      [data.email, data.passwordHash, data.name, data.role],
    );

    return this.findById(result.insertId);
  }

  async findAll() {
    const [rows] = await this.databaseService.query<UserRow[]>(
      'SELECT * FROM users ORDER BY id DESC',
    );
    return rows;
  }

  async findById(id: number) {
    const [rows] = await this.databaseService.query<UserRow[]>(
      'SELECT * FROM users WHERE id = ? LIMIT 1',
      [id],
    );
    return rows[0] ?? null;
  }

  async findByEmail(email: string) {
    const [rows] = await this.databaseService.query<UserRow[]>(
      'SELECT * FROM users WHERE email = ? LIMIT 1',
      [email],
    );
    return rows[0] ?? null;
  }

  async update(id: number, data: UpdateUserInput) {
    const fields: string[] = [];
    const params: unknown[] = [];

    if (data.email !== undefined) {
      fields.push('email = ?');
      params.push(data.email);
    }
    if (data.passwordHash !== undefined) {
      fields.push('passwordHash = ?');
      params.push(data.passwordHash);
    }
    if (data.name !== undefined) {
      fields.push('name = ?');
      params.push(data.name);
    }
    if (data.role !== undefined) {
      fields.push('role = ?');
      params.push(data.role);
    }

    if (fields.length === 0) {
      return this.findById(id);
    }

    params.push(id);
    await this.databaseService.execute<ResultSetHeader>(
      `UPDATE users SET ${fields.join(', ')} WHERE id = ?`,
      params,
    );

    return this.findById(id);
  }

  async remove(id: number) {
    await this.databaseService.execute<ResultSetHeader>(
      'DELETE FROM users WHERE id = ?',
      [id],
    );
  }
}
