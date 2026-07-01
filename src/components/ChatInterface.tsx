import { useEffect, useRef, useState, useCallback } from 'react'
import { Message } from '../types'
import ChatMessage from './ChatMessage'
import ChatInput from './ChatInput'

interface Props {
  messages: Message[]
  streaming: boolean
  error: string | null
  onSend: (content: string) => void
  onClear: () => void
  onDismissError: () => void
}

/** 距离底部多少像素内视为"在底部" */
const BOTTOM_THRESHOLD = 80

function ChatInterface({
  messages,
  streaming,
  error,
  onSend,
  onClear,
  onDismissError,
}: Props) {
  const chatEndRef = useRef<HTMLDivElement>(null)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const [showScrollBtn, setShowScrollBtn] = useState(false)
  // 记录用户是否主动向上滚动过（用于判断是否强制跟随）
  const userScrolledUpRef = useRef(false)

  // 判断是否在底部
  const checkAtBottom = useCallback(() => {
    const el = scrollContainerRef.current
    if (!el) return
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    setShowScrollBtn(distanceFromBottom > BOTTOM_THRESHOLD)
  }, [])

  // 滚动到底部
  const scrollToBottom = useCallback((smooth = true) => {
    chatEndRef.current?.scrollIntoView({
      behavior: smooth ? 'smooth' : 'instant',
    })
    setShowScrollBtn(false)
    userScrolledUpRef.current = false
  }, [])

  // 新消息到达时的滚动逻辑
  useEffect(() => {
    // 用户未主动上滑 → 自动跟随
    if (!userScrolledUpRef.current) {
      scrollToBottom(true)
    }
    // 滚动后检查位置（更新 showScrollBtn）
    checkAtBottom()
  }, [messages, scrollToBottom, checkAtBottom])

  // 监听用户的滚动行为
  useEffect(() => {
    const el = scrollContainerRef.current
    if (!el) return

    const handleScroll = () => {
      if (!el) return
      const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight

      // 用户主动滚到接近底部 → 恢复自动跟随
      if (distanceFromBottom <= BOTTOM_THRESHOLD) {
        userScrolledUpRef.current = false
        setShowScrollBtn(false)
      } else {
        // 用户上滑了
        userScrolledUpRef.current = true
        setShowScrollBtn(true)
      }
    }

    el.addEventListener('scroll', handleScroll, { passive: true })
    return () => el.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <div className="flex flex-col h-screen max-w-2xl mx-auto bg-white shadow-lg">
      {/* ===== 顶部导航 ===== */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-white shrink-0">
        <h1 className="text-lg font-semibold text-gray-900">AI 聊天助手</h1>
        <button
          onClick={onClear}
          className="px-3 py-1.5 text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
        >
          清空对话
        </button>
      </header>

      {/* ===== 错误提示 ===== */}
      {error && (
        <div className="mx-4 mt-3 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 shrink-0 flex items-center justify-between">
          <span className="flex-1 mr-2">⚠️ {error}</span>
          <button
            onClick={onDismissError}
            className="shrink-0 underline hover:no-underline"
          >
            关闭
          </button>
        </div>
      )}

      {/* ===== 消息列表 ===== */}
      <main
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto px-4 py-4 bg-gray-50 relative"
      >
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400 text-sm gap-2">
            <span className="text-4xl">💬</span>
            <span>开始一段新对话吧</span>
          </div>
        ) : (
          messages.map((msg, i) => (
            <ChatMessage
              key={`${msg.timestamp}-${i}`}
              message={msg}
            />
          ))
        )}
        <div ref={chatEndRef} />

        {/* 回底浮动按钮 */}
        {showScrollBtn && (
          <button
            onClick={() => scrollToBottom(true)}
            className="sticky bottom-4 float-right clear-both w-10 h-10
                       bg-white border border-gray-200 rounded-full shadow-md
                       flex items-center justify-center
                       text-gray-500 hover:text-gray-700 hover:bg-gray-50
                       transition-all duration-200 animate-bounce-in"
            title="滚动到底部"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        )}
      </main>

      {/* ===== 底部输入 ===== */}
      <ChatInput onSend={onSend} disabled={streaming} />
    </div>
  )
}

export default ChatInterface
