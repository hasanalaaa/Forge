'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { ArrowLeft, GitCommit, Plus, Save, Tag, Play } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useTheme } from '@/hooks/useTheme';
import { cn } from '@/lib/utils';
import type { Monaco } from '@monaco-editor/react';

// Dynamically load Monaco DiffEditor and single Editor
const DiffEditor = dynamic(() => import('@monaco-editor/react').then((m) => m.DiffEditor), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[var(--bg-surface)] text-xs text-[var(--text-tertiary)] animate-pulse">
      Loading Monaco Diff Editor...
    </div>
  ),
});

const Editor = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[var(--bg-surface)] text-xs text-[var(--text-tertiary)] animate-pulse">
      Loading Monaco Editor...
    </div>
  ),
});

interface PromptVersion {
  id: string;
  version: number;
  systemPrompt: string | null;
  userPrompt: string;
  commitMessage: string | null;
  createdAt: Date | string;
}

interface Prompt {
  id: string;
  name: string;
  description: string | null;
  tags: string[];
  versions: PromptVersion[];
}

interface PromptDetailViewProps {
  prompt: Prompt;
}

export function PromptDetailView({ prompt }: PromptDetailViewProps) {
  const router = useRouter();
  const { resolvedTheme } = useTheme();

  const versions = prompt.versions;
  const hasMultipleVersions = versions.length >= 2;

  // Selected versions for side-by-side comparison
  const [versionAId, setVersionAId] = useState<string>(versions[versions.length - 1]?.id || ''); // original (older default)
  const [versionBId, setVersionBId] = useState<string>(versions[0]?.id || ''); // modified (newer default)

  // Creation panel toggle
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newSystemPrompt, setNewSystemPrompt] = useState(versions[0]?.systemPrompt || '');
  const [newUserPrompt, setNewUserPrompt] = useState(versions[0]?.userPrompt || '');
  const [newCommitMessage, setNewCommitMessage] = useState('');
  const [saveLoading, setSaveLoading] = useState(false);

  const selectedVersionA = versions.find((v) => v.id === versionAId) || versions[0];
  const selectedVersionB = versions.find((v) => v.id === versionBId) || versions[0];

  const handleEditorBeforeMount = (monaco: Monaco) => {
    // Custom language registration
    if (!monaco.languages.getLanguages().some((l: { id: string }) => l.id === 'prompttemplate')) {
      monaco.languages.register({ id: 'prompttemplate' });
      monaco.languages.setMonarchTokensProvider('prompttemplate', {
        tokenizer: {
          root: [[/\{\{[a-zA-Z0-9_\- ]+\}\}/, 'custom-variable']],
        },
      });
    }

    // Custom Themes
    monaco.editor.defineTheme('obsidian-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [{ token: 'custom-variable', foreground: 'A78BFA', fontStyle: 'bold' }],
      colors: {
        'editor.background': '#111118',
        'editor.foreground': '#F0F0FF',
        'editor.lineHighlightBackground': '#1E1E28',
        'editorCursor.foreground': '#7C3AED',
      },
    });

    monaco.editor.defineTheme('obsidian-light', {
      base: 'vs',
      inherit: true,
      rules: [{ token: 'custom-variable', foreground: '7C3AED', fontStyle: 'bold' }],
      colors: {
        'editor.background': '#FFFFFF',
        'editor.foreground': '#0F0F1A',
        'editor.lineHighlightBackground': '#EEEEF4',
        'editorCursor.foreground': '#7C3AED',
      },
    });
  };

  const handleCreateVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserPrompt.trim()) {
      toast.warning('User prompt content cannot be empty.');
      return;
    }

    setSaveLoading(true);
    try {
      const res = await fetch(`/api/prompts/${prompt.id}/versions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          systemPrompt: newSystemPrompt,
          userPrompt: newUserPrompt,
          commitMessage: newCommitMessage,
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to create new prompt version.');
      }

      toast.success('Successfully committed new version!');
      setIsCreateOpen(false);
      setNewCommitMessage('');
      router.refresh();
    } catch (err) {
      const error = err as Error;
      toast.error(error.message || 'Error saving new version.');
    } finally {
      setSaveLoading(false);
    }
  };

  const formatVersionContent = (ver: PromptVersion | undefined) => {
    if (!ver) return '';
    return `// =========================================================================\n// SYSTEM INSTRUCTIONS\n// =========================================================================\n${ver.systemPrompt || '/* No system instructions */'}\n\n// =========================================================================\n// USER PROMPT TEMPLATE\n// =========================================================================\n${ver.userPrompt}`;
  };

  const currentTheme = resolvedTheme === 'dark' ? 'obsidian-dark' : 'obsidian-light';

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-[var(--bg-base)]">
      {/* Top Header */}
      <div className="flex h-14 items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-surface)] px-6 shrink-0 select-none">
        <div className="flex items-center gap-3">
          <Button render={<Link href="/prompts" />} variant="ghost" size="icon" className="h-8 w-8 border border-[var(--border-default)] hover:bg-[var(--bg-overlay)]">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex flex-col">
            <h1 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
              {prompt.name}
            </h1>
            <span className="text-3xs font-semibold text-[var(--text-tertiary)] max-w-md truncate">
              {prompt.description || 'No description provided.'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Quick Info Tags */}
          <div className="hidden sm:flex items-center gap-1.5 mr-4">
            {prompt.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded bg-[var(--bg-overlay)] border border-[var(--border-subtle)] px-2 py-0.5 text-3xs font-bold text-[var(--text-secondary)] uppercase"
              >
                <Tag className="h-2.5 w-2.5 text-[var(--text-tertiary)]" />
                {tag}
              </span>
            ))}
          </div>

          <Button
            render={<Link href={`/playground?promptId=${prompt.id}`} />}
            variant="outline"
            size="sm"
            className="border-[var(--border-default)] hover:bg-[var(--bg-overlay)] hover:text-[var(--text-primary)]"
          >
            <Play className="mr-1.5 h-3.5 w-3.5 fill-current" />
            Open in Playground
          </Button>

          <Button
            onClick={() => setIsCreateOpen(true)}
            size="sm"
            className="bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white font-medium"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            New Version
          </Button>
        </div>
      </div>

      {/* Main split work area */}
      <div className="flex-1 flex min-h-0">
        {/* Left Side: Version History Timeline */}
        <div className="w-64 border-r border-[var(--border-default)] bg-[var(--bg-surface)] flex flex-col shrink-0 overflow-y-auto p-4 space-y-4 select-none scrollbar-thin">
          <h3 className="text-2xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] px-2">
            Version Revisions
          </h3>
          <div className="relative border-l border-[var(--border-default)] ml-4 pl-4 space-y-5">
            {versions.map((ver) => (
              <div key={ver.id} className="relative group">
                {/* Timeline node */}
                <span className="absolute -left-[21px] top-0 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-tertiary)] group-hover:border-[var(--accent-primary)] transition-colors">
                  <GitCommit className="h-2.5 w-2.5" />
                </span>
                
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-[var(--text-primary)]">
                      Version {ver.version}
                    </span>
                    <span className="text-3xs text-[var(--text-tertiary)] font-bold">
                      {new Date(ver.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-2xs text-[var(--text-secondary)] leading-snug line-clamp-2">
                    {ver.commitMessage || 'No commit message.'}
                  </p>
                  
                  {/* quick selectors for diff */}
                  <div className="flex gap-2 mt-1">
                    <button
                      onClick={() => setVersionAId(ver.id)}
                      className={cn(
                        'text-3xs font-bold px-1.5 py-0.5 rounded border transition-all',
                        versionAId === ver.id
                          ? 'bg-[var(--accent-subtle)] text-[var(--accent-electric)] border-[var(--accent-primary)]'
                          : 'bg-[var(--bg-overlay)] text-[var(--text-tertiary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                      )}
                    >
                      Compare Original (A)
                    </button>
                    <button
                      onClick={() => setVersionBId(ver.id)}
                      className={cn(
                        'text-3xs font-bold px-1.5 py-0.5 rounded border transition-all',
                        versionBId === ver.id
                          ? 'bg-[var(--accent-subtle)] text-[var(--accent-electric)] border-[var(--accent-primary)]'
                          : 'bg-[var(--bg-overlay)] text-[var(--text-tertiary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                      )}
                    >
                      Compare Modified (B)
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Side: Monaco Viewport */}
        <div className="flex-1 flex flex-col min-h-0 bg-[var(--bg-base)]">
          {/* Comparison controls */}
          <div className="flex h-10 items-center justify-between border-b border-[var(--border-subtle)] px-4 bg-[var(--bg-surface)] shrink-0 select-none">
            <span className="text-2xs font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
              {hasMultipleVersions ? 'Side-by-Side Diff Comparison' : 'Template Code View'}
            </span>
            {hasMultipleVersions && (
              <div className="flex items-center gap-3 text-3xs font-bold text-[var(--text-secondary)]">
                <span>Original A: <strong className="text-[var(--text-primary)]">V{selectedVersionA?.version}</strong></span>
                <span className="text-[var(--text-tertiary)]">→</span>
                <span>Modified B: <strong className="text-[var(--text-primary)]">V{selectedVersionB?.version}</strong></span>
              </div>
            )}
          </div>

          {/* Monaco Frame */}
          <div className="flex-1 min-h-0 relative">
            {hasMultipleVersions ? (
              <DiffEditor
                height="100%"
                language="prompttemplate"
                theme={currentTheme}
                original={formatVersionContent(selectedVersionA)}
                modified={formatVersionContent(selectedVersionB)}
                beforeMount={handleEditorBeforeMount}
                options={{
                  readOnly: true,
                  minimap: { enabled: false },
                  fontSize: 13,
                  fontFamily: 'var(--font-jetbrains-mono), monospace',
                  automaticLayout: true,
                  padding: { top: 12, bottom: 12 },
                }}
              />
            ) : (
              <Editor
                height="100%"
                language="prompttemplate"
                theme={currentTheme}
                value={formatVersionContent(versions[0])}
                beforeMount={handleEditorBeforeMount}
                options={{
                  readOnly: true,
                  minimap: { enabled: false },
                  fontSize: 13,
                  fontFamily: 'var(--font-jetbrains-mono), monospace',
                  automaticLayout: true,
                  padding: { top: 12, bottom: 12 },
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Creation Modal dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-2xl bg-[var(--bg-surface)] border-[var(--border-default)] rounded-xl shadow-modal">
          <form onSubmit={handleCreateVersion} className="space-y-4">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold text-[var(--text-primary)]">
                Commit New Prompt Version (V{versions.length + 1})
              </DialogTitle>
              <DialogDescription className="text-xs text-[var(--text-secondary)]">
                Save an incremental template update. Previous versions remain locked in historical records.
              </DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="commitMessage">Commit Message</Label>
                  <Input
                    id="commitMessage"
                    placeholder="e.g. Optimize tone and output limits"
                    value={newCommitMessage}
                    onChange={(e) => setNewCommitMessage(e.target.value)}
                    disabled={saveLoading}
                    className="focus-ring"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="newSystemPrompt">System instructions (optional)</Label>
                  <Textarea
                    id="newSystemPrompt"
                    placeholder="Enter instructions..."
                    value={newSystemPrompt}
                    onChange={(e) => setNewSystemPrompt(e.target.value)}
                    disabled={saveLoading}
                    className="h-28 resize-none focus-ring text-2xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="newUserPrompt">User Prompt Template</Label>
                <Textarea
                  id="newUserPrompt"
                  placeholder="Enter template..."
                  value={newUserPrompt}
                  onChange={(e) => setNewUserPrompt(e.target.value)}
                  disabled={saveLoading}
                  className="h-44 resize-none focus-ring text-2xs font-mono"
                  required
                />
              </div>
            </div>

            <DialogFooter className="border-t border-[var(--border-subtle)] pt-4 mt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateOpen(false)}
                disabled={saveLoading}
                className="border-[var(--border-default)] hover:bg-[var(--bg-overlay)] hover:text-[var(--text-primary)]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saveLoading}
                className="bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white font-medium"
              >
                {saveLoading ? 'Saving...' : 'Commit Version'}
                {!saveLoading && <Save className="ml-1.5 h-4 w-4" />}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
