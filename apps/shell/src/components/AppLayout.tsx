import { CreditCardOutlined, FileTextOutlined } from '@ant-design/icons';
import { Button, Flex, Layout, Menu, Typography } from 'antd';
import { Link, Outlet, useLocation } from 'react-router';
import { loggedOut } from '../store/authSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';

const NAVIGATION = [
  { key: '/invoices', icon: <FileTextOutlined />, label: <Link to="/invoices">Invoices</Link> },
  {
    key: '/payments',
    icon: <CreditCardOutlined />,
    label: <Link to="/payments">Pay invoices</Link>,
  },
];

/** The frame around every page: header, side navigation and the content area. */
export function AppLayout() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const location = useLocation();

  // "/invoices/inv-0001" still highlights the "Invoices" menu item.
  const selectedKey = NAVIGATION.find((item) => location.pathname.startsWith(item.key))?.key;

  return (
    <Layout style={{ minHeight: '100%' }}>
      <Layout.Header>
        <Flex justify="space-between" align="center" style={{ height: '100%' }}>
          <Typography.Text strong style={{ color: '#fff', fontSize: 18 }}>
            Payments back office
          </Typography.Text>
          <Flex align="center" gap="middle">
            <Typography.Text style={{ color: '#fff' }}>{user?.name}</Typography.Text>
            <Button onClick={() => dispatch(loggedOut())}>Log out</Button>
          </Flex>
        </Flex>
      </Layout.Header>
      <Layout>
        <Layout.Sider theme="light" width={220}>
          <Menu
            mode="inline"
            items={NAVIGATION}
            selectedKeys={selectedKey ? [selectedKey] : []}
            style={{ height: '100%' }}
          />
        </Layout.Sider>
        <Layout.Content style={{ padding: 24 }}>
          {/* The matched child route (a remote, or the "not found" page) renders here. */}
          <Outlet />
        </Layout.Content>
      </Layout>
    </Layout>
  );
}
