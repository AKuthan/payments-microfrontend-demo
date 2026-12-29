import { Tag } from 'antd';
import { INVOICE_STATUS_LABELS, type InvoiceStatus } from '@demo/shared';

const STATUS_COLORS: Record<InvoiceStatus, string> = {
  open: 'blue',
  partially_paid: 'gold',
  paid: 'green',
  overdue: 'red',
};

export function InvoiceStatusTag({ status }: { status: InvoiceStatus }) {
  return <Tag color={STATUS_COLORS[status]}>{INVOICE_STATUS_LABELS[status]}</Tag>;
}
