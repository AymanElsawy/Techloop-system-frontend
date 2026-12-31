import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { DatePipe } from '../../../shared/date.pipe';
import { RouterLink } from '@angular/router';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { debounceTime } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';

import { UserRole } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';
import { PagerComponent } from '../../../shared/components/pager/pager.component';
import { StatusMessageComponent } from '../../../shared/components/status-message/status-message.component';
import { pagedResource } from '../../../shared/paged';
import { httpErrorMessage } from '../../../core/http/http-error';
import { PRODUCT_UNIT_LABELS, Product, ProductFilters, ProductUnit, expiryState, isLowStock, unitLabel } from '../models/product.model';
import { ProductService } from '../services/product.service';
import { InventoryTabsComponent } from '../../inventory/inventory-tabs/inventory-tabs.component';

type ActiveFilter = '' | 'true' | 'false';

@Component({
  selector: 'app-product-list',
  imports: [CurrencyPipe, DatePipe, InventoryTabsComponent, PagerComponent, RouterLink, StatusMessageComponent],
  templateUrl: './product-list.component.html',
})
export class ProductListComponent {
  private readonly productService = inject(ProductService);

  protected readonly isManager = inject(AuthService).hasRole(UserRole.OWNER, UserRole.ADMIN);
  protected readonly units = Object.values(ProductUnit);
  protected readonly unitLabels = PRODUCT_UNIT_LABELS;
  protected readonly unitLabel = unitLabel;
  protected readonly isLowStock = isLowStock;
  protected readonly expiryState = expiryState;

  protected readonly search = signal('');
  protected readonly unit = signal<ProductUnit | ''>('');
  protected readonly lowStock = signal(false);
  protected readonly active = signal<ActiveFilter>(this.isManager ? 'true' : '');
  private readonly debouncedSearch = toSignal(toObservable(this.search).pipe(debounceTime(300)), {
    initialValue: '',
  });

  protected readonly hasFilters = computed(
    () => !!(this.search() || this.unit() || this.lowStock() || (this.isManager && this.active() !== 'true')),
  );

  protected readonly products = pagedResource(
    (): ProductFilters => ({
      ...(this.debouncedSearch().trim() && { search: this.debouncedSearch().trim() }),
      ...(this.unit() && { unit: this.unit() as ProductUnit }),
      ...(this.lowStock() && { lowStock: true }),
      ...(this.active() && { active: this.active() === 'true' }),
    }),
    (params) => this.productService.getProductsPage(params),
  );

  protected inputValue(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement).value;
  }

  protected setUnit(event: Event): void {
    this.unit.set(this.inputValue(event) as ProductUnit | '');
  }

  protected setActive(event: Event): void {
    this.active.set(this.inputValue(event) as ActiveFilter);
  }

  protected toggleLowStock(event: Event): void {
    this.lowStock.set((event.target as HTMLInputElement).checked);
  }

  protected clearFilters(): void {
    this.search.set('');
    this.unit.set('');
    this.lowStock.set(false);
    this.active.set(this.isManager ? 'true' : '');
  }

  protected deleteProduct(p: Product): void {
    if (!confirm(`حذف الصنف "${p.name}"؟`)) return;
    this.productService.deleteProduct(p.id).subscribe({
      next: () => this.products.resource.reload(),
      error: (err: unknown) =>
        alert(
          err instanceof HttpErrorResponse && err.status === 409
            ? 'الصنف ده عليه رصيد أو حركات، مينفعش يتحذف. أوقفه من التعديل بدل كده.'
            : httpErrorMessage(err),
        ),
    });
  }
}
