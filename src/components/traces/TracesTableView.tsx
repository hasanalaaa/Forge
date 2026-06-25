'use client';

import * as React from 'react';
import Link from 'next/link';
import { 
  Search, 
  Activity, 
  Clock, 
  Coins, 
  Cpu, 
  Filter, 
  ChevronDown, 
  ChevronUp, 
  ExternalLink,
  XCircle,
  FileText
} from 'lucide-react';
import { Trace, TraceStatus, LLMProviderEnum } from '@prisma/client';
import { formatDateTime, formatLatency, formatTokenCount } from '@/lib/utils';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';

type TraceWithPrompt = Trace & {
  prompt?: { name: string } | null;
};

interface TracesTableViewProps {
  initialTraces: TraceWithPrompt[];
}

type SortField = 'createdAt' | 'latencyMs' | 'estimatedCost' | 'totalTokens';
type SortOrder = 'asc' | 'desc';

function formatPrecisionCost(cost: number | null): string {
  if (cost === null || cost === undefined || cost === 0) return '$0.000000';
  if (cost < 0.01) {
    return `$${cost.toFixed(6)}`;
  }
  return `$${cost.toFixed(4)}`;
}

export function TracesTableView({ initialTraces }: TracesTableViewProps) {
  const [traces] = React.useState<TraceWithPrompt[]>(initialTraces);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [statusFilters, setStatusFilters] = React.useState<Record<TraceStatus, boolean>>({
    RUNNING: true,
    COMPLETED: true,
    ERROR: true,
    CANCELLED: true,
  });
  const [providerFilters, setProviderFilters] = React.useState<Record<LLMProviderEnum, boolean>>({
    OPENAI: true,
    ANTHROPIC: true,
    GOOGLE: true,
    MISTRAL: true,
    GROQ: true,
    COHERE: true,
    TOGETHER: true,
    OLLAMA: true,
  });

  const [sortField, setSortField] = React.useState<SortField>('createdAt');
  const [sortOrder, setSortOrder] = React.useState<SortOrder>('desc');

  // Trigger server refetch simulation or clear filters
  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilters({
      RUNNING: true,
      COMPLETED: true,
      ERROR: true,
      CANCELLED: true,
    });
    setProviderFilters({
      OPENAI: true,
      ANTHROPIC: true,
      GOOGLE: true,
      MISTRAL: true,
      GROQ: true,
      COHERE: true,
      TOGETHER: true,
      OLLAMA: true,
    });
    setSortField('createdAt');
    setSortOrder('desc');
  };

  // Toggle single sorting
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  // Filter traces locally
  const filteredTraces = React.useMemo(() => {
    return traces
      .filter((trace) => {
        // Search term matches Trace ID, model, prompt name, error message, or response text
        const matchesSearch =
          trace.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
          trace.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
          trace.provider.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (trace.prompt?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
          (trace.errorMessage || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
          (trace.responseText || '').toLowerCase().includes(searchTerm.toLowerCase());

        // Status checkbox filter
        const matchesStatus = statusFilters[trace.status];

        // Provider checkbox filter
        const matchesProvider = providerFilters[trace.provider];

        return matchesSearch && matchesStatus && matchesProvider;
      })
      .sort((a, b) => {
        let valA = 0;
        let valB = 0;

        if (sortField === 'createdAt') {
          valA = new Date(a.createdAt).getTime();
          valB = new Date(b.createdAt).getTime();
        } else {
          valA = (a[sortField] as number | null) ?? 0;
          valB = (b[sortField] as number | null) ?? 0;
        }

        if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
        if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
        return 0;
      });
  }, [traces, searchTerm, statusFilters, providerFilters, sortField, sortOrder]);

  // Aggregate high level metrics for filters
  const totalTracesCount = traces.length;
  const filteredCount = filteredTraces.length;

  const totalCost = React.useMemo(() => {
    return filteredTraces.reduce((sum, t) => sum + (t.estimatedCost || 0), 0);
  }, [filteredTraces]);

  const avgLatency = React.useMemo(() => {
    const completedTraces = filteredTraces.filter((t) => t.latencyMs !== null);
    if (completedTraces.length === 0) return 0;
    const sum = completedTraces.reduce((acc, t) => acc + (t.latencyMs || 0), 0);
    return Math.round(sum / completedTraces.length);
  }, [filteredTraces]);

  const totalTokensCount = React.useMemo(() => {
    return filteredTraces.reduce((sum, t) => sum + (t.totalTokens || 0), 0);
  }, [filteredTraces]);

  const mapTraceStatusToBadge = (status: TraceStatus) => {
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

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) return null;
    return sortOrder === 'asc' ? (
      <ChevronUp className="ml-1 h-3.5 w-3.5" />
    ) : (
      <ChevronDown className="ml-1 h-3.5 w-3.5" />
    );
  };

  return (
    <div className="space-y-6">
      {/* Metrics Summary Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 select-none">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-wider">
            <Activity className="h-4 w-4 text-[var(--accent-primary)]" />
            Total Traces
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[var(--text-primary)]">
              {filteredCount}
            </span>
            {filteredCount !== totalTracesCount && (
              <span className="text-xs text-[var(--text-tertiary)]">
                of {totalTracesCount}
              </span>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-wider">
            <Clock className="h-4 w-4 text-[var(--accent-secondary)]" />
            Avg Latency
          </div>
          <div className="mt-2">
            <span className="text-2xl font-bold text-[var(--text-primary)]">
              {formatLatency(avgLatency)}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-wider">
            <Coins className="h-4 w-4 text-[var(--accent-tertiary)]" />
            Aggregated Cost
          </div>
          <div className="mt-2">
            <span className="text-2xl font-bold text-[var(--text-primary)]">
              {formatPrecisionCost(totalCost)}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-wider">
            <Cpu className="h-4 w-4 text-[var(--accent-electric)]" />
            Total Tokens
          </div>
          <div className="mt-2">
            <span className="text-2xl font-bold text-[var(--text-primary)]">
              {formatTokenCount(totalTokensCount)}
            </span>
          </div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-[var(--text-tertiary)]" />
          <Input
            placeholder="Search by ID, model, prompt template name, response..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 bg-[var(--bg-surface)] border-[var(--border-default)] hover:border-[var(--border-strong)] transition-all duration-150"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" size="sm" className="bg-[var(--bg-surface)] flex items-center gap-1.5 border-[var(--border-default)]" />}>
              <Filter className="h-3.5 w-3.5" />
              Status
              <ChevronDown className="h-3 w-3 opacity-60" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 bg-[var(--bg-surface)] border-[var(--border-default)]">
              <DropdownMenuLabel className="text-xs text-[var(--text-secondary)]">Filter Status</DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-[var(--border-subtle)]" />
              {(Object.keys(statusFilters) as TraceStatus[]).map((status) => (
                <DropdownMenuCheckboxItem
                  key={status}
                  checked={statusFilters[status]}
                  onCheckedChange={(checked) =>
                    setStatusFilters((prev) => ({ ...prev, [status]: !!checked }))
                  }
                  className="text-xs hover:bg-[var(--bg-overlay)]"
                >
                  {status.charAt(0) + status.slice(1).toLowerCase()}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Provider Filter Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" size="sm" className="bg-[var(--bg-surface)] flex items-center gap-1.5 border-[var(--border-default)]" />}>
              <Cpu className="h-3.5 w-3.5" />
              Provider
              <ChevronDown className="h-3 w-3 opacity-60" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 bg-[var(--bg-surface)] border-[var(--border-default)]">
              <DropdownMenuLabel className="text-xs text-[var(--text-secondary)]">Filter Provider</DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-[var(--border-subtle)]" />
              {(Object.keys(providerFilters) as LLMProviderEnum[]).map((provider) => (
                <DropdownMenuCheckboxItem
                  key={provider}
                  checked={providerFilters[provider]}
                  onCheckedChange={(checked) =>
                    setProviderFilters((prev) => ({ ...prev, [provider]: !!checked }))
                  }
                  className="text-xs hover:bg-[var(--bg-overlay)]"
                >
                  {provider}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Reset Filters */}
          {(searchTerm || 
            Object.values(statusFilters).includes(false) || 
            Object.values(providerFilters).includes(false)) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-overlay)] h-8 px-2 flex items-center gap-1"
            >
              <XCircle className="h-3.5 w-3.5" />
              Reset Filters
            </Button>
          )}
        </div>
      </div>

      {/* Traces Log Table */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden shadow-sm">
        {filteredTraces.length === 0 ? (
          <div className="py-16 text-center select-none">
            <Activity className="h-10 w-10 text-[var(--text-tertiary)] mx-auto mb-3 animate-pulse" />
            <h3 className="text-sm font-semibold text-[var(--text-secondary)]">No Traces Found</h3>
            <p className="text-xs text-[var(--text-tertiary)] mt-1 max-w-sm mx-auto">
              No traces match the search query or active filter criteria. Try adjusting filters or search string.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-[var(--bg-overlay)] border-[var(--border-subtle)] border-b">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[100px] text-xs font-bold text-[var(--text-secondary)] uppercase pl-4">
                  Trace ID
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:text-[var(--text-primary)] transition-colors text-xs font-bold text-[var(--text-secondary)] uppercase"
                  onClick={() => handleSort('createdAt')}
                >
                  <div className="flex items-center">
                    Timestamp
                    {getSortIcon('createdAt')}
                  </div>
                </TableHead>
                <TableHead className="text-xs font-bold text-[var(--text-secondary)] uppercase">
                  Prompt template
                </TableHead>
                <TableHead className="text-xs font-bold text-[var(--text-secondary)] uppercase">
                  Model & Provider
                </TableHead>
                <TableHead className="text-xs font-bold text-[var(--text-secondary)] uppercase">
                  Status
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:text-[var(--text-primary)] transition-colors text-xs font-bold text-[var(--text-secondary)] uppercase"
                  onClick={() => handleSort('latencyMs')}
                >
                  <div className="flex items-center">
                    Latency
                    {getSortIcon('latencyMs')}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:text-[var(--text-primary)] transition-colors text-xs font-bold text-[var(--text-secondary)] uppercase"
                  onClick={() => handleSort('totalTokens')}
                >
                  <div className="flex items-center">
                    Tokens
                    {getSortIcon('totalTokens')}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:text-[var(--text-primary)] transition-colors text-xs font-bold text-[var(--text-secondary)] uppercase text-right pr-4"
                  onClick={() => handleSort('estimatedCost')}
                >
                  <div className="flex items-center justify-end">
                    Cost
                    {getSortIcon('estimatedCost')}
                  </div>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTraces.map((trace) => (
                <TableRow 
                  key={trace.id}
                  className="group hover:bg-[var(--bg-overlay)] transition-colors duration-150 border-b border-[var(--border-subtle)]"
                >
                  {/* Trace ID */}
                  <TableCell className="font-mono text-3xs font-semibold pl-4">
                    <Link 
                      href={`/traces/${trace.id}`}
                      className="text-[var(--accent-electric)] hover:underline flex items-center gap-1 group-hover:text-[var(--accent-primary)] transition-colors"
                    >
                      {trace.id.substring(0, 8)}
                      <ExternalLink className="h-2.5 w-2.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </Link>
                  </TableCell>

                  {/* Timestamp */}
                  <TableCell className="text-xs text-[var(--text-secondary)]">
                    {formatDateTime(trace.createdAt)}
                  </TableCell>

                  {/* Prompt Name */}
                  <TableCell className="text-xs font-medium text-[var(--text-primary)]">
                    {trace.prompt ? (
                      <Link 
                        href={`/prompts/${trace.promptId}`}
                        className="hover:underline flex items-center gap-1 text-[var(--text-primary)]"
                      >
                        <FileText className="h-3 w-3 text-[var(--text-tertiary)] shrink-0" />
                        {trace.prompt.name}
                      </Link>
                    ) : (
                      <span className="text-[var(--text-tertiary)] italic">Playground Console</span>
                    )}
                  </TableCell>

                  {/* Provider & Model */}
                  <TableCell className="text-xs">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-semibold text-[var(--text-primary)] line-clamp-1">{trace.model}</span>
                      <span className="text-3xs uppercase tracking-wider font-bold text-[var(--text-tertiary)]">{trace.provider}</span>
                    </div>
                  </TableCell>

                  {/* Status Badge */}
                  <TableCell className="text-xs">
                    {mapTraceStatusToBadge(trace.status)}
                  </TableCell>

                  {/* Latency */}
                  <TableCell className="text-xs font-medium text-[var(--text-secondary)]">
                    {trace.latencyMs !== null ? formatLatency(trace.latencyMs) : '—'}
                  </TableCell>

                  {/* Tokens */}
                  <TableCell className="text-xs">
                    {trace.status === 'COMPLETED' ? (
                      <div className="flex flex-col gap-0.5 text-[var(--text-secondary)]">
                        <span className="font-bold text-[var(--text-primary)]">
                          {formatTokenCount(trace.totalTokens || 0)}
                        </span>
                        <span className="text-3xs text-[var(--text-tertiary)]">
                          in: {formatTokenCount(trace.promptTokens || 0)} • out: {formatTokenCount(trace.completionTokens || 0)}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[var(--text-tertiary)]">—</span>
                    )}
                  </TableCell>

                  {/* Cost */}
                  <TableCell className="text-xs font-semibold text-[var(--text-primary)] text-right pr-4">
                    {trace.status === 'COMPLETED' ? (
                      <span className="font-mono text-xs">{formatPrecisionCost(trace.estimatedCost)}</span>
                    ) : (
                      <span className="text-[var(--text-tertiary)] font-mono">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
