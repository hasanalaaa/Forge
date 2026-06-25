import { ArrowLeft, Clock, Coins, Cpu, FileText, Terminal, Settings, AlertCircle, Calendar } from 'lucide-react';
import Link from 'next/link';
import { redirect, notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { cn, formatDateTime, formatLatency } from '@/lib/utils';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { CopyButton } from '@/components/shared/CopyButton';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface TraceDetailPageProps {
  params: Promise<{
    traceId: string;
  }>;
}

function formatPrecisionCost(cost: number | null): string {
  if (cost === null || cost === undefined || cost === 0) return '$0.000000';
  if (cost < 0.01) {
    return `$${cost.toFixed(6)}`;
  }
  return `$${cost.toFixed(4)}`;
}

export default async function TraceDetailPage({ params }: TraceDetailPageProps) {
  const session = await auth();
  if (!session?.user) {
    redirect('/login');
  }

  const { traceId } = await params;

  // Retrieve the trace details, including the optional prompt template name
  const trace = await prisma.trace.findUnique({
    where: { id: traceId },
    include: {
      prompt: {
        select: { name: true },
      },
    },
  });

  if (!trace) {
    notFound();
  }

  // Safely parse request payload JSON
  const payload = (trace.requestPayload || {}) as {
    prompt?: string;
    params?: {
      temperature?: number;
      maxTokens?: number;
      topP?: number;
      frequencyPenalty?: number;
      presencePenalty?: number;
      systemPrompt?: string;
    };
  };

  const systemPrompt = payload?.params?.systemPrompt || null;
  const userPrompt = payload?.prompt || '';
  const parameters = payload?.params || {};
  const metadata = (trace.metadata || {}) as Record<string, unknown>;

  const mapTraceStatusToBadge = (status: typeof trace.status) => {
    switch (status) {
      case 'RUNNING':
        return <StatusBadge status="running" label="Running" />;
      case 'COMPLETED':
        return <StatusBadge status="success" label="Completed" />;
      case 'ERROR':
        return <StatusBadge status="error" label="Error" />;
      case 'CANCELLED':
        return <StatusBadge status="warning" label="Cancelled" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Back button and Header */}
      <div>
        <Link 
          href="/traces"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors select-none mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Traces Log
        </Link>
        
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Trace Details
            </h1>
            <div className="flex items-center gap-1 rounded bg-[var(--bg-overlay)] border border-[var(--border-subtle)] px-2 py-0.5 text-xs font-mono text-[var(--text-secondary)] select-all">
              {trace.id}
              <CopyButton value={trace.id} className="h-5 w-5 ml-1" />
            </div>
            {mapTraceStatusToBadge(trace.status)}
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 select-none">
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardDescription className="text-2xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Model & Provider
            </CardDescription>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="font-semibold text-sm text-[var(--text-primary)] line-clamp-1">
              {trace.model}
            </div>
            <div className="text-3xs uppercase tracking-wider font-bold text-[var(--text-tertiary)] mt-0.5">
              {trace.provider}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardDescription className="text-2xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[var(--accent-secondary)]" />
              Latency Duration
            </CardDescription>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-lg font-bold text-[var(--text-primary)]">
              {trace.latencyMs !== null ? formatLatency(trace.latencyMs) : '—'}
            </div>
            <div className="text-3xs text-[var(--text-tertiary)] font-bold mt-0.5 flex items-center gap-1">
              <Calendar className="h-2.5 w-2.5" />
              {formatDateTime(trace.createdAt)}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardDescription className="text-2xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] flex items-center gap-1.5">
              <Coins className="h-3.5 w-3.5 text-[var(--accent-tertiary)]" />
              Trace Cost
            </CardDescription>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-lg font-bold text-[var(--text-primary)] font-mono">
              {trace.status === 'COMPLETED' ? formatPrecisionCost(trace.estimatedCost) : '—'}
            </div>
            <div className="text-3xs text-[var(--text-tertiary)] font-bold mt-0.5">
              Approximate USD
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardDescription className="text-2xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] flex items-center gap-1.5">
              <Terminal className="h-3.5 w-3.5 text-[var(--accent-electric)]" />
              Token Metrics
            </CardDescription>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-lg font-bold text-[var(--text-primary)]">
              {trace.status === 'COMPLETED' ? `${trace.totalTokens || 0} tokens` : '—'}
            </div>
            <div className="text-3xs text-[var(--text-tertiary)] font-bold mt-0.5">
              {trace.status === 'COMPLETED' ? `Prompt: ${trace.promptTokens} • Completion: ${trace.completionTokens}` : '—'}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Breakdown Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Side: Parameters, Prompt Template link, raw payload JSON */}
        <div className="space-y-6 lg:col-span-4">
          {/* Associated Prompt Card */}
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <FileText className="h-4 w-4 text-[var(--accent-primary)]" />
                Prompt Template
              </CardTitle>
            </CardHeader>
            <CardContent>
              {trace.prompt ? (
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs text-[var(--text-secondary)]">Linked Prompt:</span>
                  <Link
                    href={`/prompts/${trace.promptId}`}
                    className="text-xs font-semibold text-[var(--accent-electric)] hover:underline inline-flex items-center gap-1.5"
                  >
                    {trace.prompt.name}
                  </Link>
                </div>
              ) : (
                <span className="text-xs text-[var(--text-tertiary)] italic">
                  Not linked to library. Executed directly from Playground console.
                </span>
              )}
            </CardContent>
          </Card>

          {/* Hyperparameters Card */}
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <Settings className="h-4 w-4 text-[var(--accent-secondary)]" />
                Model Parameters
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2 text-xs">
                <span className="text-[var(--text-secondary)]">Temperature</span>
                <span className="font-semibold text-[var(--text-primary)] font-mono">
                  {trace.temperature !== null ? trace.temperature : parameters.temperature ?? '0.7'}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2 text-xs">
                <span className="text-[var(--text-secondary)]">Max Tokens</span>
                <span className="font-semibold text-[var(--text-primary)] font-mono">
                  {trace.maxTokens !== null ? trace.maxTokens : parameters.maxTokens ?? '1024'}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2 text-xs">
                <span className="text-[var(--text-secondary)]">Top P</span>
                <span className="font-semibold text-[var(--text-primary)] font-mono">
                  {parameters.topP ?? '1.0'}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2 text-xs">
                <span className="text-[var(--text-secondary)]">Frequency Penalty</span>
                <span className="font-semibold text-[var(--text-primary)] font-mono">
                  {parameters.frequencyPenalty ?? '0.0'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--text-secondary)]">Presence Penalty</span>
                <span className="font-semibold text-[var(--text-primary)] font-mono">
                  {parameters.presencePenalty ?? '0.0'}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Raw JSON Inspect */}
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-[var(--text-primary)]">
                Raw Request Payload
              </CardTitle>
              <CardDescription className="text-3xs">
                Full request schema passed to the Vercel AI SDK layer.
              </CardDescription>
            </CardHeader>
            <CardContent className="relative">
              <div className="absolute top-2.5 right-4 z-10">
                <CopyButton value={JSON.stringify(trace.requestPayload, null, 2)} className="h-6 w-6" />
              </div>
              <pre className="font-mono text-[10px] leading-relaxed text-[var(--text-secondary)] bg-[var(--bg-overlay)] border border-[var(--border-subtle)] rounded-xl p-3.5 overflow-x-auto max-h-[300px] select-text">
                {JSON.stringify(trace.requestPayload, null, 2)}
              </pre>
            </CardContent>
          </Card>

          {/* Metadata Card */}
          {Object.keys(metadata).length > 0 && (
            <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-[var(--text-primary)]">
                  Execution Metadata
                </CardTitle>
              </CardHeader>
              <CardContent className="relative">
                <div className="absolute top-2.5 right-4 z-10">
                  <CopyButton value={JSON.stringify(metadata, null, 2)} className="h-6 w-6" />
                </div>
                <pre className="font-mono text-[10px] leading-relaxed text-[var(--text-secondary)] bg-[var(--bg-overlay)] border border-[var(--border-subtle)] rounded-xl p-3.5 overflow-x-auto max-h-[200px] select-text">
                  {JSON.stringify(metadata, null, 2)}
                </pre>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Side: Prompts & Output responses */}
        <div className="space-y-6 lg:col-span-8">
          {/* Prompts Input Section */}
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold text-[var(--text-primary)]">
                  Prompt Inputs
                </CardTitle>
                <CardDescription className="text-3xs">
                  Active system prompt instructions and compiled user template.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* System Prompt Box */}
              {systemPrompt && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
                      System Prompt
                    </span>
                    <CopyButton value={systemPrompt} className="h-6 w-6" />
                  </div>
                  <div className="bg-[var(--bg-overlay)] border border-[var(--border-subtle)] rounded-xl p-3 text-xs text-[var(--text-primary)] font-mono leading-relaxed max-h-40 overflow-y-auto select-text whitespace-pre-wrap">
                    {systemPrompt}
                  </div>
                </div>
              )}

              {/* User Prompt Box */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
                    Prompt Message
                  </span>
                  <CopyButton value={userPrompt} className="h-6 w-6" />
                </div>
                <div className="bg-[var(--bg-overlay)] border border-[var(--border-subtle)] rounded-xl p-3 text-xs text-[var(--text-primary)] font-mono leading-relaxed max-h-64 overflow-y-auto select-text whitespace-pre-wrap">
                  {userPrompt}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Prompt Output Response / Errors */}
          <Card className={cn(
            "bg-[var(--bg-surface)] border-[var(--border-default)]",
            trace.status === 'ERROR' && "border-[var(--destructive)] bg-[var(--destructive-subtle)]/5"
          )}>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <div>
                <CardTitle className={cn(
                  "text-sm font-semibold",
                  trace.status === 'ERROR' ? "text-[var(--destructive)]" : "text-[var(--text-primary)]"
                )}>
                  {trace.status === 'ERROR' ? 'Error Exception Output' : 'LLM Output Response'}
                </CardTitle>
                <CardDescription className="text-3xs">
                  {trace.status === 'ERROR' ? 'Details of execution breakdown.' : 'Token response output stream.'}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="relative">
              {trace.status === 'COMPLETED' && trace.responseText && (
                <>
                  <div className="absolute top-2.5 right-4 z-10">
                    <CopyButton value={trace.responseText} className="h-6 w-6" />
                  </div>
                  <div className="bg-[var(--bg-overlay)] border border-[var(--border-subtle)] rounded-xl p-4 text-sm text-[var(--text-primary)] font-mono leading-relaxed min-h-[160px] max-h-[600px] overflow-y-auto select-text whitespace-pre-wrap">
                    {trace.responseText}
                  </div>
                </>
              )}

              {trace.status === 'RUNNING' && (
                <div className="flex flex-col items-center justify-center py-12 text-center select-none">
                  <div className="h-8 w-8 rounded-full border-2 border-[var(--accent-primary)] border-t-transparent animate-spin mb-3" />
                  <p className="text-xs text-[var(--text-secondary)] font-medium">
                    This LLM execution is currently running and streaming chunks...
                  </p>
                </div>
              )}

              {trace.status === 'CANCELLED' && (
                <div className="flex flex-col items-center justify-center py-12 text-center border border-dashed border-[var(--border-default)] rounded-xl bg-[var(--bg-overlay)] select-none">
                  <AlertCircle className="h-8 w-8 text-[var(--warning)] mb-2" />
                  <h4 className="text-xs font-semibold text-[var(--text-secondary)]">Trace Cancelled</h4>
                  <p className="text-2xs text-[var(--text-tertiary)] mt-1 max-w-sm">
                    Execution was aborted mid-stream by client playground action.
                  </p>
                </div>
              )}

              {trace.status === 'ERROR' && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl border border-[var(--destructive)] bg-[var(--destructive-subtle)]/15 text-[var(--destructive)] text-xs font-mono select-text">
                    <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="font-bold uppercase tracking-wider text-2xs">Exception Message:</div>
                      <div className="whitespace-pre-wrap leading-relaxed">
                        {trace.errorMessage || 'Unknown system exception occurred during request pipeline.'}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
