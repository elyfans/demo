import type {
  ApiConfig,
  ChatCompletionResponse,
  ChatCompletionChunk,
  StreamCallbacks,
  ChatOptions,
} from './types'

// ===== 默认配置（从环境变量读取） =====
const DEFAULT_CONFIG: ApiConfig = {
  apiKey: import.meta.env.VITE_API_KEY,
  baseUrl: import.meta.env.VITE_API_BASE_URL || 'https://open.bigmodel.cn/api/paas/v4',
  model: import.meta.env.VITE_MODEL || 'glm-4-flash',
}

// ===== 内部工具 =====

function buildUrl(config: ApiConfig): string {
  return `${config.baseUrl.replace(/\/+$/, '')}/chat/completions`
}

function buildHeaders(apiKey: string): HeadersInit {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`,
  }
}

function buildBody(options: ChatOptions, stream: boolean, config: ApiConfig): string {
  const messages: Array<{ role: string; content: string }> = []

  if (options.systemPrompt) {
    messages.push({ role: 'system', content: options.systemPrompt })
  }

  messages.push(...options.messages)

  const body: Record<string, unknown> = {
    model: config.model,
    messages,
    stream,
  }

  if (options.temperature !== undefined) body.temperature = options.temperature
  if (options.maxTokens !== undefined) body.max_tokens = options.maxTokens

  return JSON.stringify(body)
}

/** 抛出带状态码的错误 */
async function throwApiError(response: Response): Promise<never> {
  let detail = ''
  try {
    const body = await response.text()
    detail = `: ${body.slice(0, 300)}`
  } catch {
    // ignore
  }
  throw new Error(`API 请求失败 (${response.status})${detail}`)
}

// ===== 非流式请求 =====

/**
 * 发送非流式聊天请求，返回完整响应。
 * 适合不需要逐字显示的场景。
 */
export async function createChatCompletion(
  options: ChatOptions,
  config: Partial<ApiConfig> = {}
): Promise<ChatCompletionResponse> {
  const merged = { ...DEFAULT_CONFIG, ...config }

  const response = await fetch(buildUrl(merged), {
    method: 'POST',
    headers: buildHeaders(merged.apiKey),
    body: buildBody(options, false, merged),
    signal: options.signal,
  })

  if (!response.ok) await throwApiError(response)

  return response.json() as Promise<ChatCompletionResponse>
}

// ===== 流式请求 =====

/**
 * 发送流式聊天请求，通过回调逐 token 输出。
 *
 * @example
 * ```ts
 * await createChatCompletionStream({
 *   messages: [{ role: 'user', content: '你好' }],
 *   systemPrompt: '你是一个友好的助手',
 * }, {
 *   onToken: (token) => console.log(token),
 *   onComplete: (full) => console.log('done:', full),
 *   onError: (err) => console.error(err),
 * })
 * ```
 */
export async function createChatCompletionStream(
  options: ChatOptions,
  callbacks: StreamCallbacks,
  config: Partial<ApiConfig> = {}
): Promise<void> {
  const merged = { ...DEFAULT_CONFIG, ...config }
  const { onToken, onComplete, onError } = callbacks

  let response: Response
  try {
    response = await fetch(buildUrl(merged), {
      method: 'POST',
      headers: buildHeaders(merged.apiKey),
      body: buildBody(options, true, merged),
      signal: options.signal,
    })
  } catch (err) {
    // fetch 本身失败（网络问题、Abort）
    if (err instanceof DOMException && err.name === 'AbortError') {
      onError(new Error('请求已取消'))
    } else {
      onError(err instanceof Error ? err : new Error('网络请求失败'))
    }
    return
  }

  if (!response.ok) {
    await throwApiError(response).catch(onError)
    return
  }

  const reader = response.body?.getReader()
  if (!reader) {
    onError(new Error('当前浏览器不支持流式读取'))
    return
  }

  const decoder = new TextDecoder()
  let buffer = ''
  let fullContent = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })

      // 按行解析 SSE
      const lines = buffer.split('\n')
      // 最后一段可能不完整，保留到下次循环
      buffer = lines.pop() || ''

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed || !trimmed.startsWith('data: ')) continue

        const data = trimmed.slice(6)
        if (data === '[DONE]') continue

        let chunk: ChatCompletionChunk
        try {
          chunk = JSON.parse(data) as ChatCompletionChunk
        } catch {
          // 忽略无法解析的 chunk
          continue
        }

        const delta = chunk.choices?.[0]?.delta?.content
        if (delta) {
          fullContent += delta
          onToken(delta)
        }
      }
    }

    onComplete(fullContent)
  } catch (err) {
    // 流读取中的错误
    if (err instanceof DOMException && err.name === 'AbortError') {
      onError(new Error('流式读取已取消'))
    } else {
      onError(err instanceof Error ? err : new Error('流式读取失败'))
    }
  } finally {
    reader.releaseLock()
  }
}

// ===== 获取配置 =====

/** 返回当前生效的 API 配置（便于调试） */
export function getApiConfig(): ApiConfig {
  return { ...DEFAULT_CONFIG }
}
