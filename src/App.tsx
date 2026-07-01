import { useState, useEffect, useCallback } from 'react'
import { Message } from './types'
import { createChatCompletionStream } from './api'
import ChatInterface from './components/ChatInterface'

const STORAGE_KEY = 'ai-chat-history'

function loadHistory(): Message[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as Message[]
  } catch {
    /* 数据损坏，降级返回空数组 */
  }
  return []
}

function saveHistory(messages: Message[]) {
  try {
    // 只保存有实际内容的消息，避免流式中断时空消息被持久化
    const valid = messages.filter(m => m.content.length > 0)
    if (valid.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(valid))
    }
  } catch {
    /* 存储满时静默降级 */
  }
}

function App() {
  const [messages, setMessages] = useState<Message[]>(loadHistory)
  const [streaming, setStreaming] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 持久化：消息变化时写入 localStorage
  useEffect(() => {
    saveHistory(messages)
  }, [messages])

  const handleClear = useCallback(() => {
    setMessages([])
    setError(null)
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* ignore */
    }
  }, [])

  const handleSend = useCallback(async (content: string) => {
    if (!content.trim() || streaming) return

    setError(null)

    const userMsg: Message = {
      role: 'user',
      content: content.trim(),
      timestamp: Date.now(),
    }

    const assistantMsg: Message = {
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
    }

    setMessages(prev => [...prev, userMsg, assistantMsg])
    setStreaming(true)

    // 构建 API 历史（只取有实际内容的消息）
    const history = [...loadHistory(), userMsg]
      .filter(m => m.content.length > 0)
      .map(m => ({ role: m.role, content: m.content }))

    await createChatCompletionStream(
      {
        messages: history,
        systemPrompt: '你是一个友好的AI助手，请用中文回答用户的问题。',
      },
      {
        onToken: (token) => {
          setMessages(prev =>
            prev.map((m, i) =>
              i === prev.length - 1 ? { ...m, content: m.content + token } : m
            )
          )
        },
        onComplete: () => setStreaming(false),
        onError: (err) => {
          setError(err.message)
          setMessages(prev => prev.filter(m => m.content !== ''))
          setStreaming(false)
        },
      }
    )
  }, [streaming])

  return (
    <ChatInterface
      messages={messages}
      streaming={streaming}
      error={error}
      onSend={handleSend}
      onClear={handleClear}
      onDismissError={() => setError(null)}
    />
  )
}

export default App
