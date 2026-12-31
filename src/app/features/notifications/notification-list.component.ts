import { Component, inject, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { DatePipe } from '../../shared/date.pipe';
import { RouterLink } from '@angular/router';
import { tap } from 'rxjs';

import { StatusMessageComponent } from '../../shared/components/status-message/status-message.component';
import { pagedResource } from '../../shared/paged';
import { BALANCES_FIXED, INVOICE_COVERED, INVOICE_SHORT, NotificationsService, notificationLink, notificationTitle } from './notifications.service';

/** The dropdown under the bell — latest changes; opening it marks them all read. */
@Component({
  selector: 'app-notification-list',
  imports: [CurrencyPipe, DatePipe, RouterLink, StatusMessageComponent],
  host: { class: 'flex max-h-[min(36rem,calc(100dvh-6rem))] flex-col' },
  template: `
    <h2 class="border-b border-stormy-teal-900 px-4 py-3 font-bold">الإشعارات</h2>

    @if (list.resource.error()) {
      <app-status-message type="error" message="حدث خطأ أثناء تحميل الإشعارات." (retry)="list.resource.reload()" />
    } @else if (list.value(); as page) {
      @if (page.total) {
        <ul #rows class="min-h-0 flex-1 divide-y divide-stormy-teal-900 overflow-y-auto" [attr.aria-busy]="list.resource.isLoading()">
          @for (n of page.items; track n.id) {
            <li>
              <!-- routerLink null = not clickable (CASH_TAKEN) -->
              <a [routerLink]="link(n)" (click)="opened.emit()" class="flex items-start gap-3 px-4 py-3 transition hover:bg-stormy-teal-900/40" [class.pointer-events-none]="!link(n)">
                <span class="mt-2 size-2 shrink-0 rounded-full" [class]="n.readAt ? 'bg-transparent' : 'bg-vibrant-coral-400'" aria-hidden="true"></span>
                <span class="min-w-0 flex-1">
                  <span class="block" [class.font-bold]="!n.readAt" [class.text-vibrant-coral-400]="n.cancelled">
                    {{ title(n) }}
                    @if (!n.readAt) {
                      <span class="sr-only">(جديد)</span>
                    }
                  </span>
                  <span class="block text-sm text-stormy-teal">
                    @if (n.party) {
                      {{ n.party.name }} ·
                    }
                    @if (n.amount !== null) {
                      {{ n.amount | currency: 'EGP' : 'symbol' : '1.0-2' }} ·
                    }
                    @if (n.quantity !== null && !quantityInTitle.includes(n.type)) {
                      {{ n.type === invoiceShort ? 'ناقص' : 'الباقي' }} {{ n.quantity }} ·
                    }
                    @if (n.expiryDate) {
                      الصلاحية {{ n.expiryDate | date: 'd/M/y' }} ·
                    }
                    @if (n.dueDate) {
                      الاستحقاق {{ n.dueDate | date: 'd/M/y' }} ·
                    }
                    @if (n.actor) {
                      بواسطة {{ n.actor.name }} ·
                    }
                    {{ n.createdAt | date: 'd/M/y h:mm a' }}
                  </span>
                </span>
              </a>
            </li>
          }
        </ul>
        @if (page.total > list.limit()) {
          <div class="flex justify-between gap-2 border-t border-stormy-teal-900 px-4 py-2">
            <button type="button" class="btn-outline h-9 px-3" [disabled]="list.page() === 1 || list.resource.isLoading()" (click)="go(-1, rows)">الأحدث</button>
            <button type="button" class="btn-outline h-9 px-3" [disabled]="list.page() * list.limit() >= page.total || list.resource.isLoading()" (click)="go(1, rows)">الأقدم</button>
          </div>
        }
      } @else {
        <app-status-message type="empty" message="مفيش إشعارات لسه." />
      }
    } @else {
      <app-status-message type="loading" message="جاري تحميل الإشعارات..." />
    }
  `,
})
export class NotificationListComponent {
  private readonly notifications = inject(NotificationsService);

  /** A notification was clicked: the layout closes the dropdown. */
  readonly opened = output<void>();

  protected readonly title = notificationTitle;
  protected readonly quantityInTitle: string[] = [BALANCES_FIXED, INVOICE_COVERED];
  protected readonly invoiceShort = INVOICE_SHORT;
  protected readonly link = notificationLink;
  // The list keeps showing what was unread; the server marks everything read once a page with unread ones loads.
  protected readonly list = pagedResource(
    () => ({}),
    (params) =>
      this.notifications
        .getNotificationsPage(params)
        .pipe(tap(({ items }) => items.some((n) => !n.readAt) && this.notifications.markAllRead())),
  );

  protected go(step: number, rows: HTMLElement): void {
    this.list.page.update((p) => p + step);
    rows.scrollTop = 0;
  }
}
