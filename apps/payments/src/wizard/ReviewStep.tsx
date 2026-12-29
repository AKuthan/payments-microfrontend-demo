import { Descriptions, Flex, Table, Typography } from 'antd';
import {
  formatMoney,
  outstandingMinor,
  type Currency,
  type Invoice,
  type PaymentMethod,
} from '@demo/shared';
import { totalOutstandingMinor } from './validation';

export interface ReviewStepProps {
  invoices: Invoice[];
  currency: Currency;
  method: PaymentMethod;
  reference: string;
}

/** Step 3: a read-only summary of what is about to be paid. */
export function ReviewStep({ invoices, currency, method, reference }: ReviewStepProps) {
  return (
    <Flex vertical gap="middle">
      <Descriptions
        bordered
        column={1}
        size="small"
        items={[
          { key: 'method', label: 'Payment method', children: method.label },
          { key: 'reference', label: 'Payment reference', children: reference },
          {
            key: 'total',
            label: 'Total to pay',
            children: (
              <Typography.Text strong>
                {formatMoney(totalOutstandingMinor(invoices), currency)}
              </Typography.Text>
            ),
          },
        ]}
      />

      <Table<Invoice>
        rowKey="id"
        size="small"
        dataSource={invoices}
        pagination={false}
        columns={[
          { title: 'Invoice', dataIndex: 'number', key: 'number' },
          { title: 'Customer', dataIndex: 'customerName', key: 'customerName' },
          {
            title: 'Amount',
            key: 'amount',
            align: 'right',
            render: (_value, invoice) => formatMoney(outstandingMinor(invoice), currency),
          },
        ]}
      />
    </Flex>
  );
}
