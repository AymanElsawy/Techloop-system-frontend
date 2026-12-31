import { PersonRef } from '../customers/models/customer.model';
import { ProductUnit } from '../products/models/product.model';

export enum ReturnStatus {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
}

export const RETURN_STATUS_LABELS: Record<ReturnStatus, string> = {
  [ReturnStatus.PENDING]: 'مستني الموافقة',
  [ReturnStatus.ACTIVE]: 'معتمد',
  [ReturnStatus.REJECTED]: 'مرفوض',
  [ReturnStatus.CANCELLED]: 'ملغاة',
};

/** فاتورة مرتجع: goods a customer gives back from a sales invoice; reduces their debt. */
export interface SalesReturn {
  id: string;
  number: number;
  invoice: { id: string; invoiceNumber: string; createdAt: string };
  customer: { id: string; name: string; governorate: string; city: string | null; phone: string | null };
  createdBy: PersonRef;
  /** Goods went to this rep's custody; null = the warehouse's main stock. */
  rep: PersonRef | null;
  warehouse: { id: string; name: string };
  items: { product: string; name: string; unit: ProductUnit | null; unitPrice: number; quantity: number; bonusQuantity?: number; total: number }[];
  total: number;
  notes: string | null;
  status: ReturnStatus;
  rejectionReason: string | null;
  reviewedBy: PersonRef | null;
  reviewedAt: string | null;
  cancelReason: string | null;
  cancelledBy: PersonRef | null;
  cancelledAt: string | null;
  createdAt: string;
}

export interface CreateReturnRequest {
  invoiceId: string;
  /** Managers only; defaults to the invoice's warehouse. */
  warehouseId: string | null;
  items: { productId: string; quantity: number; bonusQuantity?: number }[];
  notes: string | null;
}

/** productId -> quantity already returned (active or pending approval). */
export function returnedByProduct(returns: SalesReturn[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const r of returns) {
    if (r.status !== ReturnStatus.ACTIVE && r.status !== ReturnStatus.PENDING) continue;
    for (const i of r.items) map.set(i.product, (map.get(i.product) ?? 0) + i.quantity);
  }
  return map;
}
