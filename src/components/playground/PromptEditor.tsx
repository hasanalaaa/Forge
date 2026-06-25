'use client';

import dynamic from 'next/dynamic';
import { usePlaygroundStore } from '@/stores/playgroundStore';
import { useTheme } from '@/hooks/useTheme';
import type { Monaco } from '@monaco-editor/react';

// Dynamically import Monaco Editor to avoid SSR / window errors
const Editor = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[var(--bg-surface)] text-xs text-[var(--text-tertiary)] animate-pulse">
      Loading Monaco Editor...
    </div>
  ),
});

export function PromptEditor() {
  const { prompt, setPrompt } = usePlaygroundStore();
  const { resolvedTheme } = useTheme();

  const handleEditorBeforeMount = (monaco: Monaco) => {
    // 1. Register custom prompt template language
    monaco.languages.register({ id: 'prompttemplate' });
    monaco.languages.setMonarchTokensProvider('prompttemplate', {
      tokenizer: {
        root: [
          // Match double curly brace variables e.g. {{variable}}
          [/\{\{[a-zA-Z0-9_\- ]+\}\}/, 'custom-variable'],
        ],
      },
    });

    // 2. Define custom dark theme matching "Obsidian Intelligence"
    monaco.editor.defineTheme('obsidian-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'custom-variable', foreground: 'A78BFA', fontStyle: 'bold' }, // --accent-electric
      ],
      colors: {
        'editor.background': '#111118', // --bg-surface
        'editor.foreground': '#F0F0FF', // --text-primary
        'editor.lineHighlightBackground': '#1E1E28', // --bg-overlay
        'editorCursor.foreground': '#7C3AED', // --accent-primary
        'editorLineNumber.foreground': '#5A5A7A', // --text-tertiary
        'editorLineNumber.activeForeground': '#A78BFA', // --accent-electric
      },
    });

    // 3. Define custom light theme
    monaco.editor.defineTheme('obsidian-light', {
      base: 'vs',
      inherit: true,
      rules: [
        { token: 'custom-variable', foreground: '7C3AED', fontStyle: 'bold' },
      ],
      colors: {
        'editor.background': '#FFFFFF', // --bg-surface
        'editor.foreground': '#0F0F1A', // --text-primary
        'editor.lineHighlightBackground': '#EEEEF4', // --bg-overlay
        'editorCursor.foreground': '#7C3AED',
        'editorLineNumber.foreground': '#8888A8',
        'editorLineNumber.activeForeground': '#7C3AED',
      },
    });
  };

  const handleEditorChange = (value: string | undefined) => {
    setPrompt(value ?? '');
  };

  const currentTheme = resolvedTheme === 'dark' ? 'obsidian-dark' : 'obsidian-light';

  return (
    <div className="relative flex flex-col flex-1 h-full min-h-0 bg-[var(--bg-surface)]">
      {/* Editor bar header */}
      <div className="flex h-9 items-center justify-between border-b border-[var(--border-subtle)] px-4 bg-[var(--bg-surface)] select-none">
        <span className="text-2xs font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
          Prompt Template Input
        </span>
        <div className="flex items-center gap-2 text-3xs text-[var(--text-tertiary)] font-bold bg-[var(--bg-overlay)] px-2 py-0.5 rounded border border-[var(--border-subtle)]">
          <span>Variables:</span>
          <span className="text-[var(--accent-electric)]">{"{{variable_name}}"}</span>
        </div>
      </div>

      {/* Editor viewport */}
      <div className="flex-1 min-h-0 relative">
        <Editor
          height="100%"
          language="prompttemplate"
          theme={currentTheme}
          value={prompt}
          onChange={handleEditorChange}
          beforeMount={handleEditorBeforeMount}
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            fontFamily: 'var(--font-jetbrains-mono), monospace',
            lineNumbers: 'on',
            roundedSelection: true,
            scrollBeyondLastLine: false,
            readOnly: false,
            automaticLayout: true,
            padding: { top: 12, bottom: 12 },
          }}
        />
      </div>
    </div>
  );
}
