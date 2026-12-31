import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { NotificationListComponent } from './notification-list.component';

describe('NotificationListComponent', () => {
  it('pages to older notifications, and tells the layout when one is clicked', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(NotificationListComponent);
    const el = fixture.nativeElement as HTMLElement;
    let opened = 0;
    fixture.componentInstance.opened.subscribe(() => opened++);

    const flush = async (page: string, party: string) => {
      fixture.detectChanges();
      http
        .expectOne((r) => r.url.endsWith('/notifications') && String(r.params.get('page')) === page)
        .flush({
          success: true,
          data: [{ id: page, type: 'CASH_TAKEN', docId: '1', number: null, actor: null, party: { id: '1', name: party }, amount: null, quantity: null, expiryDate: null, dueDate: null, cancelled: false, readAt: '2026-01-01', createdAt: '2026-01-01' }],
          meta: { page: +page, limit: 20, total: 25 },
        });
      await fixture.whenStable();
      fixture.detectChanges();
    };
    await flush('1', 'الأول');
    const [newer, older] = Array.from(el.querySelectorAll('button'));
    expect(newer.disabled).toBe(true);
    older.click();
    await flush('2', 'القديم');
    expect(el.textContent).toContain('القديم');
    expect(older.disabled).toBe(true);

    el.querySelector('a')!.click();
    expect(opened).toBe(1);
  });
});
