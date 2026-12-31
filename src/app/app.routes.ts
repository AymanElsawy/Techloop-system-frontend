import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';

import { UserRole } from './core/auth/auth.models';
import { AuthService } from './core/auth/auth.service';
import { authGuard, guestGuard } from './core/auth/auth.guard';
import { roleGuard, roleGuardTo, tabGuard } from './core/auth/role.guard';
import { AdminLayoutComponent } from './layout/admin-layout/admin-layout.component';

const NOT_WAREHOUSE_REP = [UserRole.OWNER, UserRole.ADMIN, UserRole.SALES_REP];

/** A sales rep sees custody papers as data only: their print view sends them to the movement details. */
const noCustodyPrintForRep: CanActivateFn = (route) =>
  !['ISSUE', 'RETURN', 'PURCHASE'].includes(route.params['type']) ||
  !inject(AuthService).hasRole(UserRole.SALES_REP) ||
  inject(Router).createUrlTree(['/inventory/movements', route.params['id']]);

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'تسجيل الدخول',
    loadComponent: () => import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    component: AdminLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'الرئيسية',
        canActivate: [roleGuardTo('/inventory', ...NOT_WAREHOUSE_REP)],
        loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'customers',
        title: 'العملاء',
        loadComponent: () =>
          import('./features/customers/customer-list/customer-list.component').then((m) => m.CustomerListComponent),
      },
      {
        path: 'customers/new',
        title: 'عميل جديد',
        loadComponent: () =>
          import('./features/customers/customer-form/customer-form.component').then((m) => m.CustomerFormComponent),
      },
      {
        path: 'customers/:id',
        title: 'بيانات العميل',
        loadComponent: () =>
          import('./features/customers/customer-details/customer-details.component').then(
            (m) => m.CustomerDetailsComponent,
          ),
      },
      {
        path: 'customers/:id/edit',
        title: 'تعديل العميل',
        loadComponent: () =>
          import('./features/customers/customer-form/customer-form.component').then((m) => m.CustomerFormComponent),
      },
      {
        path: 'visits',
        title: 'الزيارات',
        canActivate: [tabGuard('visits')],
        loadComponent: () =>
          import('./features/visits/visit-list/visit-list.component').then((m) => m.VisitListComponent),
      },
      {
        path: 'visits/new',
        title: 'زيارة جديدة',
        canActivate: [tabGuard('visits')],
        loadComponent: () =>
          import('./features/visits/visit-form/visit-form.component').then((m) => m.VisitFormComponent),
      },
      {
        path: 'visits/:id',
        title: 'تفاصيل الزيارة',
        canActivate: [tabGuard('visits')],
        loadComponent: () =>
          import('./features/visits/visit-details/visit-details.component').then((m) => m.VisitDetailsComponent),
      },
      {
        path: 'customers/:id/invoices/new',
        title: 'فاتورة جديدة',
        loadComponent: () =>
          import('./features/invoices/invoice-form/invoice-form.component').then((m) => m.InvoiceFormComponent),
      },
      {
        path: 'invoices/:id',
        title: 'تفاصيل الفاتورة',
        loadComponent: () =>
          import('./features/invoices/invoice-details/invoice-details.component').then(
            (m) => m.InvoiceDetailsComponent,
          ),
      },
      {
        path: 'customers/:id/collections/new',
        title: 'تحصيل',
        loadComponent: () =>
          import('./features/collections/collection-form/collection-form.component').then(
            (m) => m.CollectionFormComponent,
          ),
      },
      {
        path: 'collections/:id',
        title: 'تفاصيل التحصيل',
        loadComponent: () =>
          import('./features/collections/collection-details/collection-details.component').then(
            (m) => m.CollectionDetailsComponent,
          ),
      },
      {
        path: 'inventory',
        title: 'المخزن',
        loadComponent: () =>
          import('./features/inventory/inventory-home/inventory-home.component').then((m) => m.InventoryHomeComponent),
      },
      {
        path: 'inventory/requests',
        title: 'طلبات العهدة',
        canActivate: [tabGuard('reps')],
        loadComponent: () =>
          import('./features/inventory/custody-requests/custody-requests.component').then((m) => m.CustodyRequestsComponent),
      },
      {
        path: 'inventory/cover',
        title: 'تغطية فواتير',
        canActivate: [roleGuard(UserRole.OWNER, UserRole.ADMIN, UserRole.WAREHOUSE_REP)],
        loadComponent: () =>
          import('./features/invoices/short-invoices/short-invoices.component').then((m) => m.ShortInvoicesComponent),
      },
      {
        path: 'inventory/movements',
        title: 'سجل حركات المخزن',
        loadComponent: () =>
          import('./features/inventory/movement-list/movement-list.component').then((m) => m.MovementListComponent),
      },
      {
        path: 'inventory/movements/:id',
        title: 'تفاصيل الحركة',
        loadComponent: () =>
          import('./features/inventory/movement-details/movement-details.component').then(
            (m) => m.MovementDetailsComponent,
          ),
      },
      {
        path: 'inventory/warehouses/:id',
        title: 'المخزن',
        canActivate: [roleGuard(UserRole.OWNER, UserRole.ADMIN, UserRole.WAREHOUSE_REP)],
        loadComponent: () =>
          import('./features/inventory/warehouse-details/warehouse-details.component').then(
            (m) => m.WarehouseDetailsComponent,
          ),
      },
      {
        path: 'inventory/warehouses/:id/move',
        title: 'حركة مخزن',
        canActivate: [roleGuard(UserRole.OWNER, UserRole.ADMIN, UserRole.WAREHOUSE_REP)],
        loadComponent: () =>
          import('./features/inventory/stock-move-form/stock-move-form.component').then(
            (m) => m.StockMoveFormComponent,
          ),
      },
      {
        // From the documents tab: the warehouse is picked in the form.
        path: 'inventory/move',
        title: 'حركة مخزن',
        canActivate: [roleGuard(UserRole.OWNER, UserRole.ADMIN, UserRole.WAREHOUSE_REP)],
        loadComponent: () =>
          import('./features/inventory/stock-move-form/stock-move-form.component').then(
            (m) => m.StockMoveFormComponent,
          ),
      },
      {
        path: 'inventory/warehouses/:id/count',
        title: 'جرد المخزن',
        canActivate: [roleGuard(UserRole.OWNER, UserRole.ADMIN)],
        loadComponent: () =>
          import('./features/inventory/stock-count/stock-count.component').then((m) => m.StockCountComponent),
      },
      {
        path: 'inventory/products',
        title: 'الأصناف',
        loadComponent: () =>
          import('./features/products/product-list/product-list.component').then((m) => m.ProductListComponent),
      },
      {
        path: 'inventory/products/new',
        title: 'صنف جديد',
        canActivate: [roleGuard(UserRole.OWNER, UserRole.ADMIN)],
        loadComponent: () =>
          import('./features/products/product-form/product-form.component').then((m) => m.ProductFormComponent),
      },
      {
        path: 'inventory/products/:id',
        title: 'مشتريات الصنف',
        canActivate: [roleGuard(UserRole.OWNER, UserRole.ADMIN)],
        loadComponent: () =>
          import('./features/products/product-purchases/product-purchases.component').then(
            (m) => m.ProductPurchasesComponent,
          ),
      },
      {
        path: 'inventory/products/:id/edit',
        title: 'تعديل صنف',
        canActivate: [roleGuard(UserRole.OWNER, UserRole.ADMIN)],
        loadComponent: () =>
          import('./features/products/product-form/product-form.component').then((m) => m.ProductFormComponent),
      },
      // Old link (bookmarks): receipts moved to the purchase form; query params carry over.
      { path: 'inventory/receive', redirectTo: 'documents/purchases/new' },
      {
        path: 'suppliers',
        title: 'الموردين',
        canActivate: [tabGuard('suppliers'), roleGuard(UserRole.OWNER, UserRole.ADMIN)],
        loadComponent: () =>
          import('./features/suppliers/supplier-list/supplier-list.component').then((m) => m.SupplierListComponent),
      },
      {
        path: 'suppliers/:id',
        title: 'المورد',
        canActivate: [roleGuard(UserRole.OWNER, UserRole.ADMIN)],
        loadComponent: () =>
          import('./features/suppliers/supplier-details/supplier-details.component').then(
            (m) => m.SupplierDetailsComponent,
          ),
      },
      { path: 'products', redirectTo: 'inventory/products' },
      {
        path: 'customers/:id/returns/new',
        title: 'فاتورة مرتجع',
        loadComponent: () =>
          import('./features/returns/return-form/return-form.component').then((m) => m.ReturnFormComponent),
      },
      {
        path: 'returns/:id',
        title: 'فاتورة مرتجع',
        loadComponent: () =>
          import('./features/returns/return-details/return-details.component').then((m) => m.ReturnDetailsComponent),
      },
      {
        path: 'documents',
        title: 'الفواتير',
        canActivate: [tabGuard('documents'), roleGuard(UserRole.OWNER, UserRole.ADMIN)],
        loadComponent: () =>
          import('./features/documents/document-list/document-list.component').then((m) => m.DocumentListComponent),
      },
      {
        path: 'settings/company',
        title: 'بيانات الشركة',
        canActivate: [roleGuard(UserRole.OWNER, UserRole.ADMIN)],
        loadComponent: () =>
          import('./features/documents/company-form/company-form.component').then((m) => m.CompanyFormComponent),
      },
      {
        path: 'settings',
        title: 'الإعدادات',
        canActivate: [roleGuard(UserRole.OWNER, UserRole.ADMIN)],
        loadComponent: () => import('./features/settings/settings.component').then((m) => m.SettingsComponent),
      },
      {
        path: 'documents/purchases/new',
        title: 'فاتورة شراء جديدة',
        canActivate: [roleGuard(UserRole.OWNER, UserRole.ADMIN)],
        loadComponent: () =>
          import('./features/documents/purchase-form/purchase-form.component').then((m) => m.PurchaseFormComponent),
      },
      {
        path: 'documents/:type/:id',
        title: 'طباعة مستند',
        canActivate: [noCustodyPrintForRep],
        loadComponent: () =>
          import('./features/documents/document-print/document-print.component').then((m) => m.DocumentPrintComponent),
      },
      {
        path: 'treasury',
        title: 'الخزنة',
        canActivate: [tabGuard('treasury')],
        loadComponent: () =>
          import('./features/treasury/treasury-home/treasury-home.component').then((m) => m.TreasuryHomeComponent),
      },
      {
        path: 'treasury/ledger',
        title: 'حركة الخزنة',
        canActivate: [roleGuard(UserRole.OWNER, UserRole.ADMIN)],
        loadComponent: () =>
          import('./features/treasury/ledger/ledger.component').then((m) => m.TreasuryLedgerComponent),
      },
      {
        path: 'treasury/handover/:repId',
        title: 'استلام من مندوب',
        canActivate: [tabGuard('reps'), roleGuard(UserRole.OWNER, UserRole.ADMIN)],
        loadComponent: () =>
          import('./features/treasury/handover-form/handover-form.component').then((m) => m.HandoverFormComponent),
      },
      {
        path: 'treasury/deposits/:id',
        title: 'استلام',
        loadComponent: () =>
          import('./features/treasury/deposit-details/deposit-details.component').then(
            (m) => m.DepositDetailsComponent,
          ),
      },
      {
        path: 'settings/users',
        title: 'المستخدمون',
        canActivate: [roleGuard(UserRole.OWNER, UserRole.ADMIN)],
        loadComponent: () => import('./features/users/user-list.component').then((m) => m.UserListComponent),
      },
      {
        path: 'reports',
        title: 'التقارير',
        canActivate: [tabGuard('reports'), roleGuard(UserRole.OWNER, UserRole.ADMIN)],
        loadComponent: () => import('./features/reports/reports.component').then((m) => m.ReportsComponent),
      },
      {
        path: 'reports/year-closing',
        title: 'تقفيل السنة المالية',
        canActivate: [tabGuard('reports'), roleGuard(UserRole.OWNER, UserRole.ADMIN)],
        loadComponent: () => import('./features/reports/year-closing.component').then((m) => m.YearClosingComponent),
      },
      {
        path: 'reports/:kind/:id/statement', // kind: customers | suppliers
        title: 'كشف حساب',
        canActivate: [roleGuard(UserRole.OWNER, UserRole.ADMIN)],
        loadComponent: () =>
          import('./features/reports/statement-print.component').then((m) => m.StatementPrintComponent),
      },
      {
        path: 'targets',
        title: 'المناديب',
        canActivate: [tabGuard('reps'), roleGuard(UserRole.OWNER, UserRole.ADMIN)],
        loadComponent: () => import('./features/users/targets.component').then((m) => m.TargetsComponent),
      },
      {
        path: 'targets/print',
        title: 'طباعة تقرير التارجت',
        canActivate: [tabGuard('reps'), roleGuard(UserRole.OWNER, UserRole.ADMIN)],
        loadComponent: () => import('./features/users/targets-print.component').then((m) => m.TargetsPrintComponent),
      },
      {
        path: 'targets/:id',
        title: 'المندوب',
        canActivate: [tabGuard('reps'), roleGuard(UserRole.OWNER, UserRole.ADMIN)],
        loadComponent: () => import('./features/users/rep-detail.component').then((m) => m.RepDetailComponent),
      },
      {
        path: 'audit-log',
        title: 'سجل العمليات',
        canActivate: [roleGuard(UserRole.OWNER)],
        loadComponent: () => import('./features/audit-log/audit-log.component').then((m) => m.AuditLogComponent),
      },
      {
        path: 'settings/users/new',
        title: 'مستخدم جديد',
        canActivate: [roleGuard(UserRole.OWNER, UserRole.ADMIN)],
        loadComponent: () => import('./features/users/user-form.component').then((m) => m.UserFormComponent),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
