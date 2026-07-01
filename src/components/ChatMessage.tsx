import { useState, useCallback, memo, lazy, Suspense } from 'react'
import { Message } from '../types'

// 语法高亮库体积较大（~500KB），懒加载以减小首屏 bundle
const MarkdownRenderer = lazy(() => import('./MarkdownRenderer'))

/** Markdown 加载期间的纯文本降级渲染 */
function PlainText({ text }: { text: string }) {
  return <p className="whitespace-pre-wrap break-words">{text}</p>
}

interface Props {
  message: Message
}

/** 从 markdown 中提取纯文本（用于复制） */
function stripMarkdown(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, (match) => {
      // 代码块：去掉围栏标记，保留代码内容
      return match.replace(/```\w*\n?/g, '').replace(/```$/, '').trim() + '\n'
    })
    .replace(/#{1,6}\s/g, '')          // 标题
    .replace(/(\*\*|__)(.*?)\1/g, '$2') // 粗体
    .replace(/(\*|_)(.*?)\1/g, '$2')    // 斜体
    .replace(/`{1,2}([^`]+)`{1,2}/g, '$1') // 行内代码
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // 链接
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1') // 图片
    .replace(/^>\s/gm, '')             // 引用
    .replace(/^[-*+]\s/gm, '')         // 无序列表
    .replace(/^\d+\.\s/gm, '')         // 有序列表
    .replace(/^\s*[-*_]{3,}\s*$/gm, '') // 分隔线
    .trim()
}

function ChatMessage({ message }: Props) {
  const isUser = message.role === 'user'
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async () => {
    if (!message.content) return
    try {
      const plainText = stripMarkdown(message.content)
      await navigator.clipboard.writeText(plainText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // 降级方案：创建临时 textarea
      const textarea = document.createElement('textarea')
      textarea.value = stripMarkdown(message.content)
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }, [message.content])

  return (
    <div className={`flex mb-4 group ${isUser ? 'justify-end' : 'justify-start'}`}>
      {/* 头像 */}
      <div
        className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-medium shrink-0 select-none
          ${isUser
            ? 'order-2 ml-3 bg-blue-500 text-white'
            : 'order-1 mr-3 bg-green-100 text-green-700'
          }`}
      >
        {isUser ? '我' : 'AI'}
      </div>

      {/* 消息气泡 */}
      <div
        className={`relative max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed
          ${isUser
            ? 'order-1 bg-blue-500 text-white rounded-tr-md'
            : 'order-2 bg-white text-gray-900 border border-gray-200 rounded-tl-md'
          }`}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        ) : message.content ? (
          <>
            <Suspense fallback={<PlainText text={message.content} />}>
              <MarkdownRenderer content={message.content} />
            </Suspense>
            {/* 复制按钮：hover / 移动端长按时显示 */}
            <button
              onClick={handleCopy}
              className={`
                absolute -bottom-2 right-2 px-2 py-0.5 rounded-md text-xs
                bg-white border border-gray-200 shadow-sm
                text-gray-400 hover:text-gray-600 hover:border-gray-300
                transition-all duration-200
                md:opacity-0 md:group-hover:opacity-100 md:group-hover:-bottom-2
                ${copied ? '!opacity-100 !text-green-600 !border-green-300' : ''}
              `}
              title="复制回答"
            >
              {copied ? '✓ 已复制' : '📋 复制'}
            </button>
          </>
        ) : (
          <div className="flex flex-col gap-1">
            <span className="text-xs text-gray-400">思考中...</span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="inline-block w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="inline-block w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

export default memo(ChatMessage)
