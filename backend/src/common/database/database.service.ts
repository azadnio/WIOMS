import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  createPool,
  type FieldPacket,
  type Pool,
  type PoolConnection,
  type QueryResult,
  type RowDataPacket,
} from 'mysql2/promise';

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly pool: Pool;

  constructor(private readonly configService: ConfigService) {
    this.pool = createPool({
      host: this.configService.get<string>('DB_HOST', 'localhost'),
      port: Number(this.configService.get<number>('DB_PORT', 3306)),
      user: this.configService.get<string>('DB_USER', 'root'),
      password: this.configService.get<string>('DB_PASSWORD', ''),
      database: this.configService.get<string>('DB_NAME', 'wioms'),
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      namedPlaceholders: true,
      decimalNumbers: false,
      timezone: 'Z',
    });
  }

  query<T extends RowDataPacket[]>(sql: string, params: unknown[] = []) {
    return this.pool.query<T>(sql, params as any[]);
  }

  execute<T extends QueryResult>(sql: string, params: unknown[] = []) {
    return this.pool.execute<T>(sql, params as any[]);
  }

  async transaction<T>(
    callback: (connection: PoolConnection) => Promise<T>,
  ): Promise<T> {
    const connection = await this.pool.getConnection();
    try {
      await connection.beginTransaction();
      const result = await callback(connection);
      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async rawQuery<T extends QueryResult>(
    connection: PoolConnection,
    sql: string,
    params: unknown[] = [],
  ): Promise<[T, FieldPacket[]]> {
    return connection.query<T>(sql, params as any[]);
  }

  async onModuleDestroy() {
    await this.pool.end();
  }
}
