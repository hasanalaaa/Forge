/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import * as React from 'react';
import { SettingsTabs } from '@/components/settings/SettingsTabs';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Key, Plus, Loader2, RefreshCw, Copy, Check, EyeOff } from 'lucide-react';


export default function ApiTokensPage() {
  const { activeWorkspace } = useWorkspaceStore();
  const [loading, setLoading] = React.useState(true);
  const [tokens, setTokens] = React.useState<any[]>([]);

  // Token Generator Modal
  const [generateOpen, setGenerateOpen] = React.useState(false);
  const [tokenName, setTokenName] = React.useState('');
  const [expiryDays, setExpiryDays] = React.useState('30');
  const [generating, setGenerating] = React.useState(false);

  // Secret display modal
  const [secretOpen, setSecretOpen] = React.useState(false);
  const [newRawToken, setNewRawToken] = React.useState('');

  const fetchTokens = React.useCallback(async () => {
    if (!activeWorkspace) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/settings/tokens?workspaceId=${activeWorkspace.id}`);
      if (res.ok) {
        const data = await res.json();
        setTokens(data || []);
      }
    } catch (err) {
      console.error('Failed to load tokens:', err);
      toast.error('Failed to retrieve active workspace API tokens.');
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace]);

  React.useEffect(() => {
    fetchTokens();
  }, [fetchTokens]);

  const handleGenerateToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenName.trim() || !activeWorkspace) return;

    setGenerating(true);
    try {
      const res = await fetch('/api/settings/tokens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: tokenName,
          expiryDays: expiryDays ? Number(expiryDays) : null,
          workspaceId: activeWorkspace.id,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to generate token.');
      }

      const data = await res.json();
      setNewRawToken(data.rawToken);
      setGenerateOpen(false);
      setSecretOpen(true);
      setTokenName('');
      fetchTokens();
    } catch (err: any) {
      toast.error(err.message || 'Error generating API token.');
    } finally {
      setGenerating(false);
    }
  };

  const handleRevokeToken = async (tokenId: string) => {
    if (!activeWorkspace) return;
    try {
      const res = await fetch(`/api/settings/tokens?tokenId=${tokenId}&workspaceId=${activeWorkspace.id}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        throw new Error('Failed to revoke API token.');
      }

      toast.success('API token successfully revoked.');
      fetchTokens();
    } catch (err: any) {
      toast.error(err.message || 'Error revoking token.');
    }
  };

  const [copied, setCopied] = React.useState(false);
  const handleCopySecret = async () => {
    await navigator.clipboard.writeText(newRawToken);
    setCopied(true);
    toast.success('API Token copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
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

      {/* API Tokens List Table */}
      <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
        <CardHeader className="flex flex-row items-center justify-between pb-3 select-none">
          <div className="space-y-0.5">
            <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
              <Key className="h-5 w-5 text-[var(--accent-primary)]" />
              Workspace API Keys & Access Tokens ({tokens.length})
            </CardTitle>
            <CardDescription className="text-xs">
              Generate hashed access keys to trigger evaluations and fetch prompt configurations programmatically.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={fetchTokens}
              disabled={loading}
              variant="ghost"
              size="icon"
              className="h-8 w-8 hover:bg-[var(--bg-overlay)]"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
            <Button
              onClick={() => setGenerateOpen(true)}
              size="sm"
              className="bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs font-medium"
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Generate Token
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex h-40 items-center justify-center text-xs text-[var(--text-tertiary)]">
              <Loader2 className="h-5 w-5 animate-spin mr-1.5 text-[var(--accent-primary)]" />
              Retrieving tokens...
            </div>
          ) : tokens.length === 0 ? (
            <div className="h-40 flex flex-col items-center justify-center border border-dashed border-[var(--border-default)] rounded-xl bg-[var(--bg-overlay)] text-center p-6 select-none">
              <Key className="h-8 w-8 text-[var(--text-tertiary)] opacity-60 mb-2" />
              <span className="text-xs font-semibold text-[var(--text-secondary)]">No API Tokens Created</span>
              <span className="text-3xs text-[var(--text-tertiary)] mt-1 max-w-xs">
                Create a programmatic token to query Forge platform services through public REST APIs.
              </span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-2xs uppercase tracking-wider text-[var(--text-tertiary)] font-bold">
                    <th className="py-2.5 px-3">Token Name</th>
                    <th className="py-2.5 px-3">Prefix / ID</th>
                    <th className="py-2.5 px-3">Created</th>
                    <th className="py-2.5 px-3">Expires</th>
                    <th className="py-2.5 px-3">Last Used</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-secondary)] font-medium">
                  {tokens.map((token) => (
                    <tr key={token.id} className="hover:bg-[var(--bg-overlay)]/40 transition-colors">
                      <td className="py-3 px-3 font-bold text-[var(--text-primary)]">
                        {token.name}
                      </td>
                      <td className="py-3 px-3 font-mono text-3xs text-[var(--text-tertiary)]">
                        {token.tokenPrefix}...
                      </td>
                      <td className="py-3 px-3 font-mono text-3xs">
                        {new Date(token.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-3 font-mono text-3xs">
                        {token.expiresAt ? new Date(token.expiresAt).toLocaleDateString() : 'Never'}
                      </td>
                      <td className="py-3 px-3 font-mono text-3xs">
                        {token.lastUsedAt ? new Date(token.lastUsedAt).toLocaleDateString() : 'Never used'}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <Button
                          onClick={() => handleRevokeToken(token.id)}
                          variant="ghost"
                          size="xs"
                          className="text-destructive hover:bg-destructive/10 text-3xs font-medium"
                        >
                          Revoke Key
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

      {/* Token Generation Form Modal */}
      <Dialog open={generateOpen} onOpenChange={setGenerateOpen}>
        <DialogContent className="max-w-md bg-[var(--bg-surface)] border-[var(--border-default)] rounded-xl shadow-modal text-[var(--text-primary)]">
          <form onSubmit={handleGenerateToken} className="space-y-4">
            <DialogHeader>
              <DialogTitle className="text-base font-bold uppercase tracking-wider">
                Generate API Access Token
              </DialogTitle>
              <DialogDescription className="text-xs text-[var(--text-secondary)]">
                Provide a descriptive label and expiry duration. The generated token will be hashed on database endpoints.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="tok-label">Token Name / Label</Label>
                <Input
                  id="tok-label"
                  placeholder="e.g. CI/CD GitHub Runner"
                  value={tokenName}
                  onChange={(e) => setTokenName(e.target.value)}
                  disabled={generating}
                  className="bg-[var(--bg-overlay)] border-[var(--border-default)]"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tok-expiry">Token Expiration</Label>
                <select
                  id="tok-expiry"
                  value={expiryDays}
                  onChange={(e) => setExpiryDays(e.target.value)}
                  disabled={generating}
                  className="w-full text-xs bg-[var(--bg-overlay)] border border-[var(--border-default)] rounded-lg px-2.5 py-2.5 focus-ring text-[var(--text-primary)]"
                >
                  <option value="7">7 Days</option>
                  <option value="30">30 Days</option>
                  <option value="90">90 Days</option>
                  <option value="365">1 Year</option>
                  <option value="">Never Expires</option>
                </select>
              </div>
            </div>

            <DialogFooter className="border-t border-[var(--border-subtle)] pt-4 mt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setGenerateOpen(false)}
                disabled={generating}
                className="border-[var(--border-default)] hover:bg-[var(--bg-overlay)] hover:text-[var(--text-primary)] text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={generating || !tokenName.trim()}
                className="bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white font-medium text-xs"
              >
                {generating ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Hashing...
                  </>
                ) : (
                  <>Create Access Token</>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Secret Reveal Modal */}
      <Dialog open={secretOpen} onOpenChange={setSecretOpen}>
        <DialogContent className="max-w-md bg-[var(--bg-surface)] border-[var(--border-default)] rounded-xl shadow-modal text-[var(--text-primary)]">
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle className="text-base font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                Copy API Access Token
              </DialogTitle>
              <DialogDescription className="text-xs text-[var(--text-secondary)]">
                Please copy this API key now. For your security, **this token will never be displayed again**.
              </DialogDescription>
            </DialogHeader>

            <div className="bg-[var(--bg-overlay)] border border-amber-500/20 bg-amber-500/5 rounded-xl p-3 flex items-start gap-2.5 text-3xs text-amber-500 mb-2">
              <EyeOff className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <strong>Warning:</strong> Keep this key secure and private. Do not share it or commit it directly to source repositories.
              </div>
            </div>

            {/* Secret key box */}
            <div className="flex items-center gap-2 p-3 bg-[var(--bg-overlay)] border border-[var(--border-default)] rounded-lg">
              <code className="text-xs font-mono font-bold text-[var(--accent-electric)] flex-1 select-all break-all pr-2">
                {newRawToken}
              </code>
              <Button
                onClick={handleCopySecret}
                variant="ghost"
                size="icon"
                className="h-8 w-8 hover:bg-[var(--bg-elevated)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              >
                {copied ? <Check className="h-4 w-4 text-[var(--accent-tertiary)]" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>

            <DialogFooter className="border-t border-[var(--border-subtle)] pt-4 mt-2">
              <Button
                onClick={() => setSecretOpen(false)}
                className="w-full bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white font-medium text-xs"
              >
                I Have Copied & Saved the Token Key
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
