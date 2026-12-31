import { Component, inject, input, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '../../../shared/date.pipe';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { rxResource } from '@angular/core/rxjs-interop';

import { UserRole } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';
import { httpErrorMessage } from '../../../core/http/http-error';
import { StatusMessageComponent } from '../../../shared/components/status-message/status-message.component';
import { RETURN_STATUS_LABELS, ReturnStatus } from '../returns.model';
import { ReturnsService } from '../returns.service';

/** /returns/:id — one فاتورة مرتجع; managers can approve, reject (pending) or cancel (approved) it. */
@Component({
  selector: 'app-return-details',
  imports: [CurrencyPipe, DatePipe, ReactiveFormsModule, RouterLink, StatusMessageComponent],
  templateUrl: './return-details.component.html',
})
export class ReturnDetailsComponent {
  private readonly returns = inject(ReturnsService);

  readonly id = input.required<string>();

  protected readonly isManager = inject(AuthService).hasRole(UserRole.OWNER, UserRole.ADMIN);
  protected readonly Status = ReturnStatus;
  protected readonly statusLabels = RETURN_STATUS_LABELS;
  protected readonly doc = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.returns.getReturn(params),
  });

  protected readonly busy = signal(false);
  protected readonly actionError = signal<string | null>(null);

  protected readonly showReject = signal(false);
  protected readonly rejectReason = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.minLength(3), Validators.maxLength(500)],
  });

  protected readonly showCancel = signal(false);
  protected readonly cancelling = signal(false);
  protected readonly cancelError = signal<string | null>(null);
  protected readonly cancelReason = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.minLength(3)],
  });

  protected approve(): void {
    this.busy.set(true);
    this.actionError.set(null);
    this.returns.approveReturn(this.id()).subscribe({
      next: (r) => {
        this.doc.set(r);
        this.busy.set(false);
        this.showReject.set(false);
      },
      error: (err) => {
        this.busy.set(false);
        if (err instanceof HttpErrorResponse && err.status === 400) {
          this.doc.reload();
          this.actionError.set('المرتجع اتراجع قبل كده.');
          return;
        }
        this.actionError.set(httpErrorMessage(err));
      },
    });
  }

  protected reject(): void {
    if (this.rejectReason.invalid) return;
    this.busy.set(true);
    this.actionError.set(null);
    this.returns.rejectReturn(this.id(), this.rejectReason.value.trim()).subscribe({
      next: (r) => {
        this.doc.set(r);
        this.busy.set(false);
        this.showReject.set(false);
      },
      error: (err) => {
        this.busy.set(false);
        if (err instanceof HttpErrorResponse && err.status === 400) {
          this.doc.reload();
          this.actionError.set('المرتجع اتراجع قبل كده.');
          return;
        }
        this.actionError.set(httpErrorMessage(err));
      },
    });
  }

  protected cancel(): void {
    this.cancelling.set(true);
    this.cancelError.set(null);
    this.returns.cancelReturn(this.id(), this.cancelReason.value.trim()).subscribe({
      next: (r) => {
        this.doc.set(r);
        this.cancelling.set(false);
        this.showCancel.set(false);
      },
      error: (err) => {
        this.cancelling.set(false);
        this.cancelError.set(httpErrorMessage(err));
      },
    });
  }
}
