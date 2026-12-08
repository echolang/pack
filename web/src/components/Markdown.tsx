import { memo, type ReactNode } from 'react'
import { Link } from 'react-router'
import ReactMarkdown, { defaultUrlTransform, type Components, type Options } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize from 'rehype-sanitize'
import rehypeShikiFromHighlighter from '@shikijs/rehype/core'
import { CopyButton } from './CopyButton'
import { githubRepo } from '@/lib/format'
import { highlighter, highlightTheme, highlightTransformers } from '@/lib/highlight'
import { cn } from '@/lib/utils'

interface HastNode {
  type: string
  value?: string
  children?: HastNode[]
}

function textOf(node: HastNode | undefined): string {
  if (!node) return ''
  if (node.type === 'text') return node.value ?? ''
  return (node.children ?? []).map(textOf).join('')
}

const absolute = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i

/**
 * Rewrites the relative links of a README the way GitHub shows them: images against the raw file,
 * links against the file page, both inside the package's directory of the repository.
 */
function rewriter(repository?: string, path?: string) {
  const gh = repository ? githubRepo(repository) : null
  return (url: string, key: string): string => {
    const safe = defaultUrlTransform(url)
    if (!gh || !safe || absolute.test(safe)) return safe
    const root = `https://github.com/${gh.owner}/${gh.repo}/${key === 'src' ? 'raw' : 'blob'}/HEAD/`
    const dir = path ? `${path.replace(/^\/+|\/+$/g, '')}/` : ''
    try {
      return safe.startsWith('/') ? new URL(safe.slice(1), root).href : new URL(safe, root + dir).href
    } catch {
      return safe
    }
  }
}

const components: Components = {
  a: ({ node: _node, href, children, ...rest }) => {
    if (href && href.startsWith('/') && !href.startsWith('//')) {
      return <Link to={href}>{children}</Link>
    }
    const external = !!href && /^https?:/i.test(href)
    return (
      <a href={href} {...rest} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
        {children}
      </a>
    )
  },
  pre: ({ node, children, ...rest }) => (
    <div className="group/pre relative">
      <pre {...rest}>{children}</pre>
      <CopyButton
        text={textOf(node as HastNode).replace(/\n$/, '')}
        className="absolute top-2 right-2 bg-code opacity-0 transition-opacity group-hover/pre:opacity-100 focus-visible:opacity-100 max-sm:opacity-100"
      />
    </div>
  ),
}

// shiki runs after sanitize, which would strip its spans; code blocks in other languages stay plain
const rehypePlugins: Options['rehypePlugins'] = [
  rehypeRaw,
  rehypeSanitize,
  [rehypeShikiFromHighlighter, highlighter, { theme: highlightTheme, transformers: highlightTransformers }],
]

export const Markdown = memo(function Markdown({
  children,
  repository,
  path,
  className,
}: {
  children: string
  repository?: string
  path?: string
  className?: string
}): ReactNode {
  return (
    <div className={cn('prose-pack', className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={rehypePlugins}
        urlTransform={rewriter(repository, path)}
        components={components}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
})
