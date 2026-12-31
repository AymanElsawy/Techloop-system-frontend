import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { ProductService } from '../../products/services/product.service';
import { InventoryService } from '../services/inventory.service';
import { StockCountComponent } from './stock-count.component';

const row = (name: string, quantity: number) => ({ product: { id: name, name }, quantity });
const details = {
  warehouse: { id: 'w', name: 'المخزن' },
  stock: [row('صنف المخزن', 20)],
  reps: [{ rep: { id: 'r', name: 'أحمد' }, custody: [row('صنف العهدة', 10)] }],
};

describe('StockCountComponent', () => {
  async function render(repId?: string): Promise<string> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: InventoryService, useValue: { getWarehouse: () => of(details) } },
        { provide: ProductService, useValue: { getProducts: () => of([]) } },
      ],
    });
    const fixture = TestBed.createComponent(StockCountComponent);
    fixture.componentRef.setInput('id', 'w');
    fixture.componentRef.setInput('repId', repId);
    await fixture.whenStable();
    return (fixture.nativeElement as HTMLElement).textContent ?? '';
  }

  it('counts the warehouse stock without a rep', async () => {
    const text = await render();
    expect(text).toContain('صنف المخزن');
    expect(text).not.toContain('صنف العهدة');
  });

  it("counts the rep's custody", async () => {
    const text = await render('r');
    expect(text).toContain('جرد عهدة أحمد');
    expect(text).toContain('صنف العهدة');
    expect(text).not.toContain('صنف المخزن');
  });

  it('never falls back to the warehouse stock for an unknown rep', async () => {
    const text = await render('x');
    expect(text).toContain('مش تابع للمخزن');
    expect(text).not.toContain('صنف المخزن');
  });
});
