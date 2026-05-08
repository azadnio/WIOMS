import type { Invoice } from './invoice.entity';

export interface InvoiceItem {
  id: number;
  invoiceId: number;
  productId: number;
  quantity: number;
  unitPrice: string;
  lineTotal: string;
  invoice?: Invoice;
}
