'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface PromptCreationDialogProps {
  workspaceId: string;
}

export function PromptCreationDialog({ workspaceId }: PromptCreationDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [userPrompt, setUserPrompt] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !userPrompt.trim()) {
      toast.warning('Name and User Prompt Template are required.');
      return;
    }

    setLoading(true);

    // Format tags from comma/space separated input
    const tags = tagsInput
      .split(/[\s,]+/)
      .map((tag) => tag.trim().toLowerCase())
      .filter((tag) => tag.length > 0);

    try {
      const res = await fetch('/api/prompts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          description,
          tags,
          userPrompt,
          systemPrompt,
          workspaceId,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to create prompt template.');
      }

      toast.success('Prompt template successfully created!');
      setOpen(false);
      
      // Reset form fields
      setName('');
      setDescription('');
      setTagsInput('');
      setUserPrompt('');
      setSystemPrompt('');

      // Refresh data on Server Component parent
      router.refresh();
    } catch (err) {
      const error = err as Error;
      toast.error(error.message || 'An error occurred while creating prompt.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button className="bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white font-medium shadow-glow-accent select-none" />}>
        <Plus className="mr-1.5 h-4 w-4" />
        Create Prompt
      </DialogTrigger>

      <DialogContent className="max-w-2xl bg-[var(--bg-surface)] border-[var(--border-default)] rounded-xl shadow-modal">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-[var(--text-primary)]">
              Create Prompt Template
            </DialogTitle>
            <DialogDescription className="text-xs text-[var(--text-secondary)]">
              Define the default configuration and prompt instructions for version 1.
            </DialogDescription>
          </DialogHeader>

          {/* Form Content */}
          <div className="grid grid-cols-2 gap-4">
            {/* Left side: Metadata */}
            <div className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="name">Template Name</Label>
                <Input
                  id="name"
                  placeholder="e.g. Chat Summarizer"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={loading}
                  className="focus-ring"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Short details about this template..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={loading}
                  className="h-20 resize-none focus-ring"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="tags">Tags (separated by spaces/commas)</Label>
                <Input
                  id="tags"
                  placeholder="production, extract, v1"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  disabled={loading}
                  className="focus-ring"
                />
              </div>
            </div>

            {/* Right side: Initial Prompts */}
            <div className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="systemPrompt">System instructions (optional)</Label>
                <Textarea
                  id="systemPrompt"
                  placeholder="You are a helpful assistant..."
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  disabled={loading}
                  className="h-16 resize-none focus-ring text-2xs"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="userPrompt">User Prompt Template</Label>
                <Textarea
                  id="userPrompt"
                  placeholder="Summarize this text: {{text}}"
                  value={userPrompt}
                  onChange={(e) => setUserPrompt(e.target.value)}
                  disabled={loading}
                  className="h-28 resize-none focus-ring text-2xs font-mono"
                  required
                />
              </div>
            </div>
          </div>

          <DialogFooter className="border-t border-[var(--border-subtle)] pt-4 mt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
              className="border-[var(--border-default)] hover:bg-[var(--bg-overlay)] hover:text-[var(--text-primary)]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white font-medium"
            >
              {loading ? 'Creating...' : 'Create Template'}
              {!loading && <ArrowRight className="ml-1.5 h-4 w-4" />}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
