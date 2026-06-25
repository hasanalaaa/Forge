/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useState, useEffect } from 'react';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart3, Clock, Coins, Activity, Award, Loader2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

// Helper to pivot trend data for area and line charts
function pivotTrendData(trends: any[], metricKey: 'totalTokens' | 'estimatedCost') {
  const datesMap: Record<string, any> = {};

  trends.forEach((t) => {
    const dateStr = new Date(t.day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    if (!datesMap[dateStr]) {
      datesMap[dateStr] = { date: dateStr };
    }
    datesMap[dateStr][t.model] = t[metricKey];
  });

  return Object.values(datesMap).sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

// Helper to pivot eval pass rates
function pivotEvalTrends(evalTrends: any[]) {
  const datesMap: Record<string, { date: string; Passed: number; Failed: number }> = {};

  evalTrends.forEach((et) => {
    const dateStr = new Date(et.day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    if (!datesMap[dateStr]) {
      datesMap[dateStr] = { date: dateStr, Passed: 0, Failed: 0 };
    }
    if (et.passed) {
      datesMap[dateStr].Passed += et.count;
    } else {
      datesMap[dateStr].Failed += et.count;
    }
  });

  return Object.values(datesMap).sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

// Helper to bin latencies for histogram
function computeHistogramData(latencies: number[], bucketsCount = 20) {
  if (latencies.length === 0) return [];
  const min = Math.min(...latencies);
  const max = Math.max(...latencies);
  const range = max - min;
  const bucketSize = range / bucketsCount || 1;

  const buckets = Array.from({ length: bucketsCount }, (_, idx) => {
    const bucketStart = min + idx * bucketSize;
    const bucketEnd = bucketStart + bucketSize;
    return {
      name: `${Math.round(bucketStart)}ms`,
      rangeStart: bucketStart,
      rangeEnd: bucketEnd,
      count: 0,
    };
  });

  for (const lat of latencies) {
    let placed = false;
    for (let i = 0; i < bucketsCount; i++) {
      if (lat >= buckets[i]!.rangeStart && lat < buckets[i]!.rangeEnd) {
        buckets[i]!.count++;
        placed = true;
        break;
      }
    }
    if (!placed && lat === max && bucketsCount > 0) {
      buckets[bucketsCount - 1]!.count++;
    }
  }

  return buckets.map((b) => ({
    range: b.name,
    Count: b.count,
  }));
}

// Helper to normalize radar statistics (inverted cost/latency so higher is better)
function normalizeRadarData(radar: any[]) {
  if (radar.length === 0) return [];
  const maxLatency = Math.max(...radar.map((r) => r.avgLatency)) || 1;
  const maxCost = Math.max(...radar.map((r) => r.avgCost)) || 1;

  return radar.map((r) => ({
    model: r.model,
    'Speed Rating': Math.round((1 - r.avgLatency / maxLatency) * 100),
    'Cost Rating': Math.round((1 - r.avgCost / maxCost) * 100),
    'Pass Rate (%)': Math.round((r.passRate || 0) * 100),
  }));
}

// Color palette for charts
const COLORS = [
  'var(--accent-primary)',
  'var(--accent-secondary)',
  'var(--accent-tertiary)',
  'var(--accent-electric)',
  '#F59E0B',
  '#EC4899',
  '#3B82F6',
];

export default function MetricsPage() {
  const { activeWorkspace } = useWorkspaceStore();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    if (!activeWorkspace) return;

    const fetchMetrics = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/metrics?workspaceId=${activeWorkspace.id}`);
        if (!response.ok) {
          throw new Error('Failed to retrieve metrics logs.');
        }
        const result = await response.json();
        setData(result);
      } catch (err: any) {
        toast.error(err.message || 'Error pulling workspace metrics.');
      } finally {
        setLoading(false);
      }
    };

    fetchMetrics();
  }, [activeWorkspace]);

  if (loading) {
    return (
      <div className="flex h-96 w-full items-center justify-center text-sm text-[var(--text-secondary)] select-none gap-2">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--accent-primary)]" />
        Aggregating analytics data...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex h-96 w-full items-center justify-center text-sm text-[var(--text-secondary)] italic select-none">
        Failed to load metrics data.
      </div>
    );
  }

  const uniqueModels = Array.from(new Set(data.trends.map((t: any) => t.model)));
  const pivotedTokens = pivotTrendData(data.trends, 'totalTokens');
  const pivotedCosts = pivotTrendData(data.trends, 'estimatedCost');
  const pivotedEvals = pivotEvalTrends(data.evalTrends);
  const histogramData = computeHistogramData(data.latencies);
  const radarData = normalizeRadarData(data.radar);

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Metrics & Analytics
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Monitor model usage shares, cost accumulations, latency spreads, and test success ratios in <strong>{activeWorkspace?.name}</strong>.
          </p>
        </div>
      </div>

      {/* Aggregate Cards Grid */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-2xs font-black uppercase tracking-wider text-[var(--text-secondary)]">Accumulated Cost (30D)</CardTitle>
            <Coins className="h-4 w-4 text-[var(--accent-tertiary)]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-[var(--text-primary)]">
              ${data.totals.totalCost.toFixed(4)}
            </div>
            <p className="text-3xs text-[var(--text-tertiary)] mt-1">Based on pricing schema rates</p>
          </CardContent>
        </Card>

        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-2xs font-black uppercase tracking-wider text-[var(--text-secondary)]">Total Token Usage (30D)</CardTitle>
            <Activity className="h-4 w-4 text-[var(--accent-primary)]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-[var(--text-primary)]">
              {data.totals.totalTokens.toLocaleString()}
            </div>
            <p className="text-3xs text-[var(--text-tertiary)] mt-1">Sum of prompts + completion tokens</p>
          </CardContent>
        </Card>

        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-2xs font-black uppercase tracking-wider text-[var(--text-secondary)]">Total Traces Logged</CardTitle>
            <BarChart3 className="h-4 w-4 text-[var(--accent-secondary)]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-[var(--text-primary)]">
              {data.totals.totalTraces.toLocaleString()}
            </div>
            <p className="text-3xs text-[var(--text-tertiary)] mt-1">Logged requests across all models</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Token Usage Stacked Area Chart */}
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)] p-4">
          <CardHeader className="px-2 pb-4">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">Token Usage Over Time</CardTitle>
            <CardDescription className="text-3xs text-[var(--text-tertiary)]">Daily breakdown of total tokens across models</CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={pivotedTokens}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                <XAxis dataKey="date" stroke="var(--text-tertiary)" fontSize={10} />
                <YAxis stroke="var(--text-tertiary)" fontSize={10} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }} />
                <Legend wrapperStyle={{ fontSize: '10px' }} />
                {uniqueModels.map((model: any, idx) => (
                  <Area
                    key={model}
                    type="monotone"
                    dataKey={model}
                    stackId="1"
                    stroke={COLORS[idx % COLORS.length]}
                    fill={COLORS[idx % COLORS.length]}
                    fillOpacity={0.4}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Cost Multi-line Chart */}
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)] p-4">
          <CardHeader className="px-2 pb-4">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">Cost Trend per Model</CardTitle>
            <CardDescription className="text-3xs text-[var(--text-tertiary)]">Daily cumulative cost (USD) trends</CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={pivotedCosts}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                <XAxis dataKey="date" stroke="var(--text-tertiary)" fontSize={10} />
                <YAxis stroke="var(--text-tertiary)" fontSize={10} tickFormatter={(v) => `$${v.toFixed(3)}`} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }} />
                <Legend wrapperStyle={{ fontSize: '10px' }} />
                {uniqueModels.map((model: any, idx) => (
                  <Line
                    key={model}
                    type="monotone"
                    dataKey={model}
                    stroke={COLORS[idx % COLORS.length]}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Latency Distribution Histogram */}
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)] p-4">
          <CardHeader className="px-2 pb-4">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-1">
              <Clock className="h-4 w-4 text-[var(--accent-secondary)]" />
              Latency Distribution
            </CardTitle>
            <CardDescription className="text-3xs text-[var(--text-tertiary)]">Distribution spread of response latencies (20 buckets)</CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={histogramData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                <XAxis dataKey="range" stroke="var(--text-tertiary)" fontSize={8} />
                <YAxis stroke="var(--text-tertiary)" fontSize={10} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }} />
                <Bar dataKey="Count" fill="var(--accent-secondary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Model Share Donut Chart */}
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)] p-4">
          <CardHeader className="px-2 pb-4">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">Model Usage Share</CardTitle>
            <CardDescription className="text-3xs text-[var(--text-tertiary)]">Proportional distribution of traces by model</CardDescription>
          </CardHeader>
          <CardContent className="h-80 flex items-center justify-center">
            <div className="w-2/3 h-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.modelShare}
                    dataKey="count"
                    nameKey="model"
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={4}
                  >
                    {data.modelShare.map((_: any, idx: number) => (
                      <Cell key={`cell-${idx}`} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }} />
                  <Legend wrapperStyle={{ fontSize: '10px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Grouped Bar Chart (Evaluation Pass Rate Over Time) */}
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)] p-4">
          <CardHeader className="px-2 pb-4">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-1">
              <Award className="h-4 w-4 text-[var(--accent-tertiary)]" />
              Evaluation Success Trends
            </CardTitle>
            <CardDescription className="text-3xs text-[var(--text-tertiary)]">Comparison of daily passed vs failed test cases</CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pivotedEvals}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                <XAxis dataKey="date" stroke="var(--text-tertiary)" fontSize={10} />
                <YAxis stroke="var(--text-tertiary)" fontSize={10} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }} />
                <Legend wrapperStyle={{ fontSize: '10px' }} />
                <Bar dataKey="Passed" fill="var(--accent-tertiary)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Failed" fill="var(--destructive)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Model Comparison Radar */}
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)] p-4">
          <CardHeader className="px-2 pb-4">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" />
              Model Capability Radar
            </CardTitle>
            <CardDescription className="text-3xs text-[var(--text-tertiary)]">Comparison of speed, cost efficiency, and evaluation pass rate</CardDescription>
          </CardHeader>
          <CardContent className="h-80 flex items-center justify-center">
            {radarData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarData}>
                  <PolarGrid stroke="var(--border-default)" />
                  <PolarAngleAxis dataKey="model" stroke="var(--text-secondary)" fontSize={10} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="var(--text-tertiary)" fontSize={8} />
                  <Radar name="Speed Rating" dataKey="Speed Rating" stroke="var(--accent-secondary)" fill="var(--accent-secondary)" fillOpacity={0.2} />
                  <Radar name="Cost Rating" dataKey="Cost Rating" stroke="var(--accent-primary)" fill="var(--accent-primary)" fillOpacity={0.2} />
                  <Radar name="Pass Rate (%)" dataKey="Pass Rate (%)" stroke="var(--accent-tertiary)" fill="var(--accent-tertiary)" fillOpacity={0.2} />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }} />
                  <Legend wrapperStyle={{ fontSize: '10px' }} />
                </RadarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-xs text-[var(--text-tertiary)] italic">No comparative evaluation data yet.</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
