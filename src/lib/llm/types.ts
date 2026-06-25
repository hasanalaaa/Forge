import { LLMProviderEnum } from '@prisma/client';

export interface LLMParams {
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  frequencyPenalty?: number;
  presencePenalty?: number;
  systemPrompt?: string;
}

export interface LLMRequest {
  provider: LLMProviderEnum;
  model: string;
  prompt: string;
  params: LLMParams;
  workspaceId: string;
  promptId?: string;
  promptVersionId?: string;
}

export interface LLMResponseMetrics {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  latencyMs: number;
  estimatedCost: number;
  responseText: string;
}

// Cost structure per million tokens for supported models
export interface ModelCostRate {
  inputCostPerMillion: number;
  outputCostPerMillion: number;
}

export const modelCostRates: Record<string, ModelCostRate> = {
  // OpenAI
  'gpt-4o': { inputCostPerMillion: 2.50, outputCostPerMillion: 10.00 },
  'gpt-4o-mini': { inputCostPerMillion: 0.150, outputCostPerMillion: 0.600 },
  // Anthropic
  'claude-3-5-sonnet-20241022': { inputCostPerMillion: 3.00, outputCostPerMillion: 15.00 },
  'claude-3-5-haiku-20241022': { inputCostPerMillion: 0.80, outputCostPerMillion: 4.00 },
  // Google
  'gemini-1.5-pro': { inputCostPerMillion: 1.25, outputCostPerMillion: 5.00 },
  'gemini-1.5-flash': { inputCostPerMillion: 0.075, outputCostPerMillion: 0.30 },
  // Others / Default Fallbacks
  'default': { inputCostPerMillion: 1.00, outputCostPerMillion: 1.00 }
};

export function calculateCost(model: string, inputTokens: number, outputTokens: number): number {
  const rate = modelCostRates[model] ?? modelCostRates.default!;
  const inputCost = (inputTokens / 1_000_000) * rate.inputCostPerMillion;
  const outputCost = (outputTokens / 1_000_000) * rate.outputCostPerMillion;
  return Number((inputCost + outputCost).toFixed(6));
}
