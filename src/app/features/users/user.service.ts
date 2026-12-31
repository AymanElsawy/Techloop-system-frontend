import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiResponse, Page, PageParams } from '../../core/models/api-response';
import { getPage } from '../../shared/paged';
import { User, UserRole } from '../../core/auth/auth.models';
import { PaymentMethod } from '../invoices/models/invoice.model';
import { ProductUnit } from '../products/models/product.model';
import { VisitPurpose, VisitStatus } from '../visits/models/visit.model';

export interface ManagedUser extends User {
  isActive: boolean;
  /** Sales rep's warehouse id. */
  warehouse: string | null;
  lastLoginAt?: string;
  createdAt: string;
}

/** ?month=YYYY-MM or ?year=YYYY. */
export type TargetPeriod = { month: string } | { year: string };

/** Monthly (salesTarget / collectionTarget) and yearly targets; null = none. */
export interface RepTargets {
  salesTarget: number | null;
  collectionTarget: number | null;
  yearlySalesTarget: number | null;
  yearlyCollectionTarget: number | null;
}

/**
 * GET /users/targets: a rep's month (or year) against that period's target (*Goal).
 * Progress is % of the goal, null = no target for the period.
 */
export interface TargetRow extends RepTargets {
  id: string;
  salesGoal: number | null;
  collectionGoal: number | null;
  name: string;
  isActive: boolean;
  sales: number;
  returns: number;
  netSales: number;
  collected: number;
  salesProgress: number | null;
  collectionProgress: number | null;
  closings: CommissionClosing[];
  open: { netSales: number; collected: number } | null;
  closingState: 'OPEN' | 'CHANGED' | 'CLOSED' | null;
  commission: number;
}

export interface CommissionClosing { id: string; netSales: number; collected: number; salesRate: number; collectionRate: number; commission: number; endsService: boolean; paid: boolean; closedBy: { id: string; name: string }; closedAt: string; }
export interface CloseCommissionInput { year: number; salesRate: number; collectionRate: number; commission: number; payFrom?: PaymentMethod; endService?: boolean; }

type Doc = { id: string; createdAt: string; customer: { id: string; name: string } };

export interface TargetReport {
  period: 'MONTH' | 'YEAR';
  key: string; // YYYY-MM or YYYY
  reps: TargetRow[];
}

/** GET /users/targets/:id: one rep's month (or year) and the documents behind it. */
export interface RepTargetReport {
  period: 'MONTH' | 'YEAR';
  key: string;
  rep: TargetRow;
  invoices: (Doc & { invoiceNumber: string; total: number; paidAmount: number; paymentMethod: PaymentMethod | null; chequeStatus: string | null })[];
  collections: (Doc & { receiptNumber: string; amount: number; paymentMethod: PaymentMethod; chequeNumber: string | null; chequeStatus: string | null })[];
  returns: (Doc & { number: number; total: number; invoice: { id: string; invoiceNumber: string } })[];
  visits: (Doc & { purpose: VisitPurpose; status: VisitStatus; scheduledAt: string; completedAt: string | null })[];
  /** The rep's expenses; depositStatus PENDING = still in the rep's cash box. */
  expenses: { id: string; number: number; amount: number; category: string | null; notes: string | null; depositStatus: string | null; createdAt: string }[];
  /** Right now, not for the period: */
  warehouse: { id: string; name: string } | null;
  custody: { id: string; quantity: number; product: { id: string; name: string; code: string; unit: ProductUnit; price: number } }[];
  cashBox: { total: number; cash: number; expenses: number; count: number };
  governorates: string[];
}

export interface CreateUserRequest {
  name: string;
  username: string;
  role: UserRole.ADMIN | UserRole.SALES_REP | UserRole.WAREHOUSE_REP;
  governorates?: string[];
  warehouse?: string | null;
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/users`;

  getUsers(): Observable<ManagedUser[]> {
    return this.http.get<ApiResponse<ManagedUser[]>>(this.url).pipe(map(({ data }) => data));
  }

  createUser(data: CreateUserRequest): Observable<ManagedUser> {
    return this.http.post<ApiResponse<ManagedUser>>(this.url, data).pipe(map(({ data }) => data));
  }

  setGovernorates(id: string, governorates: string[]): Observable<ManagedUser> {
    return this.http
      .patch<ApiResponse<ManagedUser>>(`${this.url}/${id}`, { governorates })
      .pipe(map(({ data }) => data));
  }

  setWarehouse(id: string, warehouse: string | null): Observable<ManagedUser> {
    return this.http
      .patch<ApiResponse<ManagedUser>>(`${this.url}/${id}`, { warehouse })
      .pipe(map(({ data }) => data));
  }

  getUsersPage(query: { search?: string } & PageParams): Observable<Page<ManagedUser>> {
    return getPage(this.http, this.url, query);
  }

  /** One page of reps; `sum` = total commission of every matching rep. */
  getTargetsPage(query: TargetPeriod & { search?: string } & PageParams): Observable<Page<TargetRow>> {
    const params = new HttpParams({
      fromObject: Object.fromEntries(Object.entries(query).filter(([, v]) => v !== undefined && v !== '')),
    });
    return this.http
      .get<ApiResponse<TargetReport>>(`${this.url}/targets`, { params })
      .pipe(map(({ data, meta }) => ({ items: data.reps, total: meta?.total ?? data.reps.length, sum: meta?.sum })));
  }

  getTargets(params: TargetPeriod): Observable<TargetReport> {
    return this.http
      .get<ApiResponse<TargetReport>>(`${this.url}/targets`, { params })
      .pipe(map(({ data }) => data));
  }

  getRepTargets(id: string, params: TargetPeriod): Observable<RepTargetReport> {
    return this.http
      .get<ApiResponse<RepTargetReport>>(`${this.url}/targets/${id}`, { params })
      .pipe(map(({ data }) => data));
  }

  setTargets(id: string, targets: RepTargets): Observable<ManagedUser> {
    return this.http.patch<ApiResponse<ManagedUser>>(`${this.url}/${id}`, targets).pipe(map(({ data }) => data));
  }

  closeCommission(id: string, input: CloseCommissionInput): Observable<unknown> {
    return this.http.post<ApiResponse<unknown>>(`${this.url}/targets/${id}/closings`, input).pipe(map(({ data }) => data));
  }
  cancelClosing(id: string, reason: string): Observable<unknown> {
    return this.http.post<ApiResponse<unknown>>(`${this.url}/targets/closings/${id}/cancel`, { reason }).pipe(map(({ data }) => data));
  }

  setPassword(id: string, password: string): Observable<ManagedUser> {
    return this.http
      .patch<ApiResponse<ManagedUser>>(`${this.url}/${id}`, { password })
      .pipe(map(({ data }) => data));
  }
}
