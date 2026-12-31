import { Component, DestroyRef, effect, inject, input, signal, untracked } from '@angular/core';
import { DatePipe } from '../../date.pipe';
import { Observable, catchError, defer, finalize, of, switchMap } from 'rxjs';

import { UserRole } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';
import { httpErrorMessage } from '../../../core/http/http-error';
import { OnProgress } from '../../../core/http/upload';
import { ATTACHMENT_KIND_LABELS, AttachmentKind, InvoiceAttachment } from '../../../features/invoices/models/invoice.model';
import { ImageUploadComponent } from '../image-upload/image-upload.component';

/**
 * Receipt/cheque boxes of an invoice or collection: saved files (fetched as blobs because they
 * need the auth header), replace/delete, and an empty box per kind to add more.
 * The parent's `upload`/`remove` functions refresh its own state (e.g. with `tap`).
 */
@Component({
  selector: 'app-attachments',
  imports: [DatePipe, ImageUploadComponent],
  templateUrl: './attachments.component.html',
})
export class AttachmentsComponent {
  readonly attachments = input.required<InvoiceAttachment[]>();
  readonly download = input.required<(attachmentId: string) => Observable<Blob>>();
  readonly upload = input.required<(kind: AttachmentKind, file: File, onProgress: OnProgress) => Observable<unknown>>();
  readonly remove = input.required<(attachmentId: string) => Observable<unknown>>();

  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly kindLabels = ATTACHMENT_KIND_LABELS;
  protected readonly kinds = Object.values(AttachmentKind);

  protected readonly files = signal<Record<string, { url: string; isImage: boolean }>>({});
  /** By slot: an attachment id (replacing) or a kind (adding). */
  protected readonly progress = signal<Partial<Record<string, number>>>({});
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    const requested = new Set<string>();
    effect(() => {
      for (const a of this.attachments()) {
        if (requested.has(a.id)) continue;
        requested.add(a.id);
        untracked(() => this.load(a.id));
      }
    });
    this.destroyRef.onDestroy(() => Object.values(this.files()).forEach((f) => URL.revokeObjectURL(f.url)));
  }

  private load(id: string): void {
    this.download()(id).subscribe({
      next: (blob) => {
        const file = { url: URL.createObjectURL(blob), isImage: blob.type.startsWith('image/') };
        this.files.update((f) => ({ ...f, [id]: file }));
      },
      error: () => this.error.set('تعذر تحميل الملف.'),
    });
  }

  /** Managers can change any file, others only what they uploaded (same rule as the backend). */
  protected canEdit(a: InvoiceAttachment): boolean {
    return this.auth.hasRole(UserRole.OWNER, UserRole.ADMIN) || a.uploadedBy.id === this.auth.currentUser()?.id;
  }

  /** `replaced`: the old file is removed only after the new one is saved. */
  protected add(kind: AttachmentKind, file: File, replaced?: string): void {
    const slot = replaced ?? kind;
    const set = (percent: number) => this.progress.update((p) => ({ ...p, [slot]: percent }));
    set(0);
    this.run(
      defer(() => this.upload()(kind, file, set)).pipe(
        switchMap(() =>
          replaced
            ? this.remove()(replaced).pipe(
                catchError((err: unknown) => {
                  this.error.set(httpErrorMessage(err, 'الصورة الجديدة اترفعت، بس تعذر مسح القديمة.'));
                  return of(null);
                }),
              )
            : of(null),
        ),
        finalize(() => this.progress.update(({ [slot]: _done, ...rest }) => rest)),
      ),
      'تعذر رفع الملف.',
    );
  }

  protected delete(a: InvoiceAttachment): void {
    if (!confirm(`مسح ${this.kindLabels[a.kind]} "${a.originalName}"؟`)) return;
    this.run(this.remove()(a.id), 'تعذر مسح الملف.');
  }

  private run(action: Observable<unknown>, fallback: string): void {
    this.busy.set(true);
    this.error.set(null);
    action.pipe(finalize(() => this.busy.set(false))).subscribe({
      error: (err: unknown) => this.error.set(httpErrorMessage(err, fallback)),
    });
  }
}
