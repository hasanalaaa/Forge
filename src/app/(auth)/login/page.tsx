import { LoginForm } from '@/components/auth/LoginForm';

export const metadata = {
  title: 'Sign In',
  description: 'Log in to your Forge account.',
};

export default function LoginPage() {
  return <LoginForm />;
}
