'use client';

import { usePlaygroundStore } from '@/stores/playgroundStore';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Settings } from 'lucide-react';

export function ParameterSidebar() {
  const { params, setParams } = usePlaygroundStore();

  return (
    <div className="flex h-full flex-col border-l border-[var(--border-default)] bg-[var(--bg-surface)] w-80 p-5 overflow-y-auto space-y-6 scrollbar-thin select-none">
      {/* Header */}
      <div className="flex items-center gap-2 pb-4 border-b border-[var(--border-subtle)]">
        <Settings className="h-4 w-4 text-[var(--accent-primary)] animate-spin-slow" />
        <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
          Parameters
        </h3>
      </div>

      {/* System Prompt */}
      <div className="space-y-2">
        <Label htmlFor="systemPrompt" className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wide">
          System Instructions
        </Label>
        <Textarea
          id="systemPrompt"
          placeholder="You are a helpful and concise assistant..."
          value={params.systemPrompt}
          onChange={(e) => setParams({ systemPrompt: e.target.value })}
          className="h-28 text-xs leading-relaxed resize-none focus-ring bg-[var(--bg-overlay)] border-[var(--border-default)] placeholder:text-[var(--text-tertiary)]"
        />
      </div>

      {/* Parameters Sliders */}
      <div className="space-y-5 pt-2">
        {/* Temperature */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <Label htmlFor="temperature" className="font-bold text-[var(--text-secondary)] uppercase tracking-wide">
              Temperature
            </Label>
            <span className="font-mono font-bold text-[var(--accent-electric)] bg-[var(--accent-subtle)] px-1.5 py-0.5 rounded text-2xs">
              {params.temperature.toFixed(2)}
            </span>
          </div>
          <input
            id="temperature"
            type="range"
            min="0"
            max="2"
            step="0.05"
            value={params.temperature}
            onChange={(e) => setParams({ temperature: parseFloat(e.target.value) })}
            className="w-full h-1 bg-[var(--bg-overlay)] rounded-lg appearance-none cursor-pointer accent-[var(--accent-primary)] focus:outline-none"
          />
          <div className="flex justify-between text-3xs text-[var(--text-tertiary)] font-semibold">
            <span>Precise</span>
            <span>Creative</span>
          </div>
        </div>

        {/* Max Tokens */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <Label htmlFor="maxTokens" className="font-bold text-[var(--text-secondary)] uppercase tracking-wide">
              Max Length
            </Label>
            <Input
              id="maxTokens"
              type="number"
              min="1"
              max="8192"
              value={params.maxTokens}
              onChange={(e) => setParams({ maxTokens: parseInt(e.target.value) || 1 })}
              className="h-6 w-20 text-right font-mono text-2xs font-bold bg-[var(--bg-overlay)] border-[var(--border-default)] focus-ring rounded py-0.5 px-1.5"
            />
          </div>
          <input
            type="range"
            min="1"
            max="8192"
            step="64"
            value={params.maxTokens}
            onChange={(e) => setParams({ maxTokens: parseInt(e.target.value) })}
            className="w-full h-1 bg-[var(--bg-overlay)] rounded-lg appearance-none cursor-pointer accent-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        {/* Top P */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <Label htmlFor="topP" className="font-bold text-[var(--text-secondary)] uppercase tracking-wide">
              Top P (Nucleus)
            </Label>
            <span className="font-mono font-bold text-[var(--accent-electric)] bg-[var(--accent-subtle)] px-1.5 py-0.5 rounded text-2xs">
              {params.topP.toFixed(2)}
            </span>
          </div>
          <input
            id="topP"
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={params.topP}
            onChange={(e) => setParams({ topP: parseFloat(e.target.value) })}
            className="w-full h-1 bg-[var(--bg-overlay)] rounded-lg appearance-none cursor-pointer accent-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        {/* Frequency Penalty */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <Label htmlFor="frequencyPenalty" className="font-bold text-[var(--text-secondary)] uppercase tracking-wide">
              Frequency Penalty
            </Label>
            <span className="font-mono font-bold text-[var(--accent-electric)] bg-[var(--accent-subtle)] px-1.5 py-0.5 rounded text-2xs">
              {params.frequencyPenalty.toFixed(1)}
            </span>
          </div>
          <input
            id="frequencyPenalty"
            type="range"
            min="-2"
            max="2"
            step="0.1"
            value={params.frequencyPenalty}
            onChange={(e) => setParams({ frequencyPenalty: parseFloat(e.target.value) })}
            className="w-full h-1 bg-[var(--bg-overlay)] rounded-lg appearance-none cursor-pointer accent-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        {/* Presence Penalty */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <Label htmlFor="presencePenalty" className="font-bold text-[var(--text-secondary)] uppercase tracking-wide">
              Presence Penalty
            </Label>
            <span className="font-mono font-bold text-[var(--accent-electric)] bg-[var(--accent-subtle)] px-1.5 py-0.5 rounded text-2xs">
              {params.presencePenalty.toFixed(1)}
            </span>
          </div>
          <input
            id="presencePenalty"
            type="range"
            min="-2"
            max="2"
            step="0.1"
            value={params.presencePenalty}
            onChange={(e) => setParams({ presencePenalty: parseFloat(e.target.value) })}
            className="w-full h-1 bg-[var(--bg-overlay)] rounded-lg appearance-none cursor-pointer accent-[var(--accent-primary)] focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
