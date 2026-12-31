import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { rxResource } from '@angular/core/rxjs-interop';

import { UserRole } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';
import { httpErrorMessage } from '../../../core/http/http-error';
import { DatePipe } from '../../../shared/date.pipe';
import { StatusMessageComponent } from '../../../shared/components/status-message/status-message.component';
import { InventoryTabsComponent } from '../../inventory/inventory-tabs/inventory-tabs.component';
import { warehouseLabel } from '../../inventory/models/inventory.model';
import { PRODUCT_UNIT_LABELS } from '../../products/models/product.model';
import { Invoice, shortProducts } from '../models/invoice.model';
import { InvoiceService } from '../services/invoice.service';

/** /inventory/cover — تغطية فواتير (managers, and a warehouse rep for their warehouse): what to bring in, and the invoices to cover from the warehouse once it's there. */
@Component({
  selector: 'app-short-invoices',
  imports: [DatePipe, InventoryTabsComponent, RouterLink, StatusMessageComponent],
  template: `
    <section class="space-y-6">
      <h1 class="text-2xl font-bold">المخزن</h1>
      <app-inventory-tabs />
      <p class="text-sm text-stormy-teal">فواتير اتباعت بكمية ناقصة. دخّل الصنف المخزن الأول، وبعدين غطّي الفاتورة من هنا.</p>
      @if (productId()) {
        <p class="text-sm">
          فواتير الصنف اللي اخترته بس.
          <a routerLink="/inventory/cover" class="font-semibold text-stormy-teal hover:underline">عرض كل الفواتير</a>
        </p>
      }
      @if (error()) {
        <p role="alert" class="form-error">{{ error() }}</p>
      }

      @if (invoices.isLoading() && !invoices.hasValue()) {
        <app-status-message type="loading" message="جاري تحميل الفواتير..." />
      } @else if (invoices.error()) {
        <app-status-message type="error" message="حدث خطأ أثناء تحميل الفواتير." (retry)="invoices.reload()" />
      } @else if (!shown().length) {
        <app-status-message type="empty" message="مفيش فواتير محتاجة تغطية." />
      } @else {
        <div class="card overflow-x-auto p-0">
          <h2 class="border-b border-stormy-teal-900 px-4 py-3 font-semibold">المطلوب توفيره</h2>
          <table class="w-full text-right text-sm">
            <thead class="table-head">
              <tr>
                <th scope="col" class="px-4 py-2 font-semibold">الصنف</th>
                <th scope="col" class="px-4 py-2 font-semibold">المخزن</th>
                <th scope="col" class="px-4 py-2 font-semibold">يحتاج</th>
                <th scope="col" class="px-4 py-2 font-semibold">الموجود في المخزن</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-stormy-teal-900">
              @for (p of needed(); track $index) {
                <tr>
                  <td class="px-4 py-2">{{ p.name }}{{ p.unit ? ' (' + unitLabels[p.unit] + ')' : '' }}</td>
                  <td class="px-4 py-2">{{ warehouseLabel(p.warehouse) }}</td>
                  <td class="px-4 py-2 font-semibold tabular-nums">{{ p.quantity }}</td>
                  <td class="px-4 py-2 tabular-nums">{{ p.available }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <div class="grid gap-4 lg:grid-cols-2">
          @for (inv of shown(); track inv.id) {
            <article class="card space-y-3">
              <div>
                <h2 class="font-bold">
                  @if (isManager) {
                    <a [routerLink]="['/invoices', inv.id]" class="hover:underline">فاتورة رقم <span dir="ltr">{{ inv.invoiceNumber }}</span></a>
                  } @else {
                    فاتورة رقم <span dir="ltr">{{ inv.invoiceNumber }}</span>
                  }
                </h2>
                <p class="text-sm">{{ inv.customer.name }}</p>
                <p class="text-sm text-stormy-teal">
                  {{ inv.createdBy.name }} ·
                  @if (inv.warehouse) {
                    {{ warehouseLabel(inv.warehouse.name) }} ·
                  }
                  {{ inv.createdAt | date: 'd/M/y h:mm a' }}
                </p>
              </div>
              <ul class="divide-y divide-stormy-teal-900 text-sm">
                @for (item of inv.items; track item.product) {
                  @if (item.shortQuantity) {
                    <li class="flex justify-between gap-3 py-2">
                      <span>{{ item.name }}</span>
                      <span class="shrink-0 tabular-nums">ناقص {{ item.shortQuantity }} · في المخزن {{ item.available }}</span>
                    </li>
                  }
                }
              </ul>
              <button type="button" class="btn-primary" [disabled]="!coverable(inv) || !!busy()" (click)="cover(inv)">
                {{ busy() === inv.id ? 'جاري التغطية...' : !coverable(inv) ? 'الصنف لسه مادخلش المخزن' : coverable(inv) === 'part' ? 'تغطية المتاح' : 'تغطية الفاتورة' }}
              </button>
            </article>
          }
        </div>
      }
    </section>
  `,
})
export class ShortInvoicesComponent {
  private readonly service = inject(InvoiceService);

  /** A warehouse rep can't open invoices. */
  protected readonly isManager = inject(AuthService).hasRole(UserRole.OWNER, UserRole.ADMIN);
  protected readonly unitLabels = PRODUCT_UNIT_LABELS;
  protected readonly warehouseLabel = warehouseLabel;
  protected readonly invoices = rxResource({ stream: () => this.service.getShortInvoices() });
  /** From a product's "تغطية" button on a warehouse page: only its invoices from that warehouse. */
  readonly warehouseId = input<string>();
  readonly productId = input<string>();
  protected readonly shown = computed(() => {
    const [warehouse, product] = [this.warehouseId(), this.productId()];
    return (this.invoices.value() ?? []).filter(
      (inv) =>
        (!warehouse || inv.warehouse?.id === warehouse) &&
        (!product || inv.items.some((i) => i.product === product && i.shortQuantity)),
    );
  });
  protected readonly needed = computed(() => shortProducts(this.shown()));
  protected readonly busy = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);

  /** What the warehouse can cover of it now: all, part, or nothing. */
  protected coverable(inv: Invoice): 'all' | 'part' | null {
    const short = inv.items.filter((i) => i.shortQuantity);
    if (short.every((i) => (i.available ?? 0) >= i.shortQuantity!)) return 'all';
    return short.some((i) => i.available) ? 'part' : null;
  }

  protected cover(inv: Invoice): void {
    if (this.busy()) return;
    this.busy.set(inv.id);
    this.error.set(null);
    this.service.coverInvoice(inv.id).subscribe({
      next: () => {
        this.busy.set(null);
        this.invoices.reload();
      },
      error: (err: unknown) => {
        this.busy.set(null);
        this.error.set(httpErrorMessage(err, `تعذر تغطية فاتورة ${inv.invoiceNumber}. راجع الموجود في المخزن وحاول تاني.`));
        this.invoices.reload(); // the stock or the invoice changed meanwhile
      },
    });
  }
}
