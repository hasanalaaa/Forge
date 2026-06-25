'use client';

import * as React from 'react';
import { Activity, CheckCircle, XCircle, Clock } from 'lucide-react';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { formatLatency } from '@/lib/utils';

interface RunProgressBarProps {
  runId: string;
  onComplete: () => void;
}

export function RunProgressBar({ runId, onComplete }: RunProgressBarProps) {
  const [status, setStatus] = React.useState<'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED'>('PENDING');
  const [progress, setProgress] = React.useState(0);
  const [totalCases, setTotalCases] = React.useState(0);
  const [passedCases, setPassedCases] = React.useState(0);
  const [failedCases, setFailedCases] = React.useState(0);
  const [elapsedTime, setElapsedTime] = React.useState(0);

  React.useEffect(() => {
    const timer = setInterval(() => {
      setElapsedTime((prev) => prev + 1000);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  React.useEffect(() => {
    let active = true;

    const pollStatus = async () => {
      try {
        const res = await fetch(`/api/evaluations/runs/${runId}`);
        if (!res.ok) throw new Error('Failed to fetch status');
        const data = await res.json();

        if (!active) return;

        setStatus(data.status);
        setProgress(data.progress || 0);
        setTotalCases(data.totalCases || 0);
        setPassedCases(data.passedCases || 0);
        setFailedCases(data.failedCases || 0);

        if (data.status === 'COMPLETED' || data.status === 'FAILED' || data.status === 'CANCELLED') {
          clearInterval(pollInterval);
          onComplete();
        }
      } catch (err) {
        console.error('[eval:poll] Polling error:', err);
      }
    };

    // Immediate first check
    pollStatus();

    const pollInterval = setInterval(pollStatus, 2000);

    return () => {
      active = false;
      clearInterval(pollInterval);
    };
  }, [runId, onComplete]);

  const processedCount = passedCases + failedCases;
  const passRate = processedCount > 0 ? Math.round((passedCases / processedCount) * 100) : 0;

  const mapStatusToBadge = (state: typeof status) => {
    switch (state) {
      case 'PENDING':
        return <StatusBadge status="pending" label="Queueing" />;
      case 'RUNNING':
        return <StatusBadge status="running" label="Evaluating" />;
      case 'COMPLETED':
        return <StatusBadge status="success" label="Completed" />;
      case 'FAILED':
        return <StatusBadge status="error" label="Failed" />;
      case 'CANCELLED':
        return <StatusBadge status="warning" label="Cancelled" />;
    }
  };

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4 shadow-sm select-none">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Activity className="h-5 w-5 text-[var(--accent-primary)] animate-pulse" />
          <div>
            <h4 className="text-sm font-semibold text-[var(--text-primary)]">Evaluation Run In Progress</h4>
            <p className="text-xs text-[var(--text-tertiary)] mt-0.5">Run ID: {runId}</p>
          </div>
        </div>
        <div>
          {mapStatusToBadge(status)}
        </div>
      </div>

      {/* Progress Bar Container */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
          <span>Processed: {processedCount} / {totalCases} Cases</span>
          <span className="font-mono">{progress}%</span>
        </div>
        <div className="w-full bg-[var(--bg-overlay)] h-2 rounded-full overflow-hidden border border-[var(--border-subtle)]">
          <div 
            className="bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-secondary)] h-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Live counts grid */}
      <div className="grid grid-cols-3 gap-4 border-t border-[var(--border-subtle)] pt-4">
        <div className="text-center">
          <div className="flex items-center justify-center gap-1.5 text-xs text-[var(--text-tertiary)] font-medium">
            <CheckCircle className="h-4 w-4 text-[var(--accent-tertiary)]" />
            Passed
          </div>
          <div className="text-lg font-bold text-[var(--text-primary)] mt-1">{passedCases}</div>
        </div>

        <div className="text-center">
          <div className="flex items-center justify-center gap-1.5 text-xs text-[var(--text-tertiary)] font-medium">
            <XCircle className="h-4 w-4 text-[var(--destructive)]" />
            Failed
          </div>
          <div className="text-lg font-bold text-[var(--text-primary)] mt-1">{failedCases}</div>
        </div>

        <div className="text-center">
          <div className="flex items-center justify-center gap-1.5 text-xs text-[var(--text-tertiary)] font-medium">
            <Clock className="h-4 w-4 text-[var(--accent-secondary)]" />
            Elapsed
          </div>
          <div className="text-lg font-bold text-[var(--text-primary)] mt-1 font-mono">{formatLatency(elapsedTime)}</div>
        </div>
      </div>

      {processedCount > 0 && (
        <div className="flex items-center justify-between text-3xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] border-t border-[var(--border-subtle)] pt-3 select-none">
          <span>Current accuracy rate</span>
          <span className={passedCases === processedCount ? 'text-[var(--accent-tertiary)]' : 'text-[var(--accent-secondary)]'}>
            {passRate}% Passing
          </span>
        </div>
      )}
    </div>
  );
}
