import { Component, LOCALE_ID, computed, inject, signal, viewChild } from '@angular/core';
import { formatCurrency, formatDate } from '@angular/common';
import { RouterLink } from '@angular/router';
import { rxResource } from '@angular/core/rxjs-interop';

import { httpErrorMessage } from '../../core/http/http-error';
import { arabicDigits } from '../../shared/date.pipe';
import { StatusMessageComponent } from '../../shared/components/status-message/status-message.component';
import { DocumentsService } from '../documents/documents.service';
import { CancelDialogComponent } from '../treasury/cancel-dialog/cancel-dialog.component';
import { ReportSheetComponent, SheetReport, printAs } from './report-sheet.component';
import { ReportsService, YearClosing } from './reports.service';

/** /reports/year-closing — تقفيل السنة المالية: pick a year, review it, close it (saved as is), and print it on A4. */
@Component({
  selector: 'app-year-closing',
  imports: [CancelDialogComponent, ReportSheetComponent, RouterLink, StatusMessageComponent],
  template: `
    <section class="space-y-4">
      <a routerLink="/reports" class="back-link print:hidden">→ رجوع للتقارير</a>
      <div class="flex flex-wrap items-end justify-between gap-3 print:hidden">
        <div class="flex flex-wrap items-end gap-3">
          <h1 class="text-2xl font-bold">تقفيل السنة المالية</h1>
          <div>
            <label for="year" class="form-label">السنة</label>
            <select id="year" class="form-input" [disabled]="saving()" (change)="pick($any($event.target).value)">
              @for (y of years; track y) {
                <option [value]="y" [selected]="y === year()">{{ y }}</option>
              }
            </select>
          </div>
        </div>
        @if (loaded(); as d) {
          <div class="flex flex-wrap gap-2">
            @if (d.closing) {
              <button type="button" class="btn-outline" (click)="cancel()">إلغاء التقفيل</button>
            } @else if (!confirming()) {
              <button type="button" class="btn-outline" [disabled]="!d.ended" (click)="confirming.set(true)">تقفيل السنة</button>
            }
            <button type="button" class="btn-outline" [disabled]="!company.hasValue()" (click)="print(true)">تصدير PDF</button>
            <button type="button" class="btn-primary" [disabled]="!company.hasValue()" (click)="print(false)">طباعة</button>
          </div>
        }
      </div>

      @if (loaded(); as d) {
        <div class="space-y-3 text-sm print:hidden">
          @if (d.closing) {
            <p class="text-stormy-teal">هذه السنة أقفلها {{ d.closing.closedBy }}، والأرقام محفوظة كما كانت وقت التقفيل.</p>
          } @else if (!d.ended) {
            <p class="text-stormy-teal">لم تنتهِ السنة بعد، لذلك الأرقام مبدئية. يمكن تقفيل السنة ابتداءً من أول يناير {{ d.year + 1 }}.</p>
          } @else if (confirming()) {
            <div class="card flex flex-wrap items-center justify-between gap-3" role="alert">
              <p>هل تريد تقفيل سنة {{ d.year }}؟ ستُحفظ الأرقام كما هي.</p>
              <div class="flex gap-2">
                <button type="button" class="btn-primary" [disabled]="saving()" (click)="close()">
                  {{ saving() ? 'جارٍ الحفظ...' : 'تأكيد التقفيل' }}
                </button>
                <button type="button" class="btn-outline" [disabled]="saving()" (click)="confirming.set(false)">رجوع</button>
              </div>
            </div>
          } @else {
            <p class="text-stormy-teal">انتهت السنة ولم تُقفل بعد. راجع الأرقام ثم اضغط "تقفيل السنة".</p>
          }
          @if (error(); as e) {
            <p role="alert" class="rounded-lg bg-vibrant-coral-900 px-3 py-2 text-vibrant-coral-300">{{ e }}</p>
          }
        </div>
      }

      @if (data.error() || company.error()) {
        <app-status-message type="error" message="حدث خطأ أثناء تحميل أرقام السنة." (retry)="retry()" />
      } @else if (sheet(); as s) {
        <app-report-sheet [company]="company.value()!" [report]="s" />
      } @else {
        <app-status-message type="loading" message="جاري حساب السنة..." />
      }
      <app-cancel-dialog effect="ستعود السنة مفتوحة بأرقامها الحالية." />
    </section>
  `,
})
export class YearClosingComponent {
  private readonly locale = inject(LOCALE_ID);
  private readonly reports = inject(ReportsService);
  private readonly documents = inject(DocumentsService);
  private readonly cancelDialog = viewChild.required(CancelDialogComponent);

  /** This year and the 4 before it. */
  protected readonly years = Array.from({ length: 5 }, (_, i) => String(new Date().getFullYear() - i));
  protected readonly year = signal(this.years[0]);
  protected readonly confirming = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly company = rxResource({ stream: () => this.documents.getCompany() });
  protected readonly data = rxResource({
    params: () => this.year(),
    stream: ({ params }) => this.reports.getYear(params),
  });
  protected readonly loaded = computed(() => (this.data.hasValue() ? this.data.value() : null));
  protected readonly sheet = computed(() => {
    const d = this.loaded();
    return d && this.company.hasValue() ? yearSheet(d, this.locale) : null;
  });

  protected pick(year: string): void {
    this.confirming.set(false);
    this.error.set(null);
    this.year.set(year);
  }

  protected retry(): void {
    this.company.reload();
    this.data.reload();
  }

  protected close(): void {
    this.saving.set(true);
    this.error.set(null);
    this.reports.closeYear(this.year()).subscribe({
      next: () => this.refresh(),
      error: (err: unknown) => {
        this.refresh(); // someone else may have closed it
        this.error.set(httpErrorMessage(err, 'تعذر تقفيل السنة. راجع حالتها وحاول مرة أخرى.'));
      },
    });
  }

  protected cancel(): void {
    const year = this.year();
    this.cancelDialog().open(
      `إلغاء تقفيل سنة ${year}`,
      (reason) => this.reports.cancelYear(year, reason),
      () => this.refresh(),
    );
  }

  protected print(asPdf: boolean): void {
    printAs(asPdf ? `تقفيل السنة المالية ${this.year()}` : null);
  }

  private refresh(): void {
    this.saving.set(false);
    this.confirming.set(false);
    this.data.reload();
  }
}

/** Bought, sold, profit; the details are in the other reports. Same text as the mobile `yearSheet`. */
export function yearSheet({ year, closing, report: r }: YearClosing, locale: string): SheetReport {
  const money = (n: number) => formatCurrency(n, locale, 'ج.م.', 'EGP', '1.0-2');
  const profit: [string, string] = [r.netProfit < 0 ? 'صافي الخسارة' : 'صافي الربح', money(Math.abs(r.netProfit))];
  return {
    title: 'تقرير السنة المالية',
    subtitle: closing
      ? `أُقفلت بتاريخ ${arabicDigits(formatDate(closing.closedAt, 'd/M/y', locale))}`
      : 'تقرير مبدئي',
    period: `سنة ${arabicDigits(String(year))}`,
    large: true,
    summary: [
      ['إجمالي المشتريات', money(r.purchases)],
      ['إجمالي المبيعات', money(r.sales)],
      profit,
    ],
    sections: [
      {
        title: 'حساب الربح',
        columns: ['البيان', 'المبلغ'],
        rows: [
          ['إجمالي المبيعات', money(r.sales)],
          ['يُخصم: تكلفة البضاعة المباعة', money(r.cost)],
          ['يُخصم: المصروفات', money(r.expenses)],
        ],
        total: profit,
      },
    ],
    note:
      'المشتريات والمبيعات بعد خصم المرتجعات. تكلفة البضاعة المباعة هي سعر شراء ما تم بيعه فقط، أما البضاعة التي لم تُبع فتبقى في المخزون ولا تُخصم من الربح.' +
      (r.costMissing ? ' بعض الأصناف المباعة ليس لها سعر شراء مسجل، لذلك احتُسبت تكلفتها صفرًا.' : ''),
    signatures: ['إعداد', 'اعتماد الإدارة'],
  };
}
