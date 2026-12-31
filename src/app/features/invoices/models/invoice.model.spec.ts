import { InvoiceItem, belowList, shortProducts } from './invoice.model';

describe('belowList', () => {
  it('returns 0 when sold at list price', () => {
    expect(belowList({ listPrice: 100, unitPrice: 100, discountPercent: 0 })).toBe(0);
  });

  it('returns the per-unit difference when sold below list price', () => {
    expect(belowList({ listPrice: 100, unitPrice: 90, discountPercent: 0 })).toBe(10);
  });

  it('applies the line discount before comparing to list price', () => {
    expect(belowList({ listPrice: 100, unitPrice: 100, discountPercent: 10 })).toBe(10);
  });

  it('returns 0 when net price after discount stays at or above list price', () => {
    expect(belowList({ listPrice: 100, unitPrice: 120, discountPercent: 10 })).toBe(0);
  });

  it('returns 0 for old invoices without a list price', () => {
    expect(belowList({ listPrice: null, unitPrice: 90 })).toBe(0);
  });
});

describe('shortProducts', () => {
  const line = (product: string, shortQuantity?: number) => ({ product, name: product, unit: null, shortQuantity, available: 2 }) as InvoiceItem;

  it('sums what is missing per product and warehouse, and skips delivered lines', () => {
    const cairo = { id: 'w1', name: 'القاهرة' };
    const rows = shortProducts([
      { warehouse: cairo, items: [line('a', 3), line('b', 0), line('c')] },
      { warehouse: cairo, items: [line('a', 5)] },
      { warehouse: { id: 'w2', name: 'أسيوط' }, items: [line('a', 1)] },
    ]);
    expect(rows.map((r) => [r.product, r.warehouse, r.quantity, r.available])).toEqual([
      ['a', 'القاهرة', 8, 2],
      ['a', 'أسيوط', 1, 2],
    ]);
  });
});
