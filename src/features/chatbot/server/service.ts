import 'server-only';
import type { ChatbotRequest, ChatbotResponse } from '../domain/chatbotContract';
import { resolveChatbotEngine, RuleFallbackChatbotEngine } from './engine';
import { runPreGuardrails } from './guardrails';

/**
 * Single server entry point for public chatbot requests:
 * 1. Runs fast pre-guardrails (prompt injection / out-of-scope).
 * 2. Executes the configured engine (Grounded LLM / External API / Rule Fallback).
 * 3. Guarantees graceful degradation to deterministic rule fallback on upstream error.
 */
export async function handlePublicChatRequest(input: ChatbotRequest): Promise<ChatbotResponse> {
  const blockedResponse = runPreGuardrails(input);
  if (blockedResponse) {
    return blockedResponse;
  }

  const engine = resolveChatbotEngine();
  if (engine.name === 'rule-fallback') {
    return engine.reply(input);
  }

  try {
    return await engine.reply(input);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`[Chatbot] Primary engine (${engine.name}) failed (${message.slice(0, 160)}). Falling back to rule engine.`);
    const fallback = new RuleFallbackChatbotEngine();
    return fallback.reply(input);
  }
}
