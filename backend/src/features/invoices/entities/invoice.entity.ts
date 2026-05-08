import type { InvoiceItem } from './invoice-item.entity';

export interface Invoice {
  id: number;
  invoiceNumber: string;
  customerId: number;
  totalAmount: string;
  status: string;
  issuedAt: Date;
  items: InvoiceItem[];
  createdAt: Date;
  updatedAt: Date;
}
