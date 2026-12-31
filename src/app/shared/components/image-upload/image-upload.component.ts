import { Component, ElementRef, computed, effect, input, output, signal, viewChild } from '@angular/core';

import { ATTACHMENT_ACCEPT, ATTACHMENT_MAX_BYTES } from '../../../features/invoices/models/invoice.model';
import { FULL, Handle, Rect, cropPixels, dragRect } from './crop';

/**
 * Upload box: pick → crop (images) → `picked`. Shows the picked/saved file, the upload
 * percentage, and replace/delete on hover (always visible on touch screens).
 * The parent owns the upload itself.
 */
@Component({
  selector: 'app-image-upload',
  templateUrl: './image-upload.component.html',
  host: { class: 'block w-full max-w-sm' },
})
export class ImageUploadComponent {
  readonly label = input.required<string>();
  /** A picked file not saved yet. */
  readonly file = input<File | null>(null);
  /** A saved image (object or data URL). */
  readonly src = input<string | null>(null);
  /** A saved file's name, for PDFs and while the image is still loading. */
  readonly fileName = input<string | null>(null);
  /** Opens the file in a new tab. */
  readonly viewUrl = input<string | null>(null);
  /** 0..100 while uploading. */
  readonly progress = input<number | null>(null);
  readonly accept = input(ATTACHMENT_ACCEPT);
  readonly maxBytes = input(ATTACHMENT_MAX_BYTES);
  /** Longest side of the saved image, in pixels. */
  readonly maxSide = input(2000);
  readonly hint = input('JPG، PNG، WEBP أو PDF · بحد أقصى 5 ميجابايت');
  /** false = view only (someone else's file). */
  readonly editable = input(true);
  readonly disabled = input(false);

  readonly picked = output<File>();
  readonly removed = output<void>();

  private readonly localUrl = signal<string | null>(null);
  protected readonly image = computed(() => (this.file() ? this.localUrl() : this.src()));
  protected readonly name = computed(() => this.file()?.name ?? this.fileName());
  protected readonly filled = computed(() => !!(this.file() || this.src() || this.fileName()));
  protected readonly busy = computed(() => this.progress() !== null);
  protected readonly error = signal<string | null>(null);

  protected readonly cropping = signal<{ file: File; url: string } | null>(null);
  protected readonly rect = signal<Rect>(FULL);
  protected readonly handles: Handle[] = ['nw', 'ne', 'sw', 'se'];
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private drag: { handle: Handle; x: number; y: number; start: Rect } | null = null;

  constructor() {
    effect((onCleanup) => {
      const file = this.file();
      if (!file?.type.startsWith('image/')) return this.localUrl.set(null);
      const url = URL.createObjectURL(file);
      this.localUrl.set(url);
      onCleanup(() => URL.revokeObjectURL(url));
    });
  }

  protected pick(input: HTMLInputElement): void {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.error.set(null);
    if (!this.accept().split(',').includes(file.type)) {
      this.error.set('نوع الملف مش مدعوم.');
    } else if (file.type.startsWith('image/')) {
      this.rect.set(FULL);
      this.cropping.set({ file, url: URL.createObjectURL(file) });
      this.dialog().nativeElement.showModal();
    } else {
      this.use(file);
    }
  }

  private use(file: File): void {
    if (file.size <= this.maxBytes()) return this.picked.emit(file);
    const max = this.maxBytes();
    const size = max >= 1024 * 1024 ? `${max / 1024 / 1024} ميجابايت` : `${max / 1024} كيلوبايت`;
    this.error.set(`حجم الملف أكبر من ${size}.`);
  }

  protected startDrag(event: PointerEvent, handle: Handle): void {
    event.preventDefault();
    event.stopPropagation();
    (event.target as Element).setPointerCapture(event.pointerId);
    this.drag = { handle, x: event.clientX, y: event.clientY, start: this.rect() };
  }

  protected onDrag(event: PointerEvent, area: HTMLElement): void {
    const d = this.drag;
    if (!d) return;
    const dx = (event.clientX - d.x) / area.clientWidth;
    const dy = (event.clientY - d.y) / area.clientHeight;
    this.rect.set(dragRect(d.start, d.handle, dx, dy));
  }

  protected endDrag(): void {
    this.drag = null;
  }

  protected confirmCrop(img: HTMLImageElement): void {
    const c = this.cropping();
    if (!c) return;
    const { naturalWidth: width, naturalHeight: height } = img;
    const r = this.rect();
    const untouched =
      r.w === 1 && r.h === 1 && Math.max(width, height) <= this.maxSide() && c.file.size <= this.maxBytes();
    if (untouched) {
      this.use(c.file);
      return this.closeCrop();
    }
    const { sx, sy, sw, sh, dw, dh } = cropPixels(r, width, height, this.maxSide());
    const canvas = Object.assign(document.createElement('canvas'), { width: dw, height: dh });
    const context = canvas.getContext('2d')!;
    // PNG stays PNG (logos need transparency); the rest become JPEG on white.
    const type = c.file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    if (type === 'image/jpeg') {
      context.fillStyle = '#fff';
      context.fillRect(0, 0, dw, dh);
    }
    context.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
    canvas.toBlob(
      (blob) => {
        if (!blob) return this.error.set('تعذر قص الصورة.');
        const name = c.file.name.replace(/\.\w+$/, '') + (type === 'image/png' ? '.png' : '.jpg');
        this.use(new File([blob], name, { type }));
      },
      type,
      0.9,
    );
    this.closeCrop();
  }

  protected closeCrop(): void {
    this.dialog().nativeElement.close();
  }

  /** The dialog's close event: covers the buttons and the Escape key. */
  protected onClose(): void {
    const c = this.cropping();
    if (c) URL.revokeObjectURL(c.url);
    this.cropping.set(null);
  }
}
