import { create } from 'zustand';

interface ModelConfig {
  id: string;
  provider: string;
  model: string;
  enabled: boolean;
}

interface PlaygroundParams {
  temperature: number;
  maxTokens: number;
  topP: number;
  frequencyPenalty: number;
  presencePenalty: number;
  systemPrompt: string;
}

interface StreamState {
  modelId: string;
  isStreaming: boolean;
  output: string;
  error: string | null;
  latencyMs: number | null;
  promptTokens: number | null;
  completionTokens: number | null;
}

interface PlaygroundState {
  prompt: string;
  promptId: string | null;
  promptName: string | null;
  models: ModelConfig[];
  params: PlaygroundParams;
  streams: Record<string, StreamState>;
  isRunning: boolean;
  setPrompt: (prompt: string) => void;
  setPromptId: (promptId: string | null) => void;
  setPromptName: (promptName: string | null) => void;
  setModels: (models: ModelConfig[]) => void;
  toggleModel: (modelId: string) => void;
  setParams: (params: Partial<PlaygroundParams>) => void;
  setStream: (modelId: string, state: Partial<StreamState>) => void;
  clearStreams: () => void;
  setIsRunning: (running: boolean) => void;
  reset: () => void;
}

const defaultParams: PlaygroundParams = {
  temperature: 0.7,
  maxTokens: 1024,
  topP: 1,
  frequencyPenalty: 0,
  presencePenalty: 0,
  systemPrompt: '',
};

const defaultModels: ModelConfig[] = [
  { id: 'gpt-4o', provider: 'openai', model: 'gpt-4o', enabled: true },
  { id: 'claude-sonnet', provider: 'anthropic', model: 'claude-sonnet-4-20250514', enabled: false },
  { id: 'gemini-pro', provider: 'google', model: 'gemini-1.5-pro', enabled: false },
];

export const usePlaygroundStore = create<PlaygroundState>((set) => ({
  prompt: '',
  promptId: null,
  promptName: null,
  models: defaultModels,
  params: defaultParams,
  streams: {},
  isRunning: false,
  setPrompt: (prompt) => set({ prompt }),
  setPromptId: (promptId) => set({ promptId }),
  setPromptName: (promptName) => set({ promptName }),
  setModels: (models) => set({ models }),
  toggleModel: (modelId) => set((state) => ({
    models: state.models.map(m => m.id === modelId ? { ...m, enabled: !m.enabled } : m),
  })),
  setParams: (params) => set((state) => ({ params: { ...state.params, ...params } })),
  setStream: (modelId, streamState) => set((state) => ({
    streams: {
      ...state.streams,
      [modelId]: { ...({ modelId, isStreaming: false, output: '', error: null, latencyMs: null, promptTokens: null, completionTokens: null }), ...state.streams[modelId], ...streamState },
    },
  })),
  clearStreams: () => set({ streams: {} }),
  setIsRunning: (isRunning) => set({ isRunning }),
  reset: () => set({ prompt: '', promptId: null, promptName: null, streams: {}, isRunning: false, params: defaultParams }),
}));
