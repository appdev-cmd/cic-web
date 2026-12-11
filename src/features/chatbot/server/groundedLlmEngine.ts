import 'server-only';
import {
  GeminiLlmProvider,
  QwenLlmProvider,
} from '@/features/ai-operator/server/llm-provider';
import type { LlmProvider } from '@/features/ai-operator/types';
import {
  GEMINI_CHATBOT_RESPONSE_SCHEMA,
  type ChatbotEngine,
  type ChatbotRequest,
  type ChatbotResponse,
} from '../domain/chatbotContract';
import { applyPostGuardrails, buildGroundedPrompts } from './guardrails';
import { retrieveChatbotContext } from './retriever';

const DEFAULT_CHATBOT_TIMEOUT_MS = 12000;
const CHATBOT_MAX_OUTPUT_TOKENS = 700;
const CHATBOT_TEMPERATURE = 0.1;

function resolveChatbotTimeoutMs(): number {
  const parsed = Number(process.env.CHATBOT_TIMEOUT_MS);
  return Number.isFinite(parsed) && parsed >= 3000 && parsed <= 30000
    ? parsed
    : DEFAULT_CHATBOT_TIMEOUT_MS;
}

function resolveDedicatedChatbotLlmProvider(): LlmProvider {
  const requested = (process.env.CHATBOT_LLM_PROVIDER || 'gemini').toLowerCase().trim();
  if (requested === 'qwen') {
    return new QwenLlmProvider();
  }

  // Isolate Public Chatbot API Key & Flash model from CMS AI Operator traffic
  return new GeminiLlmProvider({
    apiKeyOverride: (process.env.CHATBOT_GEMINI_API_KEY || '').trim() || undefined,
    modelOverride: (process.env.CHATBOT_GEMINI_MODEL || '').trim() || undefined,
    fallbackModelOverride: (process.env.CHATBOT_GEMINI_FALLBACK_MODEL || '').trim() || undefined,
    timeoutMs: resolveChatbotTimeoutMs(),
  });
}

/**
 * Primary production chatbot engine:
 * Hybrid Context Injection (1 Postgres retrieval pass + 1 structured LLM call)
 * protected by Closed-World prompt, Gemini responseSchema, citation check & brand guardrail.
 */
export class GroundedLlmChatbotEngine implements ChatbotEngine {
  public readonly name = 'grounded-llm';

  async reply(input: ChatbotRequest): Promise<ChatbotResponse> {
    const context = await retrieveChatbotContext(input);
    const { systemPrompt, userPrompt } = buildGroundedPrompts(input, context);
    const provider = resolveDedicatedChatbotLlmProvider();

    const raw = await provider.generateStructured<unknown>({
      systemPrompt,
      userPrompt,
      jsonSchema: GEMINI_CHATBOT_RESPONSE_SCHEMA,
      temperature: CHATBOT_TEMPERATURE,
      maxTokens: CHATBOT_MAX_OUTPUT_TOKENS,
      allowStubFallback: false,
    });

    return applyPostGuardrails(raw, context, 'grounded_ai');
  }
}
