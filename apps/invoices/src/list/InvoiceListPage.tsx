import { useReducer } from 'react';
import { Alert, Button, Flex, Input, Select, Typography } from 'antd';
import {
  getApiErrorMessage,
  INVOICE_STATUS_LABELS,
  INVOICE_STATUSES,
  useGetInvoicesQuery,
} from '@demo/shared';
import { InvoiceTable } from './InvoiceTable';
import { initialInvoiceListState, invoiceListReducer } from './invoiceListState';

const STATUS_OPTIONS = INVOICE_STATUSES.map((status) => ({
  value: status,
  label: INVOICE_STATUS_LABELS[status],
}));

export function InvoiceListPage() {
  const [listState, dispatch] = useReducer(invoiceListReducer, initialInvoiceListState);

  // The query runs again whenever listState changes. While the next page loads,
  // `data` still holds the previous page, so the table does not flash empty.
  const { data, isFetching, isError, error, refetch } = useGetInvoicesQuery(listState);

  return (
    <Flex vertical gap="middle">
      <Typography.Title level={3} style={{ margin: 0 }}>
        Invoices
      </Typography.Title>

      <Flex gap="middle" wrap>
        <Input.Search
          placeholder="Search by invoice number or customer"
          aria-label="Search invoices"
          allowClear
          onSearch={(search) => dispatch({ type: 'searchChanged', search })}
          style={{ width: 340 }}
        />
        <Select
          mode="multiple"
          allowClear
          placeholder="All statuses"
          aria-label="Filter by status"
          options={STATUS_OPTIONS}
          value={listState.statuses}
          onChange={(statuses) => dispatch({ type: 'statusesChanged', statuses })}
          style={{ minWidth: 260 }}
        />
      </Flex>

      {isError ? (
        <Alert
          type="error"
          showIcon
          title="The invoices could not be loaded"
          description={getApiErrorMessage(error)}
          action={<Button onClick={() => void refetch()}>Try again</Button>}
        />
      ) : (
        <InvoiceTable
          invoices={data?.items ?? []}
          total={data?.total ?? 0}
          page={listState.page}
          pageSize={listState.pageSize}
          sortBy={listState.sortBy}
          sortOrder={listState.sortOrder}
          loading={isFetching}
          onChange={(change) => dispatch({ type: 'tableChanged', ...change })}
        />
      )}
    </Flex>
  );
}
