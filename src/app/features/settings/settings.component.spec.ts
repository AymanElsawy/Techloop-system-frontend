import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { HideableTab, UserRole } from '../../core/auth/auth.models';
import { AuthService } from '../../core/auth/auth.service';
import { SettingsComponent } from './settings.component';

describe('SettingsComponent', () => {
  const user = (hiddenTabs: HideableTab[]) => ({
    success: true,
    data: { id: '1', name: 'A', username: 'a', role: UserRole.OWNER, governorates: [], mustChangePassword: false, hiddenTabs },
  });

  function open(hiddenTabs: HideableTab[]) {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(AuthService).getCurrentUser().subscribe();
    http.expectOne((r) => r.url.endsWith('/auth/me')).flush(user(hiddenTabs));
    const fixture = TestBed.createComponent(SettingsComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const click = (selector: string, i = 0) => {
      (el.querySelectorAll(selector)[i] as HTMLElement).click();
      fixture.detectChanges();
    };
    return { http, el, click, save: () => el.querySelector('button') as HTMLButtonElement };
  }

  it('hides visits with reps, and the session user follows', () => {
    const { http, click, save } = open([]);
    click('.card input', 0); // المناديب
    save().click();
    const req = http.expectOne((r) => r.url.endsWith('/settings/tabs'));
    expect(req.request.body).toEqual({ hiddenTabs: ['reps', 'visits'] });
    req.flush({ success: true, data: { hiddenTabs: ['reps', 'visits'] } });
    expect(TestBed.inject(AuthService).shows('reps')).toBe(false);
  });

  it('brings visits back with reps', () => {
    const { http, click, save } = open(['reps', 'visits', 'suppliers']);
    click('.card input', 0);
    save().click();
    const req = http.expectOne((r) => r.url.endsWith('/settings/tabs'));
    expect(req.request.body).toEqual({ hiddenTabs: ['suppliers'] });
  });

  it('says why reps can not be hidden while one is active', () => {
    const { http, click, save, el } = open([]);
    click('.card input', 0);
    save().click();
    http.expectOne((r) => r.url.endsWith('/settings/tabs')).flush({}, { status: 409, statusText: 'Conflict' });
    TestBed.tick();
    expect(el.querySelector('[role=status]')?.textContent).toContain('مينفعش تخفي المناديب');
    expect(TestBed.inject(AuthService).shows('reps')).toBe(true);
  });
});
