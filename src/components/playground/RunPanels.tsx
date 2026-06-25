'use client';

import { usePlaygroundStore } from '@/stores/playgroundStore';
import { cn, formatLatency } from '@/lib/utils';
import { calculateCost } from '@/lib/llm/types';
import { AlertCircle, Cpu, Clock, Coins, Sparkles } from 'lucide-react';
import { useEffect, useRef } from 'react';

export function RunPanels() {
  const { models, streams } = usePlaygroundStore();
  const enabledModels = models.filter((m) => m.enabled);

  if (enabledModels.length === 0) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center p-8 bg-[var(--bg-base)] text-center select-none border-t border-[var(--border-default)]">
        <Sparkles className="h-8 w-8 text-[var(--text-tertiary)] animate-pulse mb-3" />
        <span className="text-sm font-semibold text-[var(--text-secondary)]">No Models Selected</span>
        <span className="text-xs text-[var(--text-tertiary)] mt-1">
          Select at least one model from the top selector to start comparing outputs.
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'grid h-full w-full gap-4 p-4 bg-[var(--bg-base)] overflow-y-auto border-t border-[var(--border-default)]',
        enabledModels.length === 1 ? 'grid-cols-1' : '',
        enabledModels.length === 2 ? 'grid-cols-1 lg:grid-cols-2' : '',
        enabledModels.length >= 3 ? 'grid-cols-1 lg:grid-cols-3' : ''
      )}
    >
      {enabledModels.map((model) => {
        const stream = streams[model.id] || {
          modelId: model.id,
          isStreaming: false,
          output: '',
          error: null,
          latencyMs: null,
          promptTokens: null,
          completionTokens: null,
        };

        return (
          <ModelStreamPanel key={model.id} model={model} stream={stream} />
        );
      })}
    </div>
  );
}

// Inner Component for single panel
interface ModelStreamPanelProps {
  model: { id: string; provider: string; model: string };
  stream: {
    isStreaming: boolean;
    output: string;
    error: string | null;
    latencyMs: number | null;
    promptTokens: number | null;
    completionTokens: number | null;
  };
}

function ModelStreamPanel({ model, stream }: ModelStreamPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom as output streams in
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [stream.output]);

  // Calculate cost on the fly for UI if token values exist
  const cost =
    stream.promptTokens !== null && stream.completionTokens !== null
      ? calculateCost(model.model, stream.promptTokens, stream.completionTokens)
      : null;

  return (
    <div className="flex flex-col h-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] overflow-hidden shadow-card">
      {/* Header bar */}
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 select-none">
        <div className="flex flex-col min-w-0">
          <span className="text-xs font-bold text-[var(--text-primary)] truncate">
            {model.id}
          </span>
          <span className="text-[10px] uppercase font-bold text-[var(--text-tertiary)] tracking-wider">
            {model.provider}
          </span>
        </div>

        {/* Streaming Status / Indicators */}
        <div className="flex items-center gap-1.5">
          {stream.isStreaming && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--info-subtle)] px-2 py-0.5 text-3xs font-semibold text-[var(--accent-secondary)]">
              <span className="h-1 w-1 rounded-full bg-[var(--accent-secondary)] animate-pulse" />
              Streaming
            </span>
          )}
        </div>
      </div>

      {/* Output Console Box */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap select-text selection:bg-[var(--accent-subtle)]"
      >
        {stream.error ? (
          <div className="flex gap-2 text-[var(--destructive)] bg-[var(--destructive-subtle)] border border-[var(--destructive)]/10 rounded-lg p-3">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-2xs uppercase tracking-wide">Execution Error</p>
              <p className="text-xs leading-normal">{stream.error}</p>
            </div>
          </div>
        ) : stream.output ? (
          <span className={cn(stream.isStreaming ? 'streaming-cursor text-[var(--text-primary)]' : 'text-[var(--text-primary)]')}>
            {stream.output}
          </span>
        ) : (
          <span className="text-[var(--text-tertiary)] italic select-none">
            {stream.isStreaming ? 'Connecting stream...' : 'Waiting for prompt execution...'}
          </span>
        )}
      </div>

      {/* Metrics Footer Bar */}
      <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 select-none text-[10px] font-bold text-[var(--text-secondary)]">
        {/* Latency */}
        <div className="flex items-center gap-1">
          <Clock className="h-3.5 w-3.5 text-[var(--text-tertiary)]" />
          <span>
            {stream.latencyMs !== null ? formatLatency(stream.latencyMs) : '--'}
          </span>
        </div>

        {/* Tokens usage */}
        <div className="flex items-center gap-1">
          <Cpu className="h-3.5 w-3.5 text-[var(--text-tertiary)]" />
          <span>
            {stream.promptTokens !== null && stream.completionTokens !== null
              ? `${stream.promptTokens} in / ${stream.completionTokens} out`
              : '--'}
          </span>
        </div>

        {/* Cost */}
        <div className="flex items-center gap-1">
          <Coins className="h-3.5 w-3.5 text-[var(--text-tertiary)]" />
          <span>
            {cost !== null ? `$${cost.toFixed(6)}` : '--'}
          </span>
        </div>
      </div>
    </div>
  );
}
