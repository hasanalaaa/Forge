'use client';

import { useState, useEffect } from 'react';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { Loader2, Coins, AlertTriangle } from 'lucide-react';

export function BudgetMeter() {
  const { activeWorkspace } = useWorkspaceStore();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<{ spent: number; budget: number } | null>(null);

  useEffect(() => {
    if (!activeWorkspace) return;

    const fetchBudgetStats = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/settings/budget?workspaceId=${activeWorkspace.id}`);
        if (response.ok) {
          const data = await response.json();
          setStats(data);
        }
      } catch (err) {
        console.error('Failed to load budget spent stats:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchBudgetStats();
  }, [activeWorkspace]);

  if (loading) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-[var(--text-tertiary)] py-4 select-none">
        <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-primary)]" />
        Calculating budgetSpent ratio...
      </div>
    );
  }

  if (!stats) return null;

  const { spent, budget } = stats;

  if (budget <= 0) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--border-default)] p-4 bg-[var(--bg-overlay)] text-center text-xs text-[var(--text-tertiary)] select-none">
        <Coins className="h-5 w-5 mx-auto text-[var(--text-tertiary)] opacity-60 mb-2" />
        No monthly budget configured for this workspace. Set a budget limit below to monitor spending controls.
      </div>
    );
  }

  const percent = Math.round((spent / budget) * 100);

  // Set colors based on thresholds
  let progressColor = 'bg-[var(--accent-tertiary)]'; // Green (< 60%)
  let textColor = 'text-[var(--accent-tertiary)]';
  let badgeText = 'Healthy';

  if (percent >= 60 && percent < 80) {
    progressColor = 'bg-amber-500'; // Amber (60% - 80%)
    textColor = 'text-amber-500';
    badgeText = 'Warning';
  } else if (percent >= 80) {
    progressColor = 'bg-[var(--destructive)]'; // Red (>= 80%)
    textColor = 'text-[var(--destructive)]';
    badgeText = 'Critical';
  }

  return (
    <div className="space-y-3 bg-[var(--bg-overlay)] border border-[var(--border-subtle)] p-4 rounded-xl select-none">
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5 font-bold text-[var(--text-secondary)] uppercase tracking-wide">
          <Coins className="h-4 w-4" />
          Monthly Spent Meter
        </div>
        <span className={`text-2xs font-extrabold uppercase px-2 py-0.5 rounded border border-current bg-transparent ${textColor}`}>
          {badgeText}
        </span>
      </div>

      <div className="space-y-1">
        {/* Progress bar container */}
        <div className="w-full bg-[var(--bg-base)] h-3 rounded-full overflow-hidden border border-[var(--border-subtle)] relative">
          <div
            className={`h-full transition-all duration-500 ${progressColor}`}
            style={{ width: `${percent}%` }}
          />
        </div>

        <div className="flex justify-between items-center text-3xs text-[var(--text-tertiary)] font-bold">
          <span>$0.00 spent</span>
          <span>$ {budget.toFixed(2)} budget limit</span>
        </div>
      </div>

      <div className="flex justify-between items-center pt-1.5 border-t border-[var(--border-subtle)] text-2xs text-[var(--text-secondary)]">
        <span>
          Spent <strong className="text-[var(--text-primary)] font-mono">${spent.toFixed(4)}</strong> of <strong>${budget.toFixed(2)}</strong>
        </span>
        <span className="font-mono font-black text-[var(--text-primary)]">
          {percent}%
        </span>
      </div>

      {percent >= 80 && (
        <div className="flex items-start gap-2 bg-red-950/20 border border-red-500/20 rounded-lg p-2.5 text-3xs text-[var(--destructive)] mt-2">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <div>
            <strong>Spent threshold alert triggered!</strong> The workspace has consumed more than 80% of its budget. Optimize prompts or increase limits to prevent trace generation blocks.
          </div>
        </div>
      )}
    </div>
  );
}
