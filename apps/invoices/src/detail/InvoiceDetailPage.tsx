import { Button, Card, Descriptions, Flex, Result, Skeleton, Table, Typography } from 'antd';
import { Link, useNavigate, useParams } from 'react-router';
import {
  formatDate,
  formatMoney,
  getApiErrorMessage,
  getApiErrorStatus,
  outstandingMinor,
  useGetInvoiceQuery,
  type InvoiceLine,
  type InvoicePayment,
} from '@demo/shared';
import { InvoiceStatusTag } from '../components/InvoiceStatusTag';

// ".." is relative to this route, so it leads to the list wherever the remote is mounted.
const backToList = <Link to="..">Back to invoices</Link>;

export function InvoiceDetailPage() {
  const { invoiceId = '' } = useParams();
  const navigate = useNavigate();
  const { data: invoice, isLoading, isError, error, refetch } = useGetInvoiceQuery(invoiceId);

  if (isLoading) {
    return <Skeleton active paragraph={{ rows: 8 }} />;
  }

  if (isError && getApiErrorStatus(error) === 404) {
    return (
      <Result
        status="404"
        title="Invoice not found"
        subTitle={`There is no invoice with the ID "${invoiceId}".`}
        extra={backToList}
      />
    );
  }

  if (isError || !invoice) {
    return (
      <Result
        status="error"
        title="The invoice could not be loaded"
        subTitle={getApiErrorMessage(error)}
        extra={[
          <Button key="retry" type="primary" onClick={() => void refetch()}>
            Try again
          </Button>,
          <span key="back">{backToList}</span>,
        ]}
      />
    );
  }

  const { currency } = invoice;
  const outstanding = outstandingMinor(invoice);

  return (
    <Flex vertical gap="middle">
      <Flex justify="space-between" align="center" wrap gap="middle">
        <Flex align="center" gap="middle">
          <Typography.Title level={3} style={{ margin: 0 }}>
            {invoice.number}
          </Typography.Title>
          <InvoiceStatusTag status={invoice.status} />
        </Flex>
        <Flex gap="middle" align="center">
          {backToList}
          {outstanding > 0 && (
            // An absolute path into the payments remote. The URL is the only thing the two
            // remotes know about each other: neither imports code from the other.
            <Button
              type="primary"
              onClick={() => void navigate(`/payments?invoiceId=${encodeURIComponent(invoice.id)}`)}
            >
              Pay this invoice
            </Button>
          )}
        </Flex>
      </Flex>

      <Card>
        <Descriptions
          column={{ xs: 1, md: 3 }}
          items={[
            { key: 'customer', label: 'Customer', children: invoice.customerName },
            { key: 'issued', label: 'Issued', children: formatDate(invoice.issueDate) },
            { key: 'due', label: 'Due', children: formatDate(invoice.dueDate) },
            { key: 'total', label: 'Total', children: formatMoney(invoice.totalMinor, currency) },
            { key: 'paid', label: 'Paid', children: formatMoney(invoice.paidMinor, currency) },
            {
              key: 'outstanding',
              label: 'Outstanding',
              children: formatMoney(outstanding, currency),
            },
          ]}
        />
      </Card>

      <Card title="Lines">
        <Table<InvoiceLine>
          rowKey={(line) => `${line.description}-${line.quantity}-${line.unitPriceMinor}`}
          dataSource={invoice.lines}
          pagination={false}
          locale={{ emptyText: 'This invoice has no lines.' }}
          columns={[
            { title: 'Description', dataIndex: 'description', key: 'description' },
            { title: 'Quantity', dataIndex: 'quantity', key: 'quantity', align: 'right' },
            {
              title: 'Unit price',
              key: 'unitPrice',
              align: 'right',
              render: (_value, line) => formatMoney(line.unitPriceMinor, currency),
            },
            {
              title: 'Amount',
              key: 'amount',
              align: 'right',
              render: (_value, line) => formatMoney(line.quantity * line.unitPriceMinor, currency),
            },
          ]}
        />
      </Card>

      <Card title="Payments">
        <Table<InvoicePayment>
          rowKey="paymentId"
          dataSource={invoice.payments}
          pagination={false}
          locale={{ emptyText: 'No payments have been made on this invoice.' }}
          columns={[
            { title: 'Payment', dataIndex: 'paymentId', key: 'paymentId' },
            {
              title: 'Date',
              key: 'paidAt',
              render: (_value, payment) => formatDate(payment.paidAt),
            },
            { title: 'Method', dataIndex: 'methodLabel', key: 'methodLabel' },
            {
              title: 'Amount',
              key: 'amount',
              align: 'right',
              render: (_value, payment) => formatMoney(payment.amountMinor, currency),
            },
          ]}
        />
      </Card>
    </Flex>
  );
}
