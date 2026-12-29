import { Flex, Typography } from 'antd';
import { PaymentWizard } from './wizard/PaymentWizard';

/**
 * The module this remote exposes to the shell.
 * The shell mounts it at /payments/*.
 */
export default function PaymentsApp() {
  return (
    <Flex vertical gap="middle">
      <Typography.Title level={3} style={{ margin: 0 }}>
        Pay invoices
      </Typography.Title>
      <PaymentWizard />
    </Flex>
  );
}
