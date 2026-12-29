import type { AiRequest, AiResponse, ModelInfo, ProviderConfig } from "../types";
import { chatGemini, discoverGeminiModels } from "./gemini";
import { chatOpenAiCompatible, discoverOpenAiModels } from "./openai";

export const DEFAULT_PROVIDER_CONFIGS: ProviderConfig[] = [
  {
    id: "groq",
    kind: "groq",
    label: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    model: "",
    enabled: false,
    allowPaid: false,
  },
  {
    id: "openrouter",
    kind: "openrouter",
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    model: "",
    enabled: false,
    allowPaid: false,
  },
  {
    id: "gemini",
    kind: "gemini",
    label: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    model: "",
    enabled: false,
    allowPaid: false,
  },
  {
    id: "openai-compatible",
    kind: "openai-compatible",
    label: "OpenAI-compatible",
    baseUrl: "",
    model: "",
    enabled: false,
    allowPaid: false,
  },
];

function secure(config: ProviderConfig, request: typeof fetch): typeof fetch {
  const endpoint = new URL(config.baseUrl);
  if (
    endpoint.protocol !== "https:" ||
    endpoint.username ||
    endpoint.password ||
    endpoint.search ||
    endpoint.hash
  )
    throw new Error("请使用无凭据和查询参数的 HTTPS 服务地址");
  return (url, init) =>
    request(url, {
      ...init,
      redirect: "error",
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
}
export async function listModels(
  config: ProviderConfig,
  apiKey: string,
  fetchImpl: typeof fetch,
): Promise<ModelInfo[]> {
  fetchImpl = secure(config, fetchImpl);
  if (config.kind === "gemini") return discoverGeminiModels(config, apiKey, fetchImpl);
  return discoverOpenAiModels(config, apiKey, fetchImpl);
}

export async function completeWithProvider(
  config: ProviderConfig,
  apiKey: string,
  request: AiRequest,
  fetchImpl: typeof fetch,
  signal?: AbortSignal,
): Promise<AiResponse> {
  fetchImpl = secure(config, fetchImpl);
  if (config.kind === "gemini") return chatGemini(config, apiKey, request, fetchImpl, signal);
  return chatOpenAiCompatible(config, apiKey, request, fetchImpl, signal);
}
