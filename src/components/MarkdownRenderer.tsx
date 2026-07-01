import { memo, useState, useCallback } from 'react'
import ReactMarkdown from 'react-markdown'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism'

interface Props {
  content: string
}

/** 单个代码块组件（含语言标签 + 复制按钮） */
function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = code
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [code])

  return (
    <div className="relative group/code my-3 rounded-lg overflow-hidden border border-gray-200">
      {/* 顶部栏：语言标签 + 复制按钮 */}
      <div className="flex items-center justify-between px-4 py-1.5 bg-gray-100 border-b border-gray-200">
        <span className="text-xs text-gray-500 font-mono">
          {language}
        </span>
        <button
          onClick={handleCopy}
          className={`
            text-xs px-2 py-0.5 rounded transition-colors
            ${copied
              ? 'text-green-600 bg-green-50'
              : 'text-gray-400 hover:text-gray-600 hover:bg-gray-200'
            }
          `}
        >
          {copied ? '✓ 已复制' : '📋 复制代码'}
        </button>
      </div>
      {/* 代码内容 */}
      <SyntaxHighlighter
        style={oneLight}
        language={language}
        PreTag="div"
        customStyle={{
          margin: 0,
          borderRadius: 0,
          fontSize: '0.875rem',
          padding: '1rem',
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  )
}

function MarkdownRenderer({ content }: Props) {
  return (
    <div className="markdown-body">
      <ReactMarkdown
        components={{
          // pre 标签直接透传 children，避免 div 嵌套在 pre 中的无效 HTML
          pre({ children }) {
            return <>{children}</>
          },
          code({ className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || '')
            const codeString = String(children).replace(/\n$/, '')

            // 行内代码
            const isInline = !match && !className && !codeString.includes('\n')
            if (isInline) {
              return (
                <code
                  className="bg-gray-100 text-rose-600 px-1.5 py-0.5 rounded text-[0.9em] font-mono"
                  {...props}
                >
                  {children}
                </code>
              )
            }

            // 代码块：使用独立的 CodeBlock 组件
            return (
              <CodeBlock
                language={match?.[1] ?? 'text'}
                code={codeString}
              />
            )
          },
          // 优化链接在新窗口打开
          a({ href, children, ...props }) {
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-500 hover:text-blue-600 underline"
                {...props}
              >
                {children}
              </a>
            )
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}

export default memo(MarkdownRenderer)
