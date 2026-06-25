'use client';

import { Suspense, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { usePlaygroundStore } from '@/stores/playgroundStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { ModelSelector } from '@/components/playground/ModelSelector';
import { ParameterSidebar } from '@/components/playground/ParameterSidebar';
import { PromptEditor } from '@/components/playground/PromptEditor';
import { RunPanels } from '@/components/playground/RunPanels';
import { PromptOptimizer } from '@/components/playground/PromptOptimizer';
import { Button } from '@/components/ui/button';
import { Play, Square, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

function PlaygroundContent() {
  const {
    prompt,
    setPrompt,
    promptId,
    setPromptId,
    setPromptName,
    models,
    params,
    setParams,
    isRunning,
    setIsRunning,
    setStream,
    clearStreams,
    reset,
  } = usePlaygroundStore();

  const { activeWorkspace } = useWorkspaceStore();
  const searchParams = useSearchParams();
  const promptIdParam = searchParams.get('promptId');

  // Keep track of active fetch AbortControllers to cancel on Stop
  const abortControllersRef = useRef<Record<string, AbortController>>({});

  // Preload prompt template if query param is set
  useEffect(() => {
    if (!promptIdParam || promptIdParam === promptId) return;

    const loadPrompt = async () => {
      try {
        const response = await fetch(`/api/prompts/${promptIdParam}`);
        if (response.ok) {
          const data = await response.json();
          setPromptId(data.id);
          setPromptName(data.name);
          const latestVer = data.versions[0];
          if (latestVer) {
            setPrompt(latestVer.userPrompt);
            setParams({ systemPrompt: latestVer.systemPrompt || '' });
            toast.success(`Loaded prompt "${data.name}" into playground.`);
          }
        }
      } catch (err) {
        console.error('Failed to preload prompt template:', err);
      }
    };

    if (activeWorkspace) {
      loadPrompt();
    }
  }, [promptIdParam, promptId, activeWorkspace, setPromptId, setPromptName, setPrompt, setParams]);

  const handleRun = async () => {
    const enabledModels = models.filter((m) => m.enabled);

    if (!prompt.trim()) {
      toast.warning('Please enter a prompt template first.');
      return;
    }

    if (enabledModels.length === 0) {
      toast.warning('Please select at least one model to compare.');
      return;
    }

    if (!activeWorkspace) {
      toast.error('No active workspace selected.');
      return;
    }

    setIsRunning(true);
    clearStreams();

    // Start execution for each enabled model concurrently
    enabledModels.forEach(async (model) => {
      const controller = new AbortController();
      abortControllersRef.current[model.id] = controller;

      const startTime = Date.now();
      setStream(model.id, {
        isStreaming: true,
        output: '',
        error: null,
        latencyMs: null,
        promptTokens: null,
        completionTokens: null,
      });

      try {
        const response = await fetch('/api/llm/stream/route', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            provider: model.provider.toUpperCase(),
            model: model.model,
            prompt,
            params,
            workspaceId: activeWorkspace.id,
            // Include promptId if available to track traces back to database relations
            promptId: promptId || undefined,
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.error || `HTTP error ${response.status}`);
        }

        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        let accumulatedText = '';

        if (!reader) {
          throw new Error('Response stream reader is not available.');
        }

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          accumulatedText += chunk;

          // Estimate output tokens on the fly
          const estimatedPromptTokens = Math.ceil((prompt.length + (params.systemPrompt?.length || 0)) / 4);
          const estimatedCompletionTokens = Math.ceil(accumulatedText.length / 4);

          setStream(model.id, {
            output: accumulatedText,
            promptTokens: estimatedPromptTokens,
            completionTokens: estimatedCompletionTokens,
          });
        }

        // Complete stream
        setStream(model.id, {
          isStreaming: false,
          latencyMs: Date.now() - startTime,
        });
      } catch (err) {
        const error = err as { name?: string; message?: string };
        if (error.name === 'AbortError') {
          setStream(model.id, {
            isStreaming: false,
            error: 'Execution cancelled by user.',
            latencyMs: Date.now() - startTime,
          });
        } else {
          setStream(model.id, {
            isStreaming: false,
            error: error.message || 'Failed to fetch model stream.',
          });
        }
      } finally {
        delete abortControllersRef.current[model.id];
        
        // If all active requests are done, stop running spinner
        const activeRequestsCount = Object.keys(abortControllersRef.current).length;
        if (activeRequestsCount === 0) {
          setIsRunning(false);
        }
      }
    });
  };

  const handleStop = () => {
    // Abort all active fetch streams
    Object.entries(abortControllersRef.current).forEach(([modelId, controller]) => {
      controller.abort();
      console.log(`Aborted fetch stream for model: ${modelId}`);
    });
    abortControllersRef.current = {};
    setIsRunning(false);
    toast.info('Execution stopped.');
  };

  const handleReset = () => {
    handleStop();
    reset();
    toast.success('Workspace reset.');
  };

  return (
    <div className="flex h-[calc(100vh-var(--topnav-height))] w-full overflow-hidden bg-[var(--bg-base)] text-[var(--text-primary)]">
      {/* Left Workspace Pane */}
      <div className="flex flex-col flex-1 min-w-0 h-full">
        {/* Playground header bar */}
        <div className="flex h-14 items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-surface)] px-6 select-none shrink-0">
          <div className="flex items-center gap-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Playground Console
            </h2>
            <ModelSelector />
          </div>

          <div className="flex items-center gap-2">
            <PromptOptimizer />

            <Button
              onClick={handleReset}
              variant="outline"
              disabled={isRunning}
              size="sm"
              className="border-[var(--border-default)] hover:bg-[var(--bg-overlay)] hover:text-[var(--text-primary)]"
            >
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              Reset
            </Button>

            {isRunning ? (
              <Button
                onClick={handleStop}
                variant="destructive"
                size="sm"
                className="bg-[var(--destructive)] hover:bg-red-600 text-white font-medium"
              >
                <Square className="mr-1.5 h-3.5 w-3.5 fill-current" />
                Stop Execution
              </Button>
            ) : (
              <Button
                onClick={handleRun}
                size="sm"
                className="bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white font-medium shadow-glow-accent"
              >
                <Play className="mr-1.5 h-3.5 w-3.5 fill-current" />
                Run Prompts
              </Button>
            )}
          </div>
        </div>

        {/* Dynamic vertical split editor & outputs */}
        <div className="flex-1 flex flex-col min-h-0">
          <div className="h-[45%] shrink-0">
            <PromptEditor />
          </div>
          <div className="flex-1 min-h-0">
            <RunPanels />
          </div>
        </div>
      </div>

      {/* Parameters panel on Right */}
      <ParameterSidebar />
    </div>
  );
}

export default function PlaygroundPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full w-full items-center justify-center bg-[var(--bg-base)] text-xs text-[var(--text-tertiary)] select-none">
          Loading Playground Workspace...
        </div>
      }
    >
      <PlaygroundContent />
    </Suspense>
  );
}
