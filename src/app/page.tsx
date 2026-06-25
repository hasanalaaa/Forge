import Link from 'next/link';
import { ArrowRight, Hammer, Shield, Cpu, Activity, Play } from 'lucide-react';
import { auth } from '@/lib/auth';
import { WebGLScene } from '@/components/three/WebGLScene';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export const metadata = {
  description: 'Self-hostable LLM evaluation and prompt engineering platform.',
};

export default async function HomePage() {
  const session = await auth();
  const isLoggedIn = !!session?.user;

  return (
    <div className="relative min-h-dvh overflow-hidden bg-[var(--bg-base)] text-[var(--text-primary)] font-sans">
      {/* Glow Effects */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[500px] pointer-events-none opacity-30 bg-[radial-gradient(ellipse_at_top,var(--accent-glow),transparent_60%)]" />

      {/* Header */}
      <header className="relative z-10 mx-auto max-w-7xl px-6 h-16 flex items-center justify-between border-b border-[var(--border-subtle)]">
        <Link href="/" className="flex items-center gap-2 font-bold select-none">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)] text-white shadow-glow-accent">
            <Hammer className="h-4.5 w-4.5" />
          </div>
          <span className="gradient-text font-black text-lg tracking-wider">FORGE</span>
        </Link>

        <div className="flex items-center gap-4">
          {isLoggedIn ? (
            <Link
              href="/dashboard"
              className={cn(
                buttonVariants({ variant: 'outline' }),
                "border-[var(--border-default)] hover:bg-[var(--bg-overlay)] hover:text-[var(--text-primary)]"
              )}
            >
              Enter Console
            </Link>
          ) : (
            <>
              <Link href="/login" className="text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
                Sign In
              </Link>
              <Link
                href="/register"
                className={cn(
                  buttonVariants({ variant: 'default' }),
                  "bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white font-semibold"
                )}
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 mx-auto max-w-7xl px-6 pt-20 pb-24 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        {/* Left Side: Copy */}
        <div className="flex flex-col gap-6 max-w-xl text-left">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-overlay)] px-3 py-1 text-xs font-semibold text-[var(--accent-electric)] w-fit shadow-inset">
            <Shield className="h-3.5 w-3.5" />
            Production-Ready & Open Source
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] text-[var(--text-primary)]">
            Evaluate Prompts.<br />
            <span className="gradient-text">Trace Execution.</span><br />
            Optimize LLMs.
          </h1>
          <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed">
            Forge is a developer-first, self-hostable playground and evaluation engine. Test prompts across multiple LLMs, trace nested spans, run offline evaluation datasets, and track budgets from a unified Obsidian console.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            {isLoggedIn ? (
              <Link
                href="/dashboard"
                className={cn(
                  buttonVariants({ variant: 'default', size: 'lg' }),
                  "bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white px-6 font-semibold"
                )}
              >
                Go to Dashboard <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/register"
                  className={cn(
                    buttonVariants({ variant: 'default', size: 'lg' }),
                    "bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white px-6 font-semibold"
                  )}
                >
                  Create Free Account <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className={cn(
                    buttonVariants({ variant: 'outline', size: 'lg' }),
                    "border-[var(--border-default)] hover:bg-[var(--bg-overlay)] hover:text-[var(--text-primary)] px-6"
                  )}
                >
                  Log In
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Right Side: Graphic Visual (WebGL scene) */}
        <div className="relative flex items-center justify-center pointer-events-none w-full aspect-square max-w-[500px] mx-auto">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,var(--accent-glow),transparent_70%)]" />
          <WebGLScene className="h-full w-full" />
        </div>
      </main>

      {/* Feature Showcase Grid */}
      <section className="relative z-10 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-16">
        <div className="mx-auto max-w-7xl px-6 grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Feature 1 */}
          <div className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--bg-overlay)] text-[var(--accent-primary)]">
              <Play className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">Multi-Model Playground</h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Compare token stream responses side-by-side between OpenAI, Anthropic, Gemini, Groq, and local Ollama instances.
            </p>
          </div>

          {/* Feature 2 */}
          <div className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--bg-overlay)] text-[var(--accent-secondary)]">
              <Activity className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">Nested Span Traces</h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Drill down into API request parameters, step token consumption, model cost aggregates, and debug call stacks.
            </p>
          </div>

          {/* Feature 3 */}
          <div className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--bg-overlay)] text-[var(--accent-tertiary)]">
              <Cpu className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">Programmatic Judges</h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Execute batch test runs using semantic similarity filters, regex patterns, or LLM-as-a-judge classifiers on uploaded datasets.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-[var(--border-subtle)] bg-[var(--bg-base)] py-8 text-center text-xs text-[var(--text-tertiary)] select-none">
        <p>&copy; {new Date().getFullYear()} Forge PROJECT. Open-source under the MIT License.</p>
      </footer>
    </div>
  );
}
