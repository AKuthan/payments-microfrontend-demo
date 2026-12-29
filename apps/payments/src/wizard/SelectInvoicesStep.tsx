import { Alert, Button, Flex, Table, Typography, type TableProps } from 'antd';
import {
  formatDate,
  formatMoney,
  INVOICE_STATUS_LABELS,
  outstandingMinor,
  type Invoice,
} from '@demo/shared';
import { selectionCurrency, totalOutstandingMinor } from './validation';

export interface SelectInvoicesStepProps {
  /** The current page of invoices that can be paid */
  invoices: Invoice[];
  total: number;
  page: number;
  pageSize: number;
  loading: boolean;
  /** Set when the invoices could not be loaded */
  loadErrorMessage?: string;
  onRetry: () => void;
  selectedInvoices: Invoice[];
  /** Message from validateInvoiceSelection, or null when there is nothing to show */
  validationError: string | null;
  onSelectionChange: (selectedIds: string[]) => void;
  onPageChange: (page: number) => void;
}

const columns: TableProps<Invoice>['columns'] = [
  { title: 'Invoice', dataIndex: 'number', key: 'number' },
  { title: 'Customer', dataIndex: 'customerName', key: 'customerName' },
  { title: 'Due', key: 'dueDate', render: (_value, invoice) => formatDate(invoice.dueDate) },
  {
    title: 'Status',
    key: 'status',
    render: (_value, invoice) => INVOICE_STATUS_LABELS[invoice.status],
  },
  {
    title: 'Outstanding',
    key: 'outstanding',
    align: 'right',
    render: (_value, invoice) => formatMoney(outstandingMinor(invoice), invoice.currency),
  },
];

function describeSelection(selectedInvoices: Invoice[]): string {
  const count = selectedInvoices.length;
  if (count === 0) {
    return 'No invoices selected';
  }
  const label = count === 1 ? '1 invoice selected' : `${count} invoices selected`;
  const currency = selectionCurrency(selectedInvoices);
  // A total only makes sense when every selected invoice has the same currency.
  if (!currency) {
    return label;
  }
  return `${label}, total ${formatMoney(totalOutstandingMinor(selectedInvoices), currency)}`;
}

/** Step 1: choose which invoices to pay. Every invoice is paid in full. */
export function SelectInvoicesStep({
  invoices,
  total,
  page,
  pageSize,
  loading,
  loadErrorMessage,
  onRetry,
  selectedInvoices,
  validationError,
  onSelectionChange,
  onPageChange,
}: SelectInvoicesStepProps) {
  if (loadErrorMessage) {
    return (
      <Alert
        type="error"
        showIcon
        title="The invoices could not be loaded"
        description={loadErrorMessage}
        action={<Button onClick={onRetry}>Try again</Button>}
      />
    );
  }

  return (
    <Flex vertical gap="middle">
      {validationError && <Alert type="error" showIcon title={validationError} />}

      <Table<Invoice>
        rowKey="id"
        columns={columns}
        dataSource={invoices}
        loading={loading}
        locale={{ emptyText: 'There are no invoices waiting for payment.' }}
        rowSelection={{
          selectedRowKeys: selectedInvoices.map((invoice) => invoice.id),
          // Keep rows selected when the user moves to another page.
          preserveSelectedRowKeys: true,
          onChange: (selectedRowKeys) => onSelectionChange(selectedRowKeys.map(String)),
        }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: false,
          onChange: onPageChange,
        }}
      />

      <Typography.Text strong>{describeSelection(selectedInvoices)}</Typography.Text>
    </Flex>
  );
}
