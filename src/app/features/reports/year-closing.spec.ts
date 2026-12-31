import { registerLocaleData } from '@angular/common';
import localeArEg from '@angular/common/locales/ar-EG';

import { YearClosing } from './reports.service';
import { yearSheet } from './year-closing.component';

const data: YearClosing = {
  year: 2026,
  ended: true,
  closing: null,
  report: { purchases: 2000, sales: 900, cost: 500, expenses: 150, netProfit: 250, costMissing: false },
};

describe('yearSheet', () => {
  beforeAll(() => registerLocaleData(localeArEg));

  it('shows bought, sold and profit', () => {
    const { summary } = yearSheet(data, 'en');
    expect(summary.map(([label]) => label)).toEqual(['إجمالي المشتريات', 'إجمالي المبيعات', 'صافي الربح']);
    expect(summary.map(([, value]) => value.replace(/[^\d,]/g, ''))).toEqual(['2,000', '900', '250']);
  });

  it('calls a negative profit a loss', () => {
    const loss = { ...data, report: { ...data.report, netProfit: -40 } };
    const [label, value] = yearSheet(loss, 'en').summary[2];
    expect(label).toBe('صافي الخسارة');
    expect(value).not.toContain('-');
  });

  it('marks an open year as a draft, and never prints who closed a closed one', () => {
    expect(yearSheet(data, 'ar-EG').subtitle).toContain('مبدئي');
    const closed = { ...data, closing: { closedBy: 'أحمد', closedAt: '2027-01-02T10:00:00Z' } };
    const { subtitle } = yearSheet(closed, 'ar-EG');
    expect(subtitle).toContain('أُقفلت');
    expect(subtitle).not.toContain('أحمد');
  });
});
