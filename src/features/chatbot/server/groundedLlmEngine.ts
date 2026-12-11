import 'server-only';
import {
  GeminiLlmProvider,
  QwenLlmProvider,
  SupabaseAiGatewayProvider,
} from '@/features/ai-operator/server/llm-provider';
import type { LlmProvider } from '@/features/ai-operator/types';
import { resolveGeminiRuntimeConfig } from '@/features/system-settings/server/integrationsResolver';
import {
  GEMINI_CHATBOT_RESPONSE_SCHEMA,
  type ChatbotEngine,
  type ChatbotRequest,
  type ChatbotResponse,
} from '../domain/chatbotContract';
import { applyPostGuardrails, buildGroundedPrompts } from './guardrails';
import { retrieveChatbotContext } from './retriever';

const DEFAULT_CHATBOT_TIMEOUT_MS = 12000;
// Include headroom for Gemini 2.5/3.5 Flash internal thinking tokens while prompt caps replyText length
const CHATBOT_MAX_OUTPUT_TOKENS = 2048;
const CHATBOT_TEMPERATURE = 0.1;

function resolveChatbotTimeoutMs(): number {
  const parsed = Number(process.env.CHATBOT_TIMEOUT_MS);
  return Number.isFinite(parsed) && parsed >= 3000 && parsed <= 30000
    ? parsed
    : DEFAULT_CHATBOT_TIMEOUT_MS;
}

async function resolveDedicatedChatbotLlmProvider(): Promise<LlmProvider> {
  const requested = (process.env.CHATBOT_LLM_PROVIDER || 'gemini').toLowerCase().trim();
  if (requested === 'qwen') {
    return new QwenLlmProvider();
  }

  const dedicatedKey = (process.env.CHATBOT_GEMINI_API_KEY || '').trim();
  const modelOverride = (process.env.CHATBOT_GEMINI_MODEL || '').trim() || undefined;
  const fallbackModelOverride =
    (process.env.CHATBOT_GEMINI_FALLBACK_MODEL || '').trim() || undefined;
  const timeoutMs = resolveChatbotTimeoutMs();

  // 1. Prefer isolated Public Chatbot key when configured (protects CMS quota)
  if (dedicatedKey) {
    return new GeminiLlmProvider({
      apiKeyOverride: dedicatedKey,
      modelOverride,
      fallbackModelOverride,
      timeoutMs,
    });
  }

  // 2. Fallback to CMS/env Gemini key when available
  const runtime = await resolveGeminiRuntimeConfig();
  if (runtime.apiKey) {
    return new GeminiLlmProvider({
      modelOverride,
      fallbackModelOverride,
      timeoutMs,
    });
  }

  // 3. Fallback to Supabase Edge Function `gemini-proxy` (production Vercel setups where
  //    GEMINI_API_KEY lives inside Supabase Edge Secrets rather than Vercel ENV)
  if (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL) {
    return new SupabaseAiGatewayProvider();
  }

  throw new Error('No Gemini API key or Supabase AI Gateway configured for Public Chatbot.');
}

/**
 * Primary production chatbot engine:
 * Hybrid Context Injection (1 Postgres retrieval pass + 1 structured LLM call)
 * protected by Closed-World prompt, Gemini responseSchema, citation check & brand guardrail.
 */
export class GroundedLlmChatbotEngine implements ChatbotEngine {
  public readonly name = 'grounded-llm';

  async reply(input: ChatbotRequest): Promise<ChatbotResponse> {
    const [context, provider] = await Promise.all([
      retrieveChatbotContext(input),
      resolveDedicatedChatbotLlmProvider(),
    ]);
    const { systemPrompt, userPrompt } = buildGroundedPrompts(input, context);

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
