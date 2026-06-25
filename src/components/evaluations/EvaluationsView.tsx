/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import * as React from 'react';
import { EvaluationDashboard } from './EvaluationDashboard';
import { SuiteDetailView } from './SuiteDetailView';

interface PromptVersion {
  id: string;
  promptId: string;
  version: number;
  systemPrompt: string | null;
  userPrompt: string;
}

interface Prompt {
  id: string;
  name: string;
  versions: PromptVersion[];
}

interface Suite {
  id: string;
  name: string;
  description: string | null;
  datasetRows: any;
  judges: any;
  runs: any[];
}

interface EvaluationsViewProps {
  initialSuites: Suite[];
  prompts: Prompt[];
  workspaceId: string;
}

export function EvaluationsView({ initialSuites, prompts, workspaceId }: EvaluationsViewProps) {
  const [selectedSuite, setSelectedSuite] = React.useState<Suite | null>(null);

  if (selectedSuite) {
    return (
      <SuiteDetailView
        suite={selectedSuite}
        prompts={prompts}
        onBack={() => setSelectedSuite(null)}
      />
    );
  }

  return (
    <EvaluationDashboard
      initialSuites={initialSuites}
      prompts={prompts}
      workspaceId={workspaceId}
      onSelectSuite={setSelectedSuite}
    />
  );
}
