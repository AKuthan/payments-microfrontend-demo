import { Result } from 'antd';
import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <Result
      status="404"
      title="Page not found"
      subTitle="The address does not match any page in this application."
      extra={<Link to="/invoices">Go to invoices</Link>}
    />
  );
}
