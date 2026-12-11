import { lazy, Suspense } from 'react';
import { createBrowserRouter, Outlet, RouterProvider } from 'react-router-dom';
import { AppProvider, ToastViewport } from '@/context/AppContext';
import { Shell } from '@/layouts/Shell';
import Landing from '@/pages/Landing';
import AdminDashboard from '@/pages/admin/Dashboard';
import { TableSpinner } from '@/components/ui';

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

const CustomerHome = lazy(() => import('@/pages/customer/Home'));
const Wallet = lazy(() => import('@/pages/customer/Wallet'));
const Transfers = lazy(() => import('@/pages/customer/Transfers'));
const Payments = lazy(() => import('@/pages/customer/Payments'));
const CustomerSavings = lazy(() => import('@/pages/customer/Savings'));
const MyLoans = lazy(() => import('@/pages/customer/MyLoans'));
const CustomerTransactions = lazy(() => import('@/pages/customer/CustomerTransactions'));
const MyAccounts = lazy(() => import('@/pages/customer/MyAccounts'));
const Notifications = lazy(() => import('@/pages/customer/Notifications'));
const Profile = lazy(() => import('@/pages/customer/Profile'));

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

function CustomerShell() {
  return (
    <Shell variant="customer" title="Digital banking" subtitle="Your money, your way" user={{ name: 'Adebayo Ogunlesi', role: 'Customer' }}>
      <Outlet />
    </Shell>
  );
}

const router = createBrowserRouter([
  { path: '/', element: <Landing /> },
  {
    path: '/admin',
    element: <AdminShell />,
    children: [
      { index: true, element: <AdminDashboard /> },
      { path: 'customers', element: <Lazy><Customers /></Lazy> },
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
  {
    path: '/app',
    element: <CustomerShell />,
    children: [
      { index: true, element: <Lazy><CustomerHome /></Lazy> },
      { path: 'accounts', element: <Lazy><MyAccounts /></Lazy> },
      { path: 'wallet', element: <Lazy><Wallet /></Lazy> },
      { path: 'transfers', element: <Lazy><Transfers /></Lazy> },
      { path: 'payments', element: <Lazy><Payments /></Lazy> },
      { path: 'savings', element: <Lazy><CustomerSavings /></Lazy> },
      { path: 'loans', element: <Lazy><MyLoans /></Lazy> },
      { path: 'transactions', element: <Lazy><CustomerTransactions /></Lazy> },
      { path: 'notifications', element: <Lazy><Notifications /></Lazy> },
      { path: 'profile', element: <Lazy><Profile /></Lazy> },
    ],
  },
]);

export default function App() {
  return (
    <AppProvider>
      <RouterProvider router={router} />
      <ToastViewport />
    </AppProvider>
  );
}
