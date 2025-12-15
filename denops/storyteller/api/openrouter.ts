/**
 * Openrouter API Integration
 * LLM APIとの通信を担当
 */

export interface OpenrouterConfig {
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface OpenrouterRequest {
  config: OpenrouterConfig;
  messages: ChatMessage[];
  maxTokens?: number;
  temperature?: number;
}

export interface OpenrouterResponse {
  content: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

/**
 * Openrouter APIを呼び出す
 */
export async function callOpenrouter(
  request: OpenrouterRequest,
): Promise<OpenrouterResponse> {
  const { config, messages, maxTokens = 2048, temperature = 0.7 } = request;
  const baseUrl = config.baseUrl ?? "https://openrouter.ai/api/v1";

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://github.com/street-storyteller",
      "X-Title": "street-storyteller.vim",
    },
    body: JSON.stringify({
      model: config.model,
      messages: messages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
      max_tokens: maxTokens,
      temperature: temperature,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Openrouter API error: ${response.status} - ${errorText}`);
  }

  const data = await response.json();

  return {
    content: data.choices?.[0]?.message?.content ?? "",
    usage: data.usage
      ? {
        promptTokens: data.usage.prompt_tokens,
        completionTokens: data.usage.completion_tokens,
        totalTokens: data.usage.total_tokens,
      }
      : undefined,
  };
}

/**
 * システムプロンプトとユーザープロンプトからリクエストを構築
 */
export function buildMessages(
  systemPrompt: string,
  userPrompt: string,
  context?: string,
): ChatMessage[] {
  const messages: ChatMessage[] = [
    { role: "system", content: systemPrompt },
  ];

  if (context) {
    messages.push({
      role: "user",
      content: `## コンテキスト情報\n${context}\n\n---\n\n## リクエスト\n${userPrompt}`,
    });
  } else {
    messages.push({ role: "user", content: userPrompt });
  }

  return messages;
}
