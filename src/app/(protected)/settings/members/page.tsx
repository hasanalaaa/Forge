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
import { Users, UserPlus, Mail, ShieldAlert, Loader2, RefreshCw } from 'lucide-react';


export default function MembersPage() {
  const { activeWorkspace } = useWorkspaceStore();
  const [loading, setLoading] = React.useState(true);
  const [members, setMembers] = React.useState<any[]>([]);
  const [invites, setInvites] = React.useState<any[]>([]);

  // Invite Form State
  const [email, setEmail] = React.useState('');
  const [role, setRole] = React.useState('VIEWER');
  const [sendingInvite, setSendingInvite] = React.useState(false);

  const fetchTeam = React.useCallback(async () => {
    if (!activeWorkspace) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/settings/invites?workspaceId=${activeWorkspace.id}`);
      if (res.ok) {
        const data = await res.json();
        setMembers(data.members || []);
        setInvites(data.invites || []);
      }
    } catch (err) {
      console.error('Failed to load team data:', err);
      toast.error('Failed to retrieve workspace team members.');
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace]);

  React.useEffect(() => {
    fetchTeam();
  }, [fetchTeam]);

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !activeWorkspace) return;

    setSendingInvite(true);
    try {
      const res = await fetch('/api/settings/invites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          role,
          workspaceId: activeWorkspace.id,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to dispatch invite.');
      }

      toast.success(`Successfully sent invitation to ${email}!`);
      setEmail('');
      fetchTeam();
    } catch (err: any) {
      toast.error(err.message || 'Error occurred inviting user.');
    } finally {
      setSendingInvite(false);
    }
  };

  const handleRevokeInvite = async (inviteId: string) => {
    if (!activeWorkspace) return;
    try {
      const res = await fetch(`/api/settings/invites?inviteId=${inviteId}&workspaceId=${activeWorkspace.id}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        throw new Error('Failed to revoke invitation.');
      }

      toast.success('Invitation successfully revoked.');
      fetchTeam();
    } catch (err: any) {
      toast.error(err.message || 'Error revoking invite.');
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
        {/* Left Column: Team Directory List */}
        <div className="md:col-span-2 space-y-6">
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardHeader className="flex flex-row items-center justify-between pb-3 select-none">
              <div className="space-y-0.5">
                <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                  <Users className="h-5 w-5 text-[var(--accent-primary)]" />
                  Active Workspace Members ({members.length})
                </CardTitle>
                <CardDescription className="text-xs">
                  Collaborators with direct access to this workspace.
                </CardDescription>
              </div>
              <Button
                onClick={fetchTeam}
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
                  Loading directory...
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-2xs uppercase tracking-wider text-[var(--text-tertiary)] font-bold">
                        <th className="py-2.5 px-3">Collaborator</th>
                        <th className="py-2.5 px-3">Role</th>
                        <th className="py-2.5 px-3">Joined Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-secondary)]">
                      {members.map((member) => (
                        <tr key={member.id} className="hover:bg-[var(--bg-overlay)]/40 transition-colors">
                          <td className="py-3 px-3 flex items-center gap-2.5 font-medium text-[var(--text-primary)]">
                            {member.user.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={member.user.image}
                                alt={member.user.name || 'User'}
                                className="h-7 w-7 rounded-full bg-[var(--bg-overlay)]"
                              />
                            ) : (
                              <div className="h-7 w-7 rounded-full bg-[var(--accent-primary)] text-white flex items-center justify-center text-3xs font-extrabold uppercase select-none">
                                {(member.user.name || member.user.email).substring(0, 2)}
                              </div>
                            )}
                            <div>
                              <span className="block font-bold">{member.user.name || 'Anonymous User'}</span>
                              <span className="block text-3xs text-[var(--text-tertiary)] mt-0.5">{member.user.email}</span>
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <span className="inline-flex items-center rounded-full bg-[var(--bg-overlay)] border border-[var(--border-subtle)] px-2 py-0.5 text-3xs font-bold uppercase text-[var(--text-primary)]">
                              {member.role}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-mono text-3xs font-semibold">
                            {new Date(member.joinedAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Pending Invites Table */}
          {invites.length > 0 && (
            <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
              <CardHeader className="select-none">
                <CardTitle className="text-sm font-bold uppercase tracking-wider">
                  Pending Invites ({invites.length})
                </CardTitle>
                <CardDescription className="text-xs">
                  Active workspace invitations waiting for acceptance.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-2xs uppercase tracking-wider text-[var(--text-tertiary)] font-bold">
                        <th className="py-2.5 px-3">Email Address</th>
                        <th className="py-2.5 px-3">Access Role</th>
                        <th className="py-2.5 px-3">Invited By</th>
                        <th className="py-2.5 px-3">Expires</th>
                        <th className="py-2.5 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-secondary)] font-medium">
                      {invites.map((invite) => (
                        <tr key={invite.id} className="hover:bg-[var(--bg-overlay)]/40 transition-colors">
                          <td className="py-3 px-3 font-bold text-[var(--text-primary)]">
                            {invite.email}
                          </td>
                          <td className="py-3 px-3">
                            <span className="inline-flex items-center rounded-full bg-[var(--bg-overlay)] border border-[var(--border-subtle)] px-2 py-0.5 text-3xs font-bold uppercase text-[var(--text-secondary)]">
                              {invite.role}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-3xs">
                            {invite.invitedBy}
                          </td>
                          <td className="py-3 px-3 font-mono text-3xs text-[var(--text-tertiary)]">
                            {new Date(invite.expiresAt).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <Button
                              onClick={() => handleRevokeInvite(invite.id)}
                              variant="ghost"
                              size="xs"
                              className="text-destructive hover:bg-destructive/10 text-3xs"
                            >
                              Revoke
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column: Invite Form */}
        <div className="space-y-6">
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardHeader className="select-none">
              <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-[var(--accent-secondary)]" />
                Invite Member
              </CardTitle>
              <CardDescription className="text-xs">
                Invite a new collaborator to this workspace.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSendInvite} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="inv-email">Collaborator Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-2.5 top-2.5 h-4 w-4 text-[var(--text-tertiary)]" />
                    <Input
                      id="inv-email"
                      type="email"
                      placeholder="name@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={sendingInvite}
                      className="pl-9 bg-[var(--bg-overlay)] border-[var(--border-default)]"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="inv-role">Workspace Role</Label>
                  <select
                    id="inv-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    disabled={sendingInvite}
                    className="w-full text-xs bg-[var(--bg-overlay)] border border-[var(--border-default)] rounded-lg px-2.5 py-2.5 focus-ring text-[var(--text-primary)]"
                  >
                    <option value="VIEWER">Viewer (Read-Only access)</option>
                    <option value="EDITOR">Editor (CRUD permissions on Prompts/Suites)</option>
                    <option value="OWNER">Owner (Full admin billing/settings)</option>
                  </select>
                </div>

                <Button
                  type="submit"
                  disabled={sendingInvite || !email.trim()}
                  className="w-full bg-[var(--accent-secondary)] hover:bg-[var(--accent-secondary)]/90 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-glow"
                >
                  {sendingInvite ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Sending Invite...
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-3.5 w-3.5" />
                      Send Transactional Invitation
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardHeader className="select-none">
              <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 text-[var(--destructive)]">
                <ShieldAlert className="h-5 w-5" />
                Access Alert
              </CardTitle>
            </CardHeader>
            <CardContent className="text-3xs text-[var(--text-secondary)] leading-relaxed select-none">
              Adding workspace members allows them to execute runs, edit prompts, and inspect traces. Make sure to audit billing impacts before elevating viewers to owners.
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
