import { Table, type TableProps } from 'antd';
import { Link } from 'react-router';
import {
  formatDate,
  formatMoney,
  outstandingMinor,
  type Invoice,
  type InvoiceSortField,
  type SortOrder,
} from '@demo/shared';
import { InvoiceStatusTag } from '../components/InvoiceStatusTag';
import type { TableChange } from './invoiceListState';

export interface InvoiceTableProps {
  invoices: Invoice[];
  /** Number of invoices on the server that match the filters, across all pages */
  total: number;
  page: number;
  pageSize: number;
  sortBy?: InvoiceSortField;
  sortOrder?: SortOrder;
  loading: boolean;
  onChange: (change: TableChange) => void;
}

const SORTABLE_FIELDS: readonly string[] = [
  'number',
  'customerName',
  'issueDate',
  'dueDate',
  'totalMinor',
] satisfies InvoiceSortField[];

function isSortField(value: unknown): value is InvoiceSortField {
  return typeof value === 'string' && SORTABLE_FIELDS.includes(value);
}

/**
 * Shows one page of invoices. It holds no data and makes no requests: the parent passes the
 * rows in and is told when the user asks for another page or another sort order.
 * Sorting and paging happen on the server, so the table never sorts the rows itself.
 */
export function InvoiceTable({
  invoices,
  total,
  page,
  pageSize,
  sortBy,
  sortOrder,
  loading,
  onChange,
}: InvoiceTableProps) {
  // Ant Design names the directions "ascend"/"descend". The API uses "asc"/"desc".
  const antdSortOrder = sortOrder === 'desc' ? 'descend' : 'ascend';

  function sortableColumn(field: InvoiceSortField) {
    return {
      dataIndex: field,
      key: field,
      sorter: true,
      sortOrder: sortBy === field ? antdSortOrder : null,
    } as const;
  }

  const columns: TableProps<Invoice>['columns'] = [
    {
      title: 'Invoice',
      ...sortableColumn('number'),
      // A relative link: /invoices + /inv-0001. This remote does not know where it is mounted.
      render: (_value, invoice) => <Link to={invoice.id}>{invoice.number}</Link>,
    },
    { title: 'Customer', ...sortableColumn('customerName') },
    {
      title: 'Issued',
      ...sortableColumn('issueDate'),
      render: (_value, invoice) => formatDate(invoice.issueDate),
    },
    {
      title: 'Due',
      ...sortableColumn('dueDate'),
      render: (_value, invoice) => formatDate(invoice.dueDate),
    },
    {
      title: 'Total',
      ...sortableColumn('totalMinor'),
      align: 'right',
      render: (_value, invoice) => formatMoney(invoice.totalMinor, invoice.currency),
    },
    {
      title: 'Outstanding',
      key: 'outstanding',
      align: 'right',
      render: (_value, invoice) => formatMoney(outstandingMinor(invoice), invoice.currency),
    },
    {
      title: 'Status',
      key: 'status',
      render: (_value, invoice) => <InvoiceStatusTag status={invoice.status} />,
    },
  ];

  const handleTableChange: TableProps<Invoice>['onChange'] = (pagination, _filters, sorter) => {
    const activeSorter = Array.isArray(sorter) ? sorter[0] : sorter;
    const isSorted = isSortField(activeSorter?.field) && Boolean(activeSorter?.order);

    onChange({
      page: pagination.current ?? 1,
      pageSize: pagination.pageSize ?? pageSize,
      sortBy: isSorted && isSortField(activeSorter?.field) ? activeSorter.field : undefined,
      sortOrder: isSorted ? (activeSorter?.order === 'descend' ? 'desc' : 'asc') : undefined,
    });
  };

  return (
    <Table<Invoice>
      rowKey="id"
      columns={columns}
      dataSource={invoices}
      loading={loading}
      onChange={handleTableChange}
      locale={{ emptyText: 'No invoices match these filters.' }}
      pagination={{
        current: page,
        pageSize,
        total,
        showSizeChanger: true,
        pageSizeOptions: [10, 20, 50],
        showTotal: (count) => `${count} invoices`,
      }}
    />
  );
}
