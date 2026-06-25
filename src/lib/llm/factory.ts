import { createOpenAI } from '@ai-sdk/openai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { LLMProviderEnum } from '@prisma/client';

export function getLanguageModel(provider: LLMProviderEnum, model: string) {
  // Read keys or fall back to dummy strings to prevent crashing during build/mock testing
  const openAiKey = process.env.OPENAI_API_KEY || 'mock-openai-key';
  const anthropicKey = process.env.ANTHROPIC_API_KEY || 'mock-anthropic-key';
  const googleKey = process.env.GEMINI_API_KEY || 'mock-google-key';
  const groqKey = process.env.GROQ_API_KEY || 'mock-groq-key';
  const togetherKey = process.env.TOGETHER_API_KEY || 'mock-together-key';

  switch (provider) {
    case LLMProviderEnum.OPENAI:
      return createOpenAI({
        apiKey: openAiKey,
      })(model);

    case LLMProviderEnum.ANTHROPIC:
      return createAnthropic({
        apiKey: anthropicKey,
      })(model);

    case LLMProviderEnum.GOOGLE:
      // Google Gemini supports OpenAI-compatible REST endpoints
      return createOpenAI({
        baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
        apiKey: googleKey,
      })(model);

    case LLMProviderEnum.GROQ:
      return createOpenAI({
        baseURL: 'https://api.groq.com/openai/v1',
        apiKey: groqKey,
      })(model);

    case LLMProviderEnum.TOGETHER:
      return createOpenAI({
        baseURL: 'https://api.together.xyz/v1',
        apiKey: togetherKey,
      })(model);

    case LLMProviderEnum.OLLAMA:
      return createOpenAI({
        baseURL: process.env.OLLAMA_BASE_URL || 'http://localhost:11434/v1',
        apiKey: 'ollama', // Ollama bypasses key authentication
      })(model);

    default:
      // Fallback default OpenAI initialization
      return createOpenAI({
        apiKey: openAiKey,
      })(model);
  }
}
