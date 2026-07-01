// ===== 应用层消息 =====
export interface Message {
  role: 'user' | 'assistant'
  content: string
  timestamp: number
}

// ===== API 层类型 =====

/** API 消息角色 */
export type ChatRole = 'system' | 'user' | 'assistant'

/** 发送给 API 的单条消息 */
export interface ChatMessage {
  role: ChatRole
  content: string
}

/** API 调用配置（从环境变量读取） */
export interface ApiConfig {
  apiKey: string
  baseUrl: string
  model: string
}

/** 非流式响应中的 choice */
export interface ChatChoice {
  index: number
  message: ChatMessage
  finish_reason: string | null
}

/** 非流式 API 响应 */
export interface ChatCompletionResponse {
  id: string
  object: string
  created: number
  model: string
  choices: ChatChoice[]
  usage?: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

/** 流式 SSE chunk 中的 delta */
export interface StreamDelta {
  role?: string
  content?: string
}

/** 流式 SSE chunk 中的 choice */
export interface StreamChoice {
  index: number
  delta: StreamDelta
  finish_reason: string | null
}

/** 流式 SSE 单条数据 */
export interface ChatCompletionChunk {
  id: string
  object: string
  created: number
  model: string
  choices: StreamChoice[]
}

/** 流式输出回调 */
export interface StreamCallbacks {
  /** 每次收到新的文本片段 */
  onToken: (token: string) => void
  /** 流正常结束 */
  onComplete: (fullContent: string) => void
  /** 发生错误 */
  onError: (error: Error) => void
}

/** 非流式请求选项 */
export interface ChatOptions {
  /** 系统提示词 */
  systemPrompt?: string
  /** 历史消息 */
  messages: ChatMessage[]
  /** 温度 0-1 */
  temperature?: number
  /** 最大 tokens */
  maxTokens?: number
  /** 取消信号 */
  signal?: AbortSignal
}
