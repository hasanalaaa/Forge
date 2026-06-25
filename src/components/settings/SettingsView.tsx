'use client';

import { useState } from 'react';
import { SettingsTabs } from './SettingsTabs';
import { BudgetMeter } from './BudgetMeter';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { User, Shield, Save, Loader2 } from 'lucide-react';

interface WorkspaceConfig {
  id: string;
  name: string;
  slug: string;
  monthlyBudget: number;
}

interface UserConfig {
  name: string;
  email: string;
}

interface SettingsViewProps {
  initialWorkspace: WorkspaceConfig;
  initialUser: UserConfig;
}

export function SettingsView({ initialWorkspace, initialUser }: SettingsViewProps) {
  const [workspace, setWorkspace] = useState(initialWorkspace);
  const [user, setUser] = useState(initialUser);

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingWorkspace, setSavingWorkspace] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user.name.trim()) {
      toast.warning('Profile name cannot be empty.');
      return;
    }

    setSavingProfile(true);
    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'profile',
          userName: user.name,
        }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to update profile settings.');
      }

      toast.success('Profile settings updated successfully!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error occurred saving profile.';
      toast.error(msg);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace.name.trim() || !workspace.slug.trim()) {
      toast.warning('Workspace name and slug are required.');
      return;
    }

    setSavingWorkspace(true);
    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'workspace',
          workspaceId: workspace.id,
          name: workspace.name,
          slug: workspace.slug,
          monthlyBudget: workspace.monthlyBudget,
        }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to update workspace settings.');
      }

      toast.success('Workspace settings updated successfully!');
      // Force reload budget stats
      window.location.reload();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error occurred saving workspace.';
      toast.error(msg);
    } finally {
      setSavingWorkspace(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 select-none">
        <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          Settings
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Manage workspace settings, monthly budgets, profile credentials, and programmatic integrations.
        </p>
      </div>

      {/* Settings Navigation Bar */}
      <SettingsTabs />

      {/* Grid containing Profile forms and Workspace controls */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Left column: forms */}
        <div className="md:col-span-2 space-y-6">
          {/* Workspace Settings Card */}
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardHeader>
              <div className="flex items-center gap-2 select-none">
                <Shield className="h-5 w-5 text-[var(--accent-primary)]" />
                <CardTitle className="text-sm font-bold uppercase tracking-wider">Workspace Configuration</CardTitle>
              </div>
              <CardDescription className="text-xs">
                Configure identifiers and budget spending caps for the workspace.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveWorkspace} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="ws-name">Workspace Name</Label>
                    <Input
                      id="ws-name"
                      value={workspace.name}
                      onChange={(e) => setWorkspace({ ...workspace, name: e.target.value })}
                      disabled={savingWorkspace}
                      className="bg-[var(--bg-overlay)] border-[var(--border-default)]"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ws-slug">Workspace Slug</Label>
                    <Input
                      id="ws-slug"
                      value={workspace.slug}
                      onChange={(e) => setWorkspace({ ...workspace, slug: e.target.value })}
                      disabled={savingWorkspace}
                      className="bg-[var(--bg-overlay)] border-[var(--border-default)] font-mono text-xs"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ws-budget">Monthly Budget Limit (USD)</Label>
                  <Input
                    id="ws-budget"
                    type="number"
                    min="0"
                    step="50"
                    value={workspace.monthlyBudget || ''}
                    onChange={(e) => setWorkspace({ ...workspace, monthlyBudget: parseFloat(e.target.value) || 0 })}
                    disabled={savingWorkspace}
                    placeholder="e.g. 500"
                    className="bg-[var(--bg-overlay)] border-[var(--border-default)] font-mono"
                  />
                  <p className="text-3xs text-[var(--text-tertiary)] select-none">
                    Enter 0 or leave empty to disable spending constraints alerts.
                  </p>
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    disabled={savingWorkspace}
                    className="bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white font-medium text-xs py-1.5"
                  >
                    {savingWorkspace ? (
                      <>
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="mr-1.5 h-3.5 w-3.5" />
                        Save Workspace Settings
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Profile Details Card */}
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardHeader>
              <div className="flex items-center gap-2 select-none">
                <User className="h-5 w-5 text-[var(--accent-secondary)]" />
                <CardTitle className="text-sm font-bold uppercase tracking-wider">User Profile</CardTitle>
              </div>
              <CardDescription className="text-xs">
                Update account details and billing contacts.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="prof-name">Full Name</Label>
                    <Input
                      id="prof-name"
                      value={user.name}
                      onChange={(e) => setUser({ ...user, name: e.target.value })}
                      disabled={savingProfile}
                      className="bg-[var(--bg-overlay)] border-[var(--border-default)]"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="prof-email">Email Address</Label>
                    <Input
                      id="prof-email"
                      value={user.email}
                      disabled
                      className="bg-[var(--bg-overlay)] border-[var(--border-default)] opacity-60 cursor-not-allowed text-xs"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    disabled={savingProfile}
                    className="bg-[var(--accent-secondary)] hover:bg-[var(--accent-secondary)]/90 text-white font-medium text-xs py-1.5"
                  >
                    {savingProfile ? (
                      <>
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="mr-1.5 h-3.5 w-3.5" />
                        Save Profile Settings
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right column: Budget status */}
        <div className="space-y-6">
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardHeader className="select-none">
              <CardTitle className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">Budget Constraints</CardTitle>
              <CardDescription className="text-xs">Active billing consumption status.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <BudgetMeter />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
