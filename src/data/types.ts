export type CustomerStatus = 'active' | 'dormant' | 'suspended';
export type LoanStatus = 'pending' | 'active' | 'repaid' | 'rejected' | 'overdue';
export type TxnType = 'credit' | 'debit';
export type TxnChannel = 'transfer' | 'deposit' | 'withdrawal' | 'repayment' | 'bill' | 'savings';
export type TxnStatus = 'successful' | 'pending' | 'failed';
export type AccountType = 'savings' | 'current' | 'fixed' | 'wallet';
export type SavingsStatus = 'active' | 'matured' | 'withdrawn';
export type StaffRole = 'Admin' | 'Loan Officer' | 'Teller' | 'Compliance' | 'Branch Manager';

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  bvn: string;
  gender: 'Male' | 'Female';
  address: string;
  city: string;
  state: string;
  status: CustomerStatus;
  joinedAt: string;
  accountId: string;
  balance: number;
  savingsBalance: number;
  kycTier: 1 | 2 | 3;
}

export interface Loan {
  id: string;
  customerId: string;
  customerName: string;
  amount: number;
  interestRate: number;
  tenureMonths: number;
  purpose: string;
  status: LoanStatus;
  appliedAt: string;
  amountRepaid: number;
  nextDueDate: string;
}

export interface Transaction {
  id: string;
  reference: string;
  customerId: string;
  customerName: string;
  type: TxnType;
  channel: TxnChannel;
  amount: number;
  fee: number;
  status: TxnStatus;
  narration: string;
  createdAt: string;
}

export interface SavingsPlan {
  id: string;
  customerId: string;
  customerName: string;
  name: string;
  target: number;
  balance: number;
  frequency: 'daily' | 'weekly' | 'monthly';
  status: SavingsStatus;
  maturityDate: string;
}

export interface Staff {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  branch: string;
  status: 'active' | 'suspended';
  joinedAt: string;
}

export interface ApprovalRequest {
  id: string;
  kind: 'loan' | 'withdrawal' | 'account';
  title: string;
  requester: string;
  amount: number;
  submittedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  detail: string;
}

export interface CustomerNotification {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  kind: 'transaction' | 'loan' | 'savings' | 'system';
}

export interface WithdrawalRequest {
  id: string;
  customerId: string;
  customerName: string;
  accountNumber: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: string;
}
