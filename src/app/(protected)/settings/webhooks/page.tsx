/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import * as React from 'react';
import { SettingsTabs } from '@/components/settings/SettingsTabs';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { Webhook, Plus, Loader2, RefreshCw, ShieldAlert, CheckCircle, XCircle } from 'lucide-react';
import { WebhookEvent } from '@prisma/client';

export default function WebhooksPage() {
  const { activeWorkspace } = useWorkspaceStore();
  const [loading, setLoading] = React.useState(true);
  const [webhooks, setWebhooks] = React.useState<any[]>([]);
  const [deliveries, setDeliveries] = React.useState<any[]>([]);

  // Form State
  const [url, setUrl] = React.useState('');
  const [selectedEvents, setSelectedEvents] = React.useState<string[]>([
    'EVAL_RUN_COMPLETED',
    'EVAL_RUN_FAILED',
  ]);
  const [creating, setCreating] = React.useState(false);

  const fetchWebhooks = React.useCallback(async () => {
    if (!activeWorkspace) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/settings/webhooks?workspaceId=${activeWorkspace.id}`);
      if (res.ok) {
        const data = await res.json();
        setWebhooks(data.webhooks || []);
        setDeliveries(data.deliveries || []);
      }
    } catch (err) {
      console.error('Failed to load webhooks:', err);
      toast.error('Failed to retrieve active workspace webhooks.');
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace]);

  React.useEffect(() => {
    fetchWebhooks();
  }, [fetchWebhooks]);

  const handleToggleEvent = (event: string) => {
    setSelectedEvents((prev) =>
      prev.includes(event) ? prev.filter((e) => e !== event) : [...prev, event]
    );
  };

  const handleCreateWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || selectedEvents.length === 0 || !activeWorkspace) return;

    setCreating(true);
    try {
      const res = await fetch('/api/settings/webhooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url,
          events: selectedEvents,
          workspaceId: activeWorkspace.id,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to register webhook.');
      }

      toast.success('Webhook registered successfully!');
      setUrl('');
      fetchWebhooks();
    } catch (err: any) {
      toast.error(err.message || 'Error occurred saving webhook.');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteWebhook = async (webhookId: string) => {
    if (!activeWorkspace) return;
    try {
      const res = await fetch(`/api/settings/webhooks?webhookId=${webhookId}&workspaceId=${activeWorkspace.id}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        throw new Error('Failed to delete webhook.');
      }

      toast.success('Webhook successfully deleted.');
      fetchWebhooks();
    } catch (err: any) {
      toast.error(err.message || 'Error revoking webhook.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between select-none">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Settings
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Manage workspace settings, monthly budgets, profile credentials, and programmatic integrations.
          </p>
        </div>
      </div>

      <SettingsTabs />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Left Column: Registered Webhooks Table and Log entries */}
        <div className="md:col-span-2 space-y-6">
          {/* Registered Webhooks Card */}
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardHeader className="flex flex-row items-center justify-between pb-3 select-none">
              <div className="space-y-0.5">
                <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                  <Webhook className="h-5 w-5 text-[var(--accent-primary)]" />
                  Registered Webhook Endpoints ({webhooks.length})
                </CardTitle>
                <CardDescription className="text-xs">
                  Subscribe to platform updates and receive JSON events on external web servers.
                </CardDescription>
              </div>
              <Button
                onClick={fetchWebhooks}
                disabled={loading}
                variant="ghost"
                size="icon"
                className="h-8 w-8 hover:bg-[var(--bg-overlay)]"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex h-40 items-center justify-center text-xs text-[var(--text-tertiary)]">
                  <Loader2 className="h-5 w-5 animate-spin mr-1.5 text-[var(--accent-primary)]" />
                  Retrieving webhooks...
                </div>
              ) : webhooks.length === 0 ? (
                <div className="h-40 flex flex-col items-center justify-center border border-dashed border-[var(--border-default)] rounded-xl bg-[var(--bg-overlay)] text-center p-6 select-none">
                  <Webhook className="h-8 w-8 text-[var(--text-tertiary)] opacity-60 mb-2" />
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">No Webhooks Subscribed</span>
                  <span className="text-3xs text-[var(--text-tertiary)] mt-1 max-w-xs">
                    Register a webhook endpoint to receive notifications on completed evaluation runs and budget threshold alerts.
                  </span>
                </div>
              ) : (
                <div className="space-y-4">
                  {webhooks.map((wh) => (
                    <div
                      key={wh.id}
                      className="border border-[var(--border-default)] rounded-xl p-4 bg-[var(--bg-overlay)] flex flex-col gap-3 relative overflow-hidden"
                    >
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <code className="text-xs font-bold text-[var(--text-primary)] break-all">{wh.url}</code>
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {wh.events.map((ev: string) => (
                              <span
                                key={ev}
                                className="inline-flex items-center rounded bg-[var(--bg-base)] border border-[var(--border-subtle)] px-2 py-0.5 text-3xs font-bold uppercase text-[var(--text-secondary)]"
                              >
                                {ev}
                              </span>
                            ))}
                          </div>
                        </div>
                        <Button
                          onClick={() => handleDeleteWebhook(wh.id)}
                          variant="ghost"
                          size="xs"
                          className="text-destructive hover:bg-destructive/10 text-3xs font-medium"
                        >
                          Delete
                        </Button>
                      </div>

                      {/* Secret details */}
                      <div className="flex items-center gap-2 pt-2 border-t border-[var(--border-subtle)] text-3xs text-[var(--text-tertiary)] font-bold">
                        <span>Signing Secret:</span>
                        <code className="bg-[var(--bg-base)] border border-[var(--border-subtle)] px-2 py-0.5 rounded font-mono text-[var(--accent-electric)]">
                          {wh.secret}
                        </code>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Webhook Delivery Logs Table */}
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardHeader className="select-none">
              <CardTitle className="text-sm font-bold uppercase tracking-wider">
                Webhook Delivery Logs (Last 50)
              </CardTitle>
              <CardDescription className="text-xs">
                History of webhook notifications dispatched from Forge.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex h-40 items-center justify-center text-xs text-[var(--text-tertiary)]">
                  <Loader2 className="h-5 w-5 animate-spin mr-1.5 text-[var(--accent-primary)]" />
                  Loading logs...
                </div>
              ) : deliveries.length === 0 ? (
                <div className="text-center py-8 text-xs text-[var(--text-tertiary)] italic select-none">
                  No delivery logs recorded yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-2xs uppercase tracking-wider text-[var(--text-tertiary)] font-bold">
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3">Event Type</th>
                        <th className="py-2.5 px-3">Target Endpoint</th>
                        <th className="py-2.5 px-3">Logged At</th>
                        <th className="py-2.5 px-3 text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-secondary)] font-medium">
                      {deliveries.map((d) => (
                        <tr key={d.id} className="hover:bg-[var(--bg-overlay)]/40 transition-colors">
                          <td className="py-3 px-3">
                            <span className="inline-flex items-center gap-1">
                              {d.success ? (
                                <CheckCircle className="h-3.5 w-3.5 text-[var(--accent-tertiary)]" />
                              ) : (
                                <XCircle className="h-3.5 w-3.5 text-[var(--destructive)]" />
                              )}
                              <span className="font-mono text-3xs font-bold">
                                {d.statusCode || 'Err'}
                              </span>
                            </span>
                          </td>
                          <td className="py-3 px-3 font-bold text-[var(--text-primary)]">
                            <span className="text-3xs uppercase tracking-wider font-semibold">
                              {d.event}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-mono text-3xs text-[var(--text-tertiary)] line-clamp-1 max-w-[200px] break-all">
                            {d.webhook?.url}
                          </td>
                          <td className="py-3 px-3 font-mono text-3xs">
                            {new Date(d.createdAt).toLocaleString()}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <Button
                              onClick={() => {
                                alert(`Payload:\n${JSON.stringify(d.payload, null, 2)}\n\nResponse:\n${d.response}`);
                              }}
                              variant="ghost"
                              size="xs"
                              className="hover:bg-[var(--bg-overlay)] text-3xs"
                            >
                              Inspect
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Webhook Register Form */}
        <div className="space-y-6">
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardHeader className="select-none">
              <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                <Webhook className="h-5 w-5 text-[var(--accent-secondary)]" />
                Register Webhook
              </CardTitle>
              <CardDescription className="text-xs">
                Subscribe external systems to real-time events.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateWebhook} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="web-url">Endpoint URL</Label>
                  <Input
                    id="web-url"
                    type="url"
                    placeholder="https://api.domain.com/webhooks"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    disabled={creating}
                    className="bg-[var(--bg-overlay)] border-[var(--border-default)]"
                    required
                  />
                </div>

                {/* Subscribed Events Checklist */}
                <div className="space-y-2 select-none">
                  <Label className="text-xs font-semibold">Subscribed Events</Label>
                  <div className="space-y-1.5 p-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-overlay)]">
                    {Object.keys(WebhookEvent).map((ev) => (
                      <label key={ev} className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedEvents.includes(ev)}
                          onChange={() => handleToggleEvent(ev)}
                          className="rounded border-[var(--border-default)] text-[var(--accent-primary)] focus-ring h-3.5 w-3.5"
                        />
                        <span>{ev}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={creating || !url.trim() || selectedEvents.length === 0}
                  className="w-full bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-glow"
                >
                  {creating ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Registering...
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" />
                      Add Webhook Subscription
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardHeader className="select-none">
              <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 text-[var(--accent-tertiary)]">
                <ShieldAlert className="h-5 w-5" />
                Webhook Signing
              </CardTitle>
            </CardHeader>
            <CardContent className="text-3xs text-[var(--text-secondary)] leading-relaxed select-none">
              Deliveries contain an `x-forge-signature` header containing the HMAC-SHA256 hash of the payload generated using your secret. Always verify this signature on your webhook servers to ensure the requests originate from Forge.
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
