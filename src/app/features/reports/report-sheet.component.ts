import { Component, computed, input } from '@angular/core';

import { Company } from '../documents/documents.model';

export interface ReportSection {
  title: string;
  columns: string[];
  rows: string[][];
  total?: string[]; // last row, bold
}

export interface SheetReport {
  title: string;
  subtitle: string;
  large?: boolean; // few numbers: print them big
  period: string; // "شهر سبتمبر ٢٠٢٦" / "سنة ٢٠٢٦"
  summary: [string, string][]; // the last one is bold
  sections: ReportSection[];
  note: string;
  signatures: [string, string];
}

/** A4 sheet of a report made of tables (targets, year closing): company header, summary, tables, signatures. */
@Component({
  selector: 'app-report-sheet',
  templateUrl: './report-sheet.component.html',
})
export class ReportSheetComponent {
  readonly company = input.required<Company>();
  readonly report = input.required<SheetReport>();

  protected readonly companyLines = computed(() => {
    const c = this.company();
    return [c.address, c.phone && `تليفون: ${c.phone}`].filter((l): l is string => !!l);
  });
}

/** Opens the print dialog; the browser uses the page title as the PDF file name. */
export function printAs(title: string | null): void {
  const old = document.title;
  if (title) document.title = title;
  window.print();
  document.title = old;
}
