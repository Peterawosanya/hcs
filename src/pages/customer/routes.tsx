import Move from './Move';
import { lazy } from 'react';
import type { RouteObject } from 'react-router-dom';
import { CustomerShell } from './CustomerShell';
const pages = {
  '': lazy(() => import('./Home')),
  invest: lazy(() => import('./Invest')),
  loans: lazy(() => import('./MyLoans')),
  savings: lazy(() => import('./Savings')),
  transactions: lazy(() => import('./CustomerTransactions')),
  accounts: lazy(() => import('./MyAccounts')),
  notifications: lazy(() => import('./Notifications')),
  profile: lazy(() => import('./Profile')),
  cards: lazy(() => import('./Cards')),
  transfers: lazy(() => import('./Transfers')),
  payments: lazy(() => import('./Payments')),
  wallet: lazy(() => import('./Wallet')),
  move: Move,
  access: lazy(() => import('./Access')),
};
export const customerRoute: RouteObject = {
  path: '/app',
  element: <CustomerShell />,
  children: Object.entries(pages).map(([path, Page]) =>
    path ? { path, element: <Page /> } : { index: true, element: <Page /> },
  ),
};
