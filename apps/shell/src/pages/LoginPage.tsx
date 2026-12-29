import { Alert, Button, Card, Flex, Form, Input } from 'antd';
import { Navigate, useNavigate } from 'react-router';
import { loggedIn } from '../store/authSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';

interface LoginFormValues {
  username: string;
  password: string;
}

export function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);

  if (user) {
    return <Navigate to="/invoices" replace />;
  }

  function handleFinish(values: LoginFormValues) {
    // Fake login: any user name and password are accepted. The password is not stored or sent.
    dispatch(loggedIn({ name: values.username }));
    void navigate('/invoices');
  }

  return (
    <Flex justify="center" align="center" style={{ minHeight: '100%', background: '#f5f5f5' }}>
      <Card title="Payments back office" style={{ width: 380 }}>
        <Alert
          type="info"
          showIcon
          title="Demo login. Any user name and password will work."
          style={{ marginBottom: 24 }}
        />
        <Form<LoginFormValues> layout="vertical" onFinish={handleFinish} requiredMark={false}>
          <Form.Item
            label="User name"
            name="username"
            rules={[{ required: true, whitespace: true, message: 'Enter a user name' }]}
          >
            <Input autoComplete="username" autoFocus />
          </Form.Item>
          <Form.Item
            label="Password"
            name="password"
            rules={[{ required: true, message: 'Enter a password' }]}
          >
            <Input.Password autoComplete="off" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block>
            Log in
          </Button>
        </Form>
      </Card>
    </Flex>
  );
}
