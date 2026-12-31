import { Component, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';

import { environment } from '../../../environments/environment';
import { HideableTab, UserRole } from '../../core/auth/auth.models';
import { ApiResponse } from '../../core/models/api-response';
import { AuthService } from '../../core/auth/auth.service';
import { httpErrorMessage } from '../../core/http/http-error';

const TABS: { key: HideableTab; label: string; hint: string }[] = [
  { key: 'reps', label: 'المناديب', hint: 'التارجت والعمولات والعهدة وتسليم الفلوس. اقفلها لو بتشتغل لوحدك.' },
  { key: 'visits', label: 'الزيارات', hint: 'زيارات المناديب للعملاء. مش بتشتغل من غير مناديب.' },
  { key: 'suppliers', label: 'الموردين', hint: 'بيانات الموردين ومديونيتهم.' },
  { key: 'documents', label: 'الفواتير', hint: 'قايمة كل المستندات. البيع والتحصيل من صفحة العميل بيفضلوا شغالين.' },
  { key: 'treasury', label: 'الخزنة', hint: 'رصيد الشركة والمصروفات.' },
  { key: 'reports', label: 'التقارير', hint: 'المبيعات والربح وأعمار الديون.' },
];

/** /settings — الإعدادات: links to بيانات الشركة and المستخدمون + the tabs this company uses. Managers only; applies to everyone. */
@Component({
  selector: 'app-settings',
  imports: [RouterLink],
  template: `
    <section class="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 class="text-2xl font-bold">الإعدادات</h1>
      </div>

      <nav class="card divide-y divide-stormy-teal-900 overflow-hidden p-0" aria-label="صفحات الإعدادات">
        @for (p of pages; track p.path) {
          <a [routerLink]="p.path" class="flex items-center justify-between gap-4 px-4 py-3 hover:bg-yale-blue-900">
            <span>
              <span class="block font-semibold">{{ p.label }}</span>
              <span class="block text-sm text-stormy-teal">{{ p.hint }}</span>
            </span>
            <span class="shrink-0 text-stormy-teal" aria-hidden="true">←</span>
          </a>
        }
      </nav>

      <div>
        <h2 class="font-semibold">التابات</h2>
        <p class="mt-1 text-sm text-stormy-teal">اختار التابات اللي شركتك محتاجاها. اللي تقفله بيختفي من الويب والموبايل عند كل المستخدمين.</p>
      </div>

      <div class="card divide-y divide-stormy-teal-900 p-0">
        @for (t of tabs; track t.key) {
          <label class="flex cursor-pointer items-center justify-between gap-4 px-4 py-3 has-disabled:cursor-not-allowed has-disabled:opacity-60">
            <span>
              <span class="block font-semibold">{{ t.label }}</span>
              <span class="block text-sm text-stormy-teal">{{ t.hint }}</span>
            </span>
            <input type="checkbox" class="size-5 shrink-0 accent-stormy-teal" [checked]="!hidden().includes(t.key)"
              [disabled]="saving() || (t.key === 'visits' && hidden().includes('reps'))" (change)="toggle(t.key)" />
          </label>
        }
      </div>

      @if (message(); as m) {
        <p role="status" class="rounded-lg px-3 py-2 text-sm" [class]="m.ok ? 'bg-stormy-teal-900 text-stormy-teal' : 'bg-vibrant-coral-900 text-vibrant-coral-300'">{{ m.text }}</p>
      }
      <button type="button" class="btn-primary" [disabled]="saving()" (click)="save()">
        {{ saving() ? 'جاري الحفظ...' : 'حفظ' }}
      </button>
    </section>
  `,
})
export class SettingsComponent {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  protected readonly tabs = TABS;
  protected readonly pages = [
    {
      path: '/settings/company',
      label: 'بيانات الشركة',
      hint: `الاسم واللوجو والعنوان اللي بيتطبعوا على الفواتير${this.auth.hasRole(UserRole.OWNER) ? '، والنسخ الاحتياطي' : ''}.`,
    },
    { path: '/settings/users', label: 'المستخدمون', hint: 'إضافة مستخدم وتعيين كلمة المرور.' },
  ];
  protected readonly hidden = signal<HideableTab[]>(this.auth.currentUser()?.hiddenTabs ?? []);
  protected readonly saving = signal(false);
  protected readonly message = signal<{ ok: boolean; text: string } | null>(null);

  protected toggle(tab: HideableTab): void {
    // Visits need a rep, so they go and come back with المناديب.
    const group: HideableTab[] = tab === 'reps' ? ['reps', 'visits'] : [tab];
    this.message.set(null);
    this.hidden.update((h) => {
      const rest = h.filter((t) => !group.includes(t));
      return h.includes(tab) ? rest : [...rest, ...group];
    });
  }

  protected save(): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.message.set(null);
    this.http
      .put<ApiResponse<{ hiddenTabs: HideableTab[] }>>(`${environment.apiUrl}/settings/tabs`, { hiddenTabs: this.hidden() })
      .subscribe({
        next: ({ data }) => {
          this.saving.set(false);
          this.hidden.set(data.hiddenTabs);
          this.auth.setHiddenTabs(data.hiddenTabs);
          this.message.set({ ok: true, text: 'اتحفظت. الأجهزة التانية هتشوف التغيير أول ما تتفتح من جديد.' });
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.message.set({
            ok: false,
            text: httpErrorMessage(
              err,
              err instanceof HttpErrorResponse && err.status === 409
                ? 'مينفعش تخفي المناديب وفيه مندوب مسجّل وشغال.'
                : 'تعذر حفظ الإعدادات.',
            ),
          });
        },
      });
  }
}
