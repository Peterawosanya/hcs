import {
  ArrowUpRight,
  ArrowDownLeft,
  ReceiptText,
  CalendarDays,
  Smartphone,
} from 'lucide-react';
import { Balance, MenuLink } from './UI';
export default function Move() {
  return (
    <div className="narrow">
      {(import.meta.env.DEV || __BOARD_DEMO__) && <Balance />}
      <MenuLink to="/app/transfers">
        <ArrowUpRight />
        Send money
      </MenuLink>
      <MenuLink to="/app/loans">
        <CalendarDays />
        Loan repayments
      </MenuLink>
      <MenuLink to="/app/wallet">
        <ArrowDownLeft />
        Add or withdraw money
      </MenuLink>
      <MenuLink to="/app/payments">
        <ReceiptText />
        Pay a bill
      </MenuLink>
      <MenuLink to="/app/payments?service=airtime">
        <Smartphone />
        Airtime or data
      </MenuLink>
    </div>
  );
}
