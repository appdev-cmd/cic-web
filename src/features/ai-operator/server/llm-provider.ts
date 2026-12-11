import 'server-only';
import type { LlmProvider, LlmGenerateOptions } from '../types';
import { resolveGeminiRuntimeConfig } from '@/features/system-settings/server/integrationsResolver';
import { redactSensitiveText } from '@/server/crypto/redact';

/**
 * Strips leading/trailing Markdown code fences (e.g. ```json ... ``` or ```html ... ```)
 * that LLMs occasionally emit even when MIME/instructions request raw output.
 */
function stripCodeFence(rawText: string): string {
  const cleaned = rawText.replace(/^\uFEFF/, '').trim();
  const fencedMatch = cleaned.match(/^```(?:[a-zA-Z0-9_-]+)?\s*\n?([\s\S]*?)\n?```$/);
  return fencedMatch ? fencedMatch[1].trim() : cleaned;
}

/**
 * Parses LLM structured JSON output defensively: removes BOM/fences first, then
 * falls back to extracting the outermost `{...}` JSON slice if prose wrapped it.
 */
function parseStructuredJson<T>(rawText: string, providerLabel: string): T {
  const unwrapped = stripCodeFence(rawText);
  try {
    return JSON.parse(unwrapped) as T;
  } catch (directError) {
    const firstBrace = unwrapped.indexOf('{');
    const lastBrace = unwrapped.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(unwrapped.slice(firstBrace, lastBrace + 1)) as T;
      } catch {
        // Ignore slice parse failure and surface the primary parse diagnostic below.
      }
    }
    const detail = directError instanceof Error ? directError.message : String(directError);
    throw new Error(`${providerLabel} returned invalid JSON (len=${rawText.length}): ${detail}`);
  }
}

/**
 * Production Qwen 30B Provider using self-hosted endpoint.
 * Configured dynamically via environment variables.
 */
export class QwenLlmProvider implements LlmProvider {
  public readonly name = 'qwen-30b-self-hosted';

  private readonly apiUrl: string;
  private readonly apiKey: string;
  private readonly modelName: string;
  private readonly timeoutMs: number;

  constructor() {
    this.apiUrl = (process.env.AI_OPERATOR_API_URL || '').trim();
    this.apiKey = (process.env.AI_OPERATOR_API_KEY || '').trim();
    this.modelName = (process.env.AI_OPERATOR_MODEL || 'qwen-30b').trim();
    const timeoutParsed = Number(process.env.AI_OPERATOR_TIMEOUT_MS);
    this.timeoutMs = Number.isFinite(timeoutParsed) && timeoutParsed > 0 ? timeoutParsed : 60000;
  }

  private async request<T>(options: LlmGenerateOptions): Promise<T> {
    if (!this.apiUrl) {
      throw new Error('AI_OPERATOR_API_URL is not configured. Unable to connect to Qwen 30B.');
    }

    const isText = options.responseFormat === 'text';
    const payload: Record<string, unknown> = {
      model: this.modelName,
      temperature: options.temperature ?? 0.2,
      messages: [
        { role: 'system', content: options.systemPrompt },
        { role: 'user', content: options.userPrompt },
      ],
    };
    if (!isText) {
      payload.response_format = { type: 'json_object' };
    }
    if (options.maxTokens) {
      payload.max_tokens = options.maxTokens;
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (this.apiKey) {
      headers.Authorization = `Bearer ${this.apiKey}`;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const endpoint = this.apiUrl.endsWith('/') ? `${this.apiUrl}chat/completions` : `${this.apiUrl}/chat/completions`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        throw new Error(`Qwen 30B error (${response.status}): ${errorText.substring(0, 300)}`);
      }

      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content;
      if (!content) {
        throw new Error('Qwen 30B returned empty content response.');
      }

      return isText
        ? (stripCodeFence(String(content)) as unknown as T)
        : parseStructuredJson<T>(String(content), 'Qwen 30B');
    } catch (err: unknown) {
      const errorMsg = err instanceof Error && err.name === 'AbortError'
        ? `Qwen 30B request timed out after ${this.timeoutMs / 1000}s`
        : err instanceof Error ? err.message : String(err);

      if (options.allowStubFallback === false) {
        throw new Error(`Không thể kết nối dịch vụ AI (${errorMsg}).`);
      }

      console.warn(`[AI-Operator] Qwen 30B endpoint unavailable (${errorMsg}). Falling back to deterministic grounded provider...`);
      const fallback = new DevStubLlmProvider();
      return isText
        ? ((await fallback.generateText(options)) as unknown as T)
        : fallback.generateStructured<T>(options);
    } finally {
      clearTimeout(timer);
    }
  }

  async generateStructured<T>(options: LlmGenerateOptions): Promise<T> {
    return this.request<T>({ ...options, responseFormat: 'json' });
  }

  async generateText(options: LlmGenerateOptions): Promise<string> {
    return this.request<string>({ ...options, responseFormat: 'text' });
  }
}

/**
 * Deterministic Dev / Contract Testing Provider.
 * Used when AI_PROVIDER=dev or non-critical offline fallbacks.
 */
export class DevStubLlmProvider implements LlmProvider {
  public readonly name = 'dev-stub-provider';

  async generateText(options: LlmGenerateOptions): Promise<string> {
    await new Promise((resolve) => setTimeout(resolve, 250));
    return options.userPrompt;
  }

  async generateStructured<T>(options: LlmGenerateOptions): Promise<T> {
    await new Promise((resolve) => setTimeout(resolve, 400));

    try {
      const parsedPrompt = JSON.parse(options.userPrompt);
      if (parsedPrompt && typeof parsedPrompt === 'object' && 'fieldsToTranslate' in parsedPrompt) {
        return { translations: { ...parsedPrompt.fieldsToTranslate } } as unknown as T;
      }

      const rawInput = String(parsedPrompt.input || '').trim();
      const availableBrands: Array<{ id: number; name: string }> = parsedPrompt.taxonomy?.brands || [];
      const availableCategories: Array<{ id: number; name: string }> = parsedPrompt.taxonomy?.categories || [];

      const matchedBrand = availableBrands.find((b) =>
        rawInput.toLowerCase().includes(b.name.toLowerCase())
      ) || null;

      const title = rawInput.split('\n')[0].replace(/[#*]/g, '').trim() || 'Sản phẩm mới';

      const slug = title
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[đĐ]/g, 'd')
        .replace(/[^a-z0-9 -]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-+|-+$/g, '');

      const skuMatch = rawInput.match(/\b(?:SKU|Code|Mã)[:\s]+([A-Za-z0-9-_]+)/i);
      const code = skuMatch ? skuMatch[1] : '';

      const summary = rawInput.length > title.length + 10
        ? rawInput.substring(title.length).trim().replace(/\n+/g, ' ').substring(0, 200)
        : `Giải pháp phần mềm kỹ thuật ${title} chính hãng, phục vụ công tác thiết kế và phân tích chuyên nghiệp.`;

      const responsePayload = {
        name: title,
        alias: slug,
        code,
        manufactoryId: matchedBrand ? matchedBrand.id : null,
        categoryIds: availableCategories.length > 0 ? [availableCategories[0].id] : [],
        applicationIds: [],
        typeId: null,
        summary,
        description: `<p>${summary}</p><p>Liên hệ Trung tâm Công nghệ Thông tin và Tư vấn Xây dựng (CIC) để nhận tư vấn kỹ thuật và chuyển giao công nghệ.</p>`,
        feature_details: '',
        tags: [matchedBrand?.name, 'Phần mềm kỹ thuật', 'Bản quyền CIC'].filter(Boolean) as string[],
        seo_title: `${title} — Bản quyền chính hãng CIC`,
        seo_description: `${summary.substring(0, 150)}... Nhận tư vấn và báo giá tại CIC.`,
        seo_keyword: `${title}, bản quyền ${title}, giải pháp kỹ thuật, CIC`,
        relatedProductIds: [],
        teamview: true,
      };

      return responsePayload as unknown as T;
    } catch {
      const text = options.userPrompt;
      if (text.includes('seo_title') || text.includes('chuyên gia SEO')) {
        const nameMatch = text.match(/Tên:\s*"([^"]+)"/);
        const name = nameMatch ? nameMatch[1] : 'Sản phẩm';
        return {
          seo_title: `${name} — Giải pháp bản quyền chính hãng CIC`.substring(0, 65),
          seo_description: `Thông tin giải pháp ${name} chính hãng tại CIC. Hỗ trợ kỹ thuật chuyên sâu, chuyển giao công nghệ và chính sách giá tối ưu cho doanh nghiệp.`.substring(0, 160),
          seo_keyword: `${name}, phần mềm xây dựng, bản quyền ${name}, giải pháp CIC`,
        } as unknown as T;
      }

      if (text.includes('Dịch và bản địa hóa')) {
        const nameMatch = text.match(/Tên gốc:\s*"([^"]+)"/);
        const name = nameMatch ? nameMatch[1] : 'Product';
        return {
          name: `${name} (Official)`,
          summary: `Official software solution ${name} distributed by CIC Technology and Consulting Center.`,
          description: `<p>Official software solution ${name} distributed by CIC Technology and Consulting Center. Contact CIC for technical consultation and licensing.</p>`,
          seo_title: `${name} — Genuine Software Solutions | CIC`,
          seo_description: `Discover official software ${name} at CIC. Enterprise licensing and expert technical consulting.`,
        } as unknown as T;
      }

      return {
        name: 'Sản phẩm mới',
        alias: 'san-pham-moi',
        code: '',
        manufactoryId: null,
        categoryIds: [],
        summary: '',
        description: '',
        feature_details: '',
        tags: [],
        seo_title: '',
        seo_description: '',
        seo_keyword: '',
        relatedProductIds: [],
        teamview: true,
      } as unknown as T;
    }
  }
}

/**
 * Optional runtime overrides for specialized consumers (e.g. Public Chatbot)
 * so they can isolate API keys, models, and timeout budgets from CMS AI Operator.
 */
export interface GeminiLlmProviderOptions {
  apiKeyOverride?: string;
  modelOverride?: string;
  fallbackModelOverride?: string;
  timeoutMs?: number;
}

/**
 * Production Google Gemini Provider using Generative Language REST API.
 * Supports both structured JSON mode and plain/HTML text output with fallback model retry.
 */
export class GeminiLlmProvider implements LlmProvider {
  public readonly name = 'gemini-flash';

  private readonly timeoutMs: number;
  private readonly apiKeyOverride: string;
  private readonly modelOverride: string;
  private readonly fallbackModelOverride: string;

  constructor(options?: GeminiLlmProviderOptions) {
    const timeoutParsed = Number(options?.timeoutMs ?? process.env.AI_OPERATOR_TIMEOUT_MS);
    this.timeoutMs = Number.isFinite(timeoutParsed) && timeoutParsed > 0 ? timeoutParsed : 55000;
    this.apiKeyOverride = (options?.apiKeyOverride || '').trim();
    this.modelOverride = (options?.modelOverride || '').trim();
    this.fallbackModelOverride = (options?.fallbackModelOverride || '').trim();
  }

  private async callGeminiApi<T>(
    model: string,
    apiKey: string,
    options: LlmGenerateOptions
  ): Promise<T> {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const isText = options.responseFormat === 'text';

    const generationConfig: Record<string, unknown> = {
      temperature: options.temperature ?? 0.2,
      maxOutputTokens: options.maxTokens ?? 32768,
    };
    if (!isText) {
      generationConfig.responseMimeType = 'application/json';
      if (options.jsonSchema) {
        generationConfig.responseSchema = options.jsonSchema;
      }
    }

    const body: Record<string, unknown> = {
      contents: [
        {
          role: 'user',
          parts: [{ text: options.userPrompt }],
        },
      ],
      generationConfig,
    };

    if (options.systemPrompt) {
      body.systemInstruction = {
        parts: [{ text: options.systemPrompt }],
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        throw new Error(`Gemini (${model}) returned HTTP ${response.status}: ${errorText.substring(0, 300)}`);
      }

      const data = await response.json();
      const candidate = data?.candidates?.[0];
      const textContent = candidate?.content?.parts?.[0]?.text;
      if (!textContent) {
        throw new Error(`Gemini (${model}) returned empty candidates.`);
      }

      if (isText) {
        return stripCodeFence(String(textContent)) as unknown as T;
      }

      try {
        return parseStructuredJson<T>(String(textContent), `Gemini (${model})`);
      } catch (parseErr) {
        if (candidate?.finishReason === 'MAX_TOKENS') {
          throw new Error(`Gemini (${model}) output exceeded MAX_TOKENS (${String(textContent).length} chars).`);
        }
        throw parseErr;
      }
    } finally {
      clearTimeout(timer);
    }
  }

  private async generateWithFallback<T>(options: LlmGenerateOptions): Promise<T> {
    const runtime = await resolveGeminiRuntimeConfig();
    const apiKey = this.apiKeyOverride || runtime.apiKey;
    const primaryModel = this.modelOverride || runtime.model;
    const fallbackModel = this.fallbackModelOverride || runtime.fallbackModel;

    if (!apiKey) {
      throw new Error('GEMINI_API_KEY chưa được cấu hình trong CMS Settings hoặc biến môi trường.');
    }

    let lastError: unknown;
    try {
      return await this.callGeminiApi<T>(primaryModel, apiKey, options);
    } catch (primaryErr: unknown) {
      lastError = primaryErr;
      const errMsg = redactSensitiveText(
        primaryErr instanceof Error ? primaryErr.message : String(primaryErr),
        [apiKey]
      );
      console.warn(`[AI-Operator] Gemini primary model (${primaryModel}) failed: ${errMsg}. Trying fallback model (${fallbackModel})...`);

      if (fallbackModel && fallbackModel !== primaryModel) {
        try {
          return await this.callGeminiApi<T>(fallbackModel, apiKey, options);
        } catch (fallbackErr: unknown) {
          lastError = fallbackErr;
          const fbMsg = redactSensitiveText(
            fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr),
            [apiKey]
          );
          console.warn(`[AI-Operator] Gemini fallback model (${fallbackModel}) also failed: ${fbMsg}.`);
        }
      }

      if (options.allowStubFallback === false) {
        const detail = redactSensitiveText(
          lastError instanceof Error ? lastError.message : String(lastError),
          [apiKey]
        );
        throw new Error(`Dịch vụ AI tạm thời không phản hồi (${detail.slice(0, 120)}). Vui lòng thử lại sau.`);
      }

      const devFallback = new DevStubLlmProvider();
      return options.responseFormat === 'text'
        ? ((await devFallback.generateText(options)) as unknown as T)
        : devFallback.generateStructured<T>(options);
    }
  }

  async generateStructured<T>(options: LlmGenerateOptions): Promise<T> {
    return this.generateWithFallback<T>({ ...options, responseFormat: 'json' });
  }

  async generateText(options: LlmGenerateOptions): Promise<string> {
    return this.generateWithFallback<string>({ ...options, responseFormat: 'text' });
  }
}

/**
 * Production Supabase Edge Function AI Gateway Provider.
 * Calls Supabase Edge Function `gemini-proxy` which securely holds the GEMINI_API_KEY.
 * Falls back to local GeminiLlmProvider (or DevStubLlmProvider if permitted) if gateway is not reachable.
 */
export class SupabaseAiGatewayProvider implements LlmProvider {
  public readonly name = 'supabase-gemini-gateway';

  private static gatewayNotFoundUntil = 0;
  private readonly supabaseUrl: string;
  private readonly anonKey: string;
  private readonly timeoutMs: number;

  constructor() {
    this.supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '').replace(/\/$/, '');
    this.anonKey = (
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      ''
    ).trim();
    const timeoutParsed = Number(process.env.AI_OPERATOR_TIMEOUT_MS);
    this.timeoutMs = Number.isFinite(timeoutParsed) && timeoutParsed > 0 ? timeoutParsed : 60000;
  }

  private async invokeGateway<T>(options: LlmGenerateOptions): Promise<T> {
    const geminiCfg = await resolveGeminiRuntimeConfig();

    // Respect CMS-level Gemini overrides immediately ahead of Supabase Edge Proxy ENV
    if (
      (geminiCfg.sources.apiKey === 'cms' ||
        geminiCfg.sources.model === 'cms' ||
        geminiCfg.sources.fallbackModel === 'cms') &&
      geminiCfg.apiKey
    ) {
      return this.fallback<T>(options);
    }

    if (!this.supabaseUrl) {
      return this.fallback<T>(options);
    }

    if (Date.now() < SupabaseAiGatewayProvider.gatewayNotFoundUntil && geminiCfg.apiKey) {
      return this.fallback<T>(options);
    }

    // Text/HTML direct mode calls Gemini directly when GEMINI_API_KEY is configured to avoid edge proxy schema mismatches
    if (options.responseFormat === 'text' && geminiCfg.apiKey) {
      const gemini = new GeminiLlmProvider();
      return (await gemini.generateText(options)) as unknown as T;
    }

    const endpoint = `${this.supabaseUrl}/functions/v1/gemini-proxy`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (this.anonKey) {
        headers['Authorization'] = `Bearer ${this.anonKey}`;
        headers['apikey'] = this.anonKey;
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          operation: 'raw.generate',
          systemPrompt: options.systemPrompt,
          userPrompt: options.userPrompt,
          temperature: options.temperature,
          maxTokens: options.maxTokens,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        if (response.status === 404) {
          SupabaseAiGatewayProvider.gatewayNotFoundUntil = Date.now() + 10 * 60 * 1000;
        }
        const errorText = await response.text().catch(() => '');
        throw new Error(`Supabase AI Gateway returned HTTP ${response.status}: ${errorText.substring(0, 300)}`);
      }

      const resJson = await response.json();
      if (!resJson?.success || !resJson?.data) {
        throw new Error(resJson?.error || 'Supabase AI Gateway returned invalid response');
      }

      return resJson.data as T;
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.warn(`[AI-Operator] Supabase AI Gateway failed: ${errMsg}. Falling back to secondary provider...`);
      return this.fallback<T>(options);
    } finally {
      clearTimeout(timer);
    }
  }

  async generateStructured<T>(options: LlmGenerateOptions): Promise<T> {
    return this.invokeGateway<T>({ ...options, responseFormat: 'json' });
  }

  async generateText(options: LlmGenerateOptions): Promise<string> {
    return this.invokeGateway<string>({ ...options, responseFormat: 'text' });
  }

  private async fallback<T>(options: LlmGenerateOptions): Promise<T> {
    const geminiCfg = await resolveGeminiRuntimeConfig();
    if (geminiCfg.apiKey) {
      const gemini = new GeminiLlmProvider();
      return options.responseFormat === 'text'
        ? ((await gemini.generateText(options)) as unknown as T)
        : gemini.generateStructured<T>(options);
    }
    if (options.allowStubFallback === false) {
      throw new Error('Dịch vụ AI chưa được cấu hình (thiếu GEMINI_API_KEY).');
    }
    const devFallback = new DevStubLlmProvider();
    return options.responseFormat === 'text'
      ? ((await devFallback.generateText(options)) as unknown as T)
      : devFallback.generateStructured<T>(options);
  }
}

/**
 * Returns the configured LLM provider based on AI_PROVIDER environment variable.
 */
export function getLlmProvider(): LlmProvider {
  const provider = (process.env.AI_PROVIDER || '').toLowerCase().trim();

  if (provider === 'supabase' || provider === 'supabase-gateway') {
    return new SupabaseAiGatewayProvider();
  }

  if (provider === 'gemini') {
    return new GeminiLlmProvider();
  }

  if (provider === 'qwen') {
    return new QwenLlmProvider();
  }

  if (provider === 'dev' || provider === 'stub') {
    return new DevStubLlmProvider();
  }

  if (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL) {
    return new SupabaseAiGatewayProvider();
  }

  if (process.env.GEMINI_API_KEY) {
    return new GeminiLlmProvider();
  }

  if (process.env.AI_OPERATOR_API_URL) {
    return new QwenLlmProvider();
  }

  return new DevStubLlmProvider();
}
