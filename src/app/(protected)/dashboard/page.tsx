'use client';

import { Activity, Cpu, DollarSign, Sparkles } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { cn } from '@/lib/utils';

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      {/* Title block */}
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          Dashboard
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Real-time summary of prompt performance, system metrics, and token spend.
        </p>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Card 1 */}
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
              Total Runs
            </CardTitle>
            <Activity className="h-4 w-4 text-[var(--accent-secondary)]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[var(--text-primary)]">14,245</div>
            <p className="text-2xs text-[var(--text-tertiary)] mt-1">
              <span className="text-[var(--accent-tertiary)] font-bold">+12%</span> from last week
            </p>
          </CardContent>
        </Card>

        {/* Card 2 */}
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
              Avg Latency
            </CardTitle>
            <Cpu className="h-4 w-4 text-[var(--accent-primary)]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[var(--text-primary)]">148ms</div>
            <p className="text-2xs text-[var(--text-tertiary)] mt-1">
              <span className="text-[var(--accent-tertiary)] font-bold">-4%</span> improvement
            </p>
          </CardContent>
        </Card>

        {/* Card 3 */}
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
              Cost Month-to-Date
            </CardTitle>
            <DollarSign className="h-4 w-4 text-[var(--accent-tertiary)]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[var(--text-primary)]">$45.82</div>
            <p className="text-2xs text-[var(--text-tertiary)] mt-1">
              Budget: $100 max · <span className="text-[var(--accent-primary)] font-bold">45.8% spent</span>
            </p>
          </CardContent>
        </Card>

        {/* Card 4 */}
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
              Optimization Score
            </CardTitle>
            <Sparkles className="h-4 w-4 text-purple-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[var(--text-primary)]">94.2%</div>
            <p className="text-2xs text-[var(--text-tertiary)] mt-1">
              <span className="text-[var(--accent-secondary)] font-bold">+1.8%</span> positive drift
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Grid section */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        {/* Activity feed */}
        <Card className="col-span-4 bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader>
            <CardTitle className="text-sm font-semibold">Evaluations Feed</CardTitle>
            <CardDescription className="text-2xs text-[var(--text-tertiary)]">
              Latest test execution results across workspace models.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { id: '1', prompt: 'Summarization Model', model: 'gpt-4o', status: 'success' as const, time: '2 mins ago' },
              { id: '2', prompt: 'JSON Entity Extractor', model: 'claude-sonnet', status: 'success' as const, time: '10 mins ago' },
              { id: '3', prompt: 'SQL Query Assistant', model: 'gemini-pro', status: 'error' as const, time: '1 hr ago' },
              { id: '4', prompt: 'Chatbot Intent Classifier', model: 'gpt-4o', status: 'running' as const, time: 'Running' },
            ].map((feed) => (
              <div key={feed.id} className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3 last:border-0 last:pb-0">
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-medium text-[var(--text-primary)] truncate">
                    {feed.prompt}
                  </span>
                  <span className="text-2xs text-[var(--text-tertiary)]">
                    Model: {feed.model} · {feed.time}
                  </span>
                </div>
                <StatusBadge status={feed.status} />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Workspace info */}
        <Card className="col-span-3 bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader>
            <CardTitle className="text-sm font-semibold">Model Spend Share</CardTitle>
            <CardDescription className="text-2xs text-[var(--text-tertiary)]">
              Proportion of cost attributed to active model providers.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {[
              { name: 'OpenAI (GPT-4o/4o-mini)', percentage: 65, color: 'bg-[var(--accent-primary)]' },
              { name: 'Anthropic (Claude 3.5 Sonnet)', percentage: 25, color: 'bg-[var(--accent-secondary)]' },
              { name: 'Google (Gemini 1.5 Pro)', percentage: 10, color: 'bg-[var(--accent-tertiary)]' },
            ].map((provider) => (
              <div key={provider.name} className="space-y-1">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-[var(--text-secondary)]">{provider.name}</span>
                  <span className="text-[var(--text-primary)]">{provider.percentage}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-[var(--bg-overlay)] overflow-hidden">
                  <div
                    style={{ width: `${provider.percentage}%` }}
                    className={cn('h-full rounded-full', provider.color)}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
