import { customerRoute } from '@/pages/customer/routes';
import Access from './pages/customer/Access';
import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate, Outlet, RouterProvider } from 'react-router-dom';
import { AppProvider, ToastViewport } from '@/context/AppContext';
import { Shell } from '@/layouts/Shell';
import Landing from '@/pages/Landing';
import AdminDashboard from '@/pages/admin/Dashboard';
import { TableSpinner } from '@/components/ui';

const Verifications = import.meta.env.MODE==='onboarding' && !__BOARD_DEMO__ ? lazy(() => import('@/pages/admin/Verifications')) : null;
const Customers = lazy(() => import('@/pages/admin/Customers'));
const Accounts = lazy(() => import('@/pages/admin/Accounts'));
const AdminLoans = lazy(() => import('@/pages/admin/Loans'));
const AdminTransactions = lazy(() => import('@/pages/admin/Transactions'));
const Deposits = lazy(() => import('@/pages/admin/Deposits'));
const Withdrawals = lazy(() => import('@/pages/admin/Withdrawals'));
const AdminSavings = lazy(() => import('@/pages/admin/Savings'));
const Approvals = lazy(() => import('@/pages/admin/Approvals'));
const Staff = lazy(() => import('@/pages/admin/Staff'));
const Reports = lazy(() => import('@/pages/admin/Reports'));
const Settings = lazy(() => import('@/pages/admin/Settings'));

function Lazy({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<div className="py-10"><TableSpinner /></div>}>{children}</Suspense>;
}

function AdminShell() {
  return (
    <Shell variant="admin" title="Admin portal" subtitle="Heritage Credit Solution — staff console" user={{ name: 'Adaeze Okoli', role: 'Administrator' }}>
      <Outlet />
    </Shell>
  );
}

const router = createBrowserRouter([
  ...['/access','/login','/signup','/recover','/verify','/app/access'].map(path => ({path,element:<Access/>})),
  { path: '/', element: (import.meta.env.DEV || __BOARD_DEMO__) ? <Landing /> : <Navigate to="/login" replace /> },
  {
    path: '/admin',
    element: <AdminShell />,
    children: [
      { index: true, element: <AdminDashboard /> },
      { path: 'customers', element: <Lazy><Customers /></Lazy> },
      ...(Verifications ? [{ path:'verifications', element:<Lazy><Verifications/></Lazy> }] : []),
      { path: 'accounts', element: <Lazy><Accounts /></Lazy> },
      { path: 'loans', element: <Lazy><AdminLoans /></Lazy> },
      { path: 'transactions', element: <Lazy><AdminTransactions /></Lazy> },
      { path: 'deposits', element: <Lazy><Deposits /></Lazy> },
      { path: 'withdrawals', element: <Lazy><Withdrawals /></Lazy> },
      { path: 'savings', element: <Lazy><AdminSavings /></Lazy> },
      { path: 'approvals', element: <Lazy><Approvals /></Lazy> },
      { path: 'staff', element: <Lazy><Staff /></Lazy> },
      { path: 'reports', element: <Lazy><Reports /></Lazy> },
      { path: 'settings', element: <Lazy><Settings /></Lazy> },
    ],
  },
  customerRoute,
]);

export default function App() {
  return (
    <AppProvider>
      {__BOARD_DEMO__ && (
        <a href="/" className="block bg-emerald-950 py-1 text-center text-xs font-semibold text-white">
          Board demo · Synthetic data only · Switch portal
        </a>
      )}
      <RouterProvider router={router} />
      <ToastViewport />
    </AppProvider>
  );
}
