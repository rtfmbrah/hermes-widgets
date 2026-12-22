import hljs from 'highlight.js/lib/core'
import xml from 'highlight.js/lib/languages/xml'
import css from 'highlight.js/lib/languages/css'
import javascript from 'highlight.js/lib/languages/javascript'

hljs.registerLanguage('xml', xml)
hljs.registerLanguage('css', css)
hljs.registerLanguage('javascript', javascript)

type Segment = {
  text: string
  className: string
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function collectSegments(node: Node, classes: string[], out: Segment[]): void {
  if (node.nodeType === Node.TEXT_NODE) {
    out.push({ text: node.textContent ?? '', className: classes.filter(Boolean).join(' ') })
    return
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return
  const element = node as HTMLElement
  const className = element.getAttribute('class')
  const next = className ? [...classes, className] : classes
  element.childNodes.forEach(child => collectSegments(child, next, out))
}

/** Highlight an HTML document, keeping one HTML string per source line. */
export function highlightHtmlLines(source: string): string[] {
  const highlighted = hljs.highlight(source, {
    language: 'xml',
    ignoreIllegals: true,
  }).value

  const container = document.createElement('div')
  container.innerHTML = highlighted

  const segments: Segment[] = []
  container.childNodes.forEach(child => collectSegments(child, [], segments))

  const lines: Segment[][] = [[]]
  for (const segment of segments) {
    const parts = segment.text.split('\n')
    parts.forEach((part, index) => {
      if (index > 0) lines.push([])
      if (part) lines[lines.length - 1]!.push({ text: part, className: segment.className })
    })
  }

  return lines.map(line => line.map((segment) => {
    const escaped = escapeHtml(segment.text)
    if (!segment.className) return escaped
    return `<span class="${escapeHtml(segment.className)}">${escaped}</span>`
  }).join(''))
}
