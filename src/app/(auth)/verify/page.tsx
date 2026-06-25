import { Mail, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export const metadata = {
  title: 'Verify Email',
  description: 'A verification link has been sent to your email.',
};

export default function VerifyPage() {
  return (
    <div className="flex flex-col items-center justify-center space-y-6 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] shadow-glow-accent">
        <Mail className="h-6 w-6" />
      </div>

      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Check your email
        </h1>
        <p className="text-sm text-[var(--text-secondary)] max-w-sm">
          We have sent a verification link to your email address. Please click the link to verify your account and sign in.
        </p>
      </div>

      <Link
        href="/login"
        className={cn(
          buttonVariants({ variant: 'outline' }),
          "border-[var(--border-default)] hover:bg-[var(--bg-overlay)] hover:text-[var(--text-primary)] flex items-center gap-2"
        )}
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Login
      </Link>
    </div>
  );
}
