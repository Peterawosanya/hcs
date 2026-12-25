import type {
  ApprovalRequest,
  Customer,
  CustomerNotification,
  Loan,
  SavingsPlan,
  Staff,
  Transaction,
  WithdrawalRequest,
} from './types';

// Deterministic pseudo-random so every screen shows the same data per session.
let seed = 42;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
const between = (min: number, max: number) => Math.floor(min + rand() * (max - min + 1));

const daysAgo = (n: number, hourShift = 0): string => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(Math.max(0, 9 + hourShift), between(0, 59), 0, 0);
  return d.toISOString();
};

const CUSTOMER_SEEDS: Array<[string, string, string, 'Male' | 'Female', string, string, number]> = [
  ['Adebayo Ogunlesi', 'adebayo.ogunlesi@mail.com', '0803 421 8890', 'Male', 'Ikeja', 'Lagos', 3],
  ['Chiamaka Nwosu', 'chiamaka.nwosu@mail.com', '0812 776 4021', 'Female', 'Wuse', 'Abuja', 3],
  ['Ibrahim Musa Danjuma', 'ibrahim.danjuma@mail.com', '0706 118 3345', 'Male', 'Kano', 'Kano', 2],
  ['Funmilayo Adeyemi', 'funmilayo.adeyemi@mail.com', '0815 940 7712', 'Female', 'Ibadan', 'Oyo', 3],
  ['Emeka Obiora', 'emeka.obiora@mail.com', '0708 552 9903', 'Male', 'Onitsha', 'Anambra', 2],
  ['Aisha Bello', 'aisha.bello@mail.com', '0902 334 6678', 'Female', 'Kaduna', 'Kaduna', 2],
  ['Tunde Bakare', 'tunde.bakare@mail.com', '0813 207 5541', 'Male', 'Surulere', 'Lagos', 3],
  ['Ngozi Eze', 'ngozi.eze@mail.com', '0810 664 2287', 'Female', 'Aba', 'Abia', 1],
  ['Yusuf Abdulahi', 'yusuf.abdulahi@mail.com', '0705 889 1023', 'Male', 'Jos', 'Plateau', 2],
  ['Blessing Okonkwo', 'blessing.okonkwo@mail.com', '0814 773 5590', 'Female', 'Enugu', 'Enugu', 2],
  ['Segun Afolabi', 'segun.afolabi@mail.com', '0806 442 7789', 'Male', 'Abeokuta', 'Ogun', 3],
  ['Halima Suleiman', 'halima.suleiman@mail.com', '0703 991 4412', 'Female', 'Sokoto', 'Sokoto', 1],
  ['Chinedu Okafor', 'chinedu.okafor@mail.com', '0817 550 6634', 'Male', 'Port Harcourt', 'Rivers', 2],
  ['Folake Adeyinka', 'folake.adeyinka@mail.com', '0809 228 3345', 'Female', 'Lekki', 'Lagos', 3],
  ['Musa Ibrahim', 'musa.ibrahim@mail.com', '0704 667 9902', 'Male', 'Maiduguri', 'Borno', 1],
  ['Grace Etim', 'grace.etim@mail.com', '0811 340 2256', 'Female', 'Uyo', 'Akwa Ibom', 2],
  ['Olumide Fasoro', 'olumide.fasoro@mail.com', '0802 776 1189', 'Male', 'Victoria Island', 'Lagos', 3],
  ['Zainab Lawal', 'zainab.lawal@mail.com', '0701 883 5567', 'Female', 'Ilorin', 'Kwara', 2],
  ['Chuka Umeh', 'chuka.umeh@mail.com', '0816 220 7745', 'Male', 'Awka', 'Anambra', 2],
  ['Rukayat Balogun', 'rukayat.balogun@mail.com', '0909 441 3328', 'Female', 'Osogbo', 'Osun', 1],
  ['Damola Ojo', 'damola.ojo@mail.com', '0807 559 6612', 'Male', 'Ado-Ekiti', 'Ekiti', 2],
  ['Esther Ojoachuba', 'esther.ojoachuba@mail.com', '0702 334 8890', 'Female', 'Makurdi', 'Benue', 2],
  ['Sani Garba', 'sani.garba@mail.com', '0818 997 2245', 'Male', 'Minna', 'Niger', 1],
  ['Temitope Ajayi', 'temitope.ajayi@mail.com', '0805 118 7734', 'Female', 'Ondo City', 'Ondo', 3],
];

const purposes = [
  'Market goods restocking',
  'School fees',
  'Shop expansion',
  'Farming inputs',
  'Tailoring equipment',
  'Medical expenses',
  'Okada purchase',
  'Cold box / freezer financing',
  'Building materials',
  'POS agent float',
];

const narrations: Record<string, string[]> = {
  transfer: ['Transfer to Adewale Sam', 'Transfer from Kudi Express', 'Transfer to Mama Nkechi Ventures', 'Transfer from Jumia Pay'],
  deposit: ['Cash deposit - branch counter', 'Agent deposit - HCS Agent Ikorodu', 'Salary deposit - Lumina Global Ltd'],
  withdrawal: ['ATM withdrawal - Ikeja', 'Agent withdrawal', 'Over-the-counter withdrawal'],
  repayment: ['Loan repayment - instalment', 'Loan repayment - full settlement'],
  bill: ['IKEDC prepaid top-up', 'DSTV subscription', 'MTN airtime', 'GOTV subscription'],
  savings: ['Savings top-up', 'Automated savings deduction', 'Savings withdrawal to wallet'],
};

const channels: Array<'transfer' | 'deposit' | 'withdrawal' | 'repayment' | 'bill' | 'savings'> = [
  'transfer',
  'deposit',
  'withdrawal',
  'repayment',
  'bill',
  'savings',
];

export const customers: Customer[] = CUSTOMER_SEEDS.map((c, i) => {
  const [name, email, phone, gender, city, state, kycTier] = c;
  return {
    id: `CUS-${String(i + 1).padStart(4, '0')}`,
    name,
    email,
    phone,
    bvn: `22${between(10000000, 99999999)}${between(10, 99)}`,
    gender,
    address: `${between(2, 98)} ${pick(['Awolowo', 'Herbert Macaulay', 'Zik', 'Ahmadu Bello', 'Nnamdi Azikiwe', 'Obafemi'])} ${pick(['Way', 'Road', 'Street'])}`,
    city,
    state,
    status: i < 18 ? 'active' : i < 21 ? 'dormant' : 'suspended',
    joinedAt: daysAgo(between(30, 700)),
    accountId: `0${between(10000000, 99999999)}`,
    balance: between(5, 900) * 10_000 + between(0, 9) * 100,
    savingsBalance: between(0, 400) * 10_000,
    kycTier: kycTier as 1 | 2 | 3,
  };
});

export const loans: Loan[] = Array.from({ length: 14 }, (_, i) => {
  const cust = customers[between(0, customers.length - 1)];
  const amount = pick([50_000, 75_000, 100_000, 150_000, 250_000, 400_000, 500_000, 750_000, 1_000_000]);
  const status = (['pending', 'active', 'active', 'active', 'repaid', 'overdue', 'rejected'] as const)[
    i % 7
  ];
  const repaidRatio = status === 'repaid' ? 1 : status === 'active' ? between(20, 80) / 100 : 0;
  return {
    id: `LN-${String(i + 1).padStart(4, '0')}`,
    customerId: cust.id,
    customerName: cust.name,
    amount,
    interestRate: pick([4, 5, 6, 8]),
    tenureMonths: pick([3, 6, 9, 12, 18]),
    purpose: pick(purposes),
    status,
    appliedAt: daysAgo(between(5, 300)),
    amountRepaid: Math.round(amount * repaidRatio),
    nextDueDate: daysAgo(-between(3, 45)),
  };
}).sort((a, b) => +new Date(b.appliedAt) - +new Date(a.appliedAt));

export const transactions: Transaction[] = Array.from({ length: 120 }, (_, i) => {
  const cust = customers[between(0, customers.length - 1)];
  const channel = channels[i % channels.length];
  const status = rand() > 0.08 ? 'successful' : rand() > 0.5 ? 'pending' : 'failed';
  const type: 'credit' | 'debit' = ['deposit', 'repayment'].includes(channel)
    ? 'credit'
    : channel === 'transfer'
      ? rand() > 0.5
        ? 'credit'
        : 'debit'
      : 'debit';
  const amount = between(1, 250) * 2500;
  return {
    id: `TXN-${String(i + 1).padStart(4, '0')}`,
    reference: `HCS${between(100000, 999999)}NG`,
    customerId: cust.id,
    customerName: cust.name,
    type,
    channel,
    amount,
    fee: channel === 'transfer' ? pick([0, 10, 25, 50]) : 0,
    status: status as Transaction['status'],
    narration: pick(narrations[channel]),
    createdAt: daysAgo(between(0, 30), between(0, 12)),
  };
}).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));

export const savingsPlans: SavingsPlan[] = Array.from({ length: 10 }, (_, i) => {
  const cust = customers[__BOARD_DEMO__ && i === 0 ? 0 : (i * 2 + 1) % customers.length];
  const target = pick([100_000, 250_000, 500_000, 1_000_000]);
  return {
    id: `SAV-${String(i + 1).padStart(4, '0')}`,
    customerId: cust.id,
    customerName: cust.name,
    name: pick([
      'Market Day Savings',
      'Rent Fund',
      'School Fees Plan',
      'Business Expansion Club',
      'Olivia Target Plan',
      'Flexi Save',
    ]),
    target,
    balance: between(15, 95) / 100 * target,
    frequency: pick(['daily', 'weekly', 'monthly']),
    status: i < 7 ? 'active' : i === 7 ? 'matured' : 'withdrawn',
    maturityDate: daysAgo(-between(10, 200)),
  };
});

export const staff: Staff[] = [
  ['Adaeze Okoli', 'adaeze.okoli@heritagecs.ng', 'Admin', 'Head Office, Lagos'],
  ['Babatunde Cole', 'babatunde.cole@heritagecs.ng', 'Branch Manager', 'Ikeja Branch'],
  ['Fatima Aliyu', 'fatima.aliyu@heritagecs.ng', 'Loan Officer', 'Kano Branch'],
  ['Obinna Nnaji', 'obinna.nnaji@heritagecs.ng', 'Teller', 'Onitsha Branch'],
  ['Kemi Shonibare', 'kemi.shonibare@heritagecs.ng', 'Compliance', 'Head Office, Lagos'],
  ['Haruna Yakubu', 'haruna.yakubu@heritagecs.ng', 'Loan Officer', 'Abuja Branch'],
  ['Tolu Adepoju', 'tolu.adepoju@heritagecs.ng', 'Teller', 'Ibadan Branch'],
  ['Nnamdi Kalu', 'nnamdi.kalu@heritagecs.ng', 'Branch Manager', 'Aba Branch'],
].map(([name, email, role, branch], i) => ({
  id: `STF-${String(i + 1).padStart(3, '0')}`,
  name,
  email,
  role: role as Staff['role'],
  branch,
  status: i === 7 ? ('suspended' as const) : ('active' as const),
  joinedAt: daysAgo(between(90, 900)),
}));

export const approvals: ApprovalRequest[] = Array.from({ length: 8 }, (_, i) => {
  const cust = customers[between(0, customers.length - 1)];
  const kind = (['loan', 'withdrawal', 'account', 'loan', 'loan', 'withdrawal', 'account', 'loan'] as const)[i];
  return {
    id: `APR-${String(i + 1).padStart(3, '0')}`,
    kind,
    title:
      kind === 'loan'
        ? `Loan application — ${pick(purposes)}`
        : kind === 'withdrawal'
          ? 'Fixed deposit early withdrawal'
          : 'New account opening (KYC Tier 2)',
    requester: cust.name,
    amount: kind === 'account' ? 0 : between(3, 120) * 10_000,
    submittedAt: daysAgo(between(0, 6)),
    status: i < 6 ? 'pending' : i === 6 ? 'approved' : 'rejected',
    detail:
      kind === 'loan'
        ? `Requested ${pick([3, 6, 12])} months tenure at ${pick([4, 5, 6])}% monthly. Collateral: personal guarantee + 2 sureties.`
        : kind === 'withdrawal'
          ? 'Early termination of fixed deposit, interest prorated per policy section 4.2.'
          : 'Documents verified: national ID, utility bill and passport photograph on file.',
  };
});

export const withdrawalRequests: WithdrawalRequest[] = approvals
  .filter((a) => a.kind === 'withdrawal')
  .map((a, i) => ({
    id: `WDR-${String(i + 1).padStart(3, '0')}`,
    customerId: customers[i].id,
    customerName: a.requester,
    accountNumber: customers[i].accountId,
    amount: a.amount,
    status: a.status as WithdrawalRequest['status'],
    requestedAt: a.submittedAt,
  }));

export const notifications: CustomerNotification[] = [
  ['Transaction alert', 'Credit of ₦150,000.00 from Jumia Pay was successful.', 'transaction', 0],
  ['Loan approved', 'Congratulations! Your loan of ₦250,000.00 has been approved.', 'loan', 1],
  ['Savings milestone', 'You are 80% of the way to your Rent Fund target. Keep going!', 'savings', 2],
  ['Scheduled maintenance', 'Mobile banking will be unavailable Sunday 1AM - 3AM WAT.', 'system', 3],
  ['Repayment reminder', 'Your loan instalment of ₦45,833.33 is due in 5 days.', 'loan', 1],
  ['Transaction alert', 'Debit of ₦12,000.00 for MTN airtime was successful.', 'transaction', 0],
].map(([title, body, kind, d], i): CustomerNotification => ({
  id: `NTF-${i + 1}`,
  title: title as string,
  body: body as string,
  kind: kind as CustomerNotification['kind'],
  createdAt: daysAgo(d as number),
  read: i > 3,
}));

// ---- Derived analytics (stable, shared by dashboard + reports) ----

export const portfolioByStatus = [
  { name: 'Active', value: loans.filter((l) => l.status === 'active').reduce((s, l) => s + l.amount, 0), fill: '#F47A20' },
  { name: 'Pending', value: loans.filter((l) => l.status === 'pending').reduce((s, l) => s + l.amount, 0), fill: '#F79009' },
  { name: 'Repaid', value: loans.filter((l) => l.status === 'repaid').reduce((s, l) => s + l.amount, 0), fill: '#12B76A' },
  { name: 'Overdue', value: loans.filter((l) => l.status === 'overdue').reduce((s, l) => s + l.amount, 0), fill: '#F04438' },
];

export const monthlyDisbursement = [
  { month: 'Jun', disbursed: 3200000, repaid: 1850000 },
  { month: 'Jul', disbursed: 4100000, repaid: 2300000 },
  { month: 'Aug', disbursed: 3800000, repaid: 2700000 },
  { month: 'Sep', disbursed: 5200000, repaid: 3100000 },
  { month: 'Oct', disbursed: 4600000, repaid: 3600000 },
  { month: 'Nov', disbursed: 6100000, repaid: 4200000 },
  { month: 'Dec', disbursed: 5750000, repaid: 4850000 },
];

export const txnVolumeByDay = [
  { day: 'Mon', inflow: 1840000, outflow: 1220000 },
  { day: 'Tue', inflow: 2210000, outflow: 1560000 },
  { day: 'Wed', inflow: 1980000, outflow: 1410000 },
  { day: 'Thu', inflow: 2450000, outflow: 1730000 },
  { day: 'Fri', inflow: 2870000, outflow: 2140000 },
  { day: 'Sat', inflow: 1640000, outflow: 1290000 },
  { day: 'Sun', inflow: 920000, outflow: 640000 },
];

export const customerGrowth = [
  { month: 'Jun', customers: 412 },
  { month: 'Jul', customers: 448 },
  { month: 'Aug', customers: 501 },
  { month: 'Sep', customers: 553 },
  { month: 'Oct', customers: 610 },
  { month: 'Nov', customers: 674 },
  { month: 'Dec', customers: 726 },
];

export const totals = {
  totalCustomers: 726,
  totalDeposits: customers.reduce((s, c) => s + c.balance + c.savingsBalance, 0) * 6,
  outstandingLoans: loans
    .filter((l) => l.status === 'active' || l.status === 'overdue')
    .reduce((s, l) => s + (l.amount - l.amountRepaid), 0),
  activeLoans: loans.filter((l) => l.status === 'active').length + 41,
  totalRepayments:
    monthlyDisbursement.reduce((s, m) => s + m.repaid, 0),
  dailyTransactions: transactions.filter((t) => +new Date(t.createdAt) > Date.now() - 86400000).length * 37,
};
