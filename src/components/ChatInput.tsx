import { useState, useRef, useCallback, KeyboardEvent } from 'react'

interface Props {
  onSend: (content: string) => void
  disabled: boolean
}

function ChatInput({ onSend, disabled }: Props) {
  const [input, setInput] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleSend = useCallback(() => {
    if (!input.trim() || disabled) return
    onSend(input)
    setInput('')
    // 重置 textarea 高度
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }, [input, disabled, onSend])

  const handleKeyDown = useCallback((e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter 发送，Shift+Enter 换行
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }, [handleSend])

  // 自动调整 textarea 高度
  const handleInput = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const el = e.target
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
    setInput(el.value)
  }, [])

  return (
    <footer className="shrink-0 border-t border-gray-200 bg-white px-4 py-3">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-end gap-2">
          <textarea
            ref={textareaRef}
            className="flex-1 resize-none rounded-xl border border-gray-300 px-4 py-2.5 text-sm
                       focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400
                       placeholder:text-gray-400 disabled:bg-gray-50 disabled:text-gray-400
                       max-h-40"
            rows={1}
            placeholder={disabled ? 'AI 正在思考中...' : '输入你的问题... (Enter 发送, Shift+Enter 换行)'}
            value={input}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            disabled={disabled}
          />
          <button
            className={`shrink-0 px-5 py-2.5 rounded-xl text-sm font-medium transition-colors
              ${disabled || !input.trim()
                ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                : 'bg-blue-500 text-white hover:bg-blue-600 active:bg-blue-700'
              }`}
            onClick={handleSend}
            disabled={disabled || !input.trim()}
          >
            {disabled ? '思考中...' : '发送'}
          </button>
        </div>
        {disabled && (
          <p className="text-xs text-gray-400 mt-1.5 text-center">
            AI 正在思考中，请稍候...
          </p>
        )}
      </div>
    </footer>
  )
}

export default ChatInput
