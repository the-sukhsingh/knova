import * as React from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import {
  Interactive8085Pinout,
  Interactive8085Timing,
  Interactive8086Segmentation,
  Interactive8255ControlWord,
  Interactive8051Ram,
  Interactive8257Dma,
  InteractiveMemoryMapping,
  Interactive8085Interrupts,
  Interactive8051Timers,
} from '../components/interactive/microprocessor'
import { MathDecoder } from '../components/interactive/math-decoder'
import type { MathTerm } from '../components/interactive/math-decoder'
import { SelfCheck } from '../components/interactive/self-check'
import { IconAlertTriangle, IconCheck, IconCopy, IconInfo } from '../components/ui/icons'
import { useToast } from '../components/feedback/toast'
import { cn } from './utils'
import { blockKey, type ServedEdit } from '../../lib/content-rollout'
import { CommunityEdit } from '../../components/community-edit'

export interface DecodersMap {
  [key: string]: {
    formula: string
    title?: string
    plainEnglish?: string
    terms: MathTerm[]
  }
}

export interface DocumentCompilerProps {
  edits?: ServedEdit[]
  source?: string
  nodes?: AstNode[]
  decoders?: DecodersMap
  chapterTitle?: string
  className?: string
  showFormulas?: boolean
  highlightCode?: boolean
}

export type AstNode =
  | { type: 'heading'; level: number; text: string; id: string }
  | { type: 'paragraph'; text: string }
  | { type: 'display_math'; formula: string }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'code'; language: string; code: string }
  | { type: 'widget'; name: string }
  | { type: 'figure'; src: string; caption?: string; alt?: string }
  | { type: 'math_decoder'; id: string }
  | { type: 'callout'; kind: 'note' | 'tip' | 'warning'; title: string; children: AstNode[] }
  | { type: 'list'; ordered: boolean; items: Array<{ text: string; children?: AstNode[] }> }
  | { type: 'check'; question: string; options: string[]; correctIndex: number; explanation: string }

/**
 * Parses inline LaTeX formatting including math ($...$, \(...\), \[...\]),
 * bold (\textbf{}, **...**), italics (\textit{}, *...*), and code (\texttt{}, `...`).
 * Automatically cleans LaTeX escaped characters like \_ and \&.
 */
export function renderInlineLatex(text: string, showFormulas = true): React.ReactNode {
  // First, check if there's display math embedded in the inline string
  if (text.includes('\\[') && text.includes('\\]')) {
    const displayParts = text.split(/(\\\[[\s\S]*?\\\])/g)
    return displayParts.map((part, pIdx) => {
      if (part.startsWith('\\[') && part.endsWith('\\]')) {
        const math = part.slice(2, -2).trim()
        if (!showFormulas) return <code key={pIdx} className="ws-raw-math">{math}</code>
        try {
          const html = katex.renderToString(math, { displayMode: true, throwOnError: false })
          return (
            <span
              key={pIdx}
              className="ws-equation ws-inline-display"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          )
        } catch {
          return <code key={pIdx} className="font-mono text-xs">{part}</code>
        }
      }
      return <React.Fragment key={pIdx}>{renderInlineLatexSegment(part, showFormulas)}</React.Fragment>
    })
  }

  return renderInlineLatexSegment(text, showFormulas)
}

/**
 * Tokenizes an inline LaTeX string into balanced command chunks,
 * math blocks ($...$), markdown wrappers, and text chunks.
 */
function tokenizeInlineLatex(clean: string): string[] {
  const tokens: string[] = []
  let i = 0
  let current = ''

  while (i < clean.length) {
    // 1. Check for LaTeX commands with balanced braces: \textbf{, \textit{, \emph{, \texttt{, \text{
    const cmdMatch = clean.slice(i).match(/^\\(textbf|textit|emph|texttt|text)\{/)
    if (cmdMatch) {
      const cmdStart = i
      const braceStart = i + cmdMatch[0].length - 1 // index of opening '{'
      let depth = 1
      let j = braceStart + 1
      while (j < clean.length && depth > 0) {
        if (clean[j] === '\\') {
          j += 2
          continue
        }
        if (clean[j] === '{') depth++
        else if (clean[j] === '}') depth--
        j++
      }
      if (depth === 0) {
        if (current) {
          tokens.push(current)
          current = ''
        }
        tokens.push(clean.slice(cmdStart, j))
        i = j
        continue
      }
    }

    // 2. Check for Inline Math: $...$
    if (clean[i] === '$') {
      let j = i + 1
      while (j < clean.length) {
        if (clean[j] === '\\') {
          j += 2
          continue
        }
        if (clean[j] === '$') {
          break
        }
        j++
      }
      if (j < clean.length && clean[j] === '$') {
        if (current) {
          tokens.push(current)
          current = ''
        }
        tokens.push(clean.slice(i, j + 1))
        i = j + 1
        continue
      }
    }

    // 3. Check for Markdown Bold: **...**
    if (clean.startsWith('**', i)) {
      const next = clean.indexOf('**', i + 2)
      if (next !== -1) {
        if (current) {
          tokens.push(current)
          current = ''
        }
        tokens.push(clean.slice(i, next + 2))
        i = next + 2
        continue
      }
    }

    // 4. Check for Markdown Inline Code: `...`
    if (clean[i] === '`') {
      const next = clean.indexOf('`', i + 1)
      if (next !== -1) {
        if (current) {
          tokens.push(current)
          current = ''
        }
        tokens.push(clean.slice(i, next + 1))
        i = next + 1
        continue
      }
    }

    // 5. Check for Markdown Italic: *...*
    if (clean[i] === '*' && !clean.startsWith('**', i)) {
      const next = clean.indexOf('*', i + 1)
      if (next !== -1) {
        if (current) {
          tokens.push(current)
          current = ''
        }
        tokens.push(clean.slice(i, next + 1))
        i = next + 1
        continue
      }
    }

    current += clean[i]
    i++
  }

  if (current) {
    tokens.push(current)
  }

  return tokens
}

function renderInlineLatexSegment(text: string, showFormulas: boolean): React.ReactNode {
  // 1. Unescape common LaTeX characters outside math, protect escaped dollar
  let clean = text
    .replace(/\\_/g, '_')
    .replace(/\\&/g, '&')
    .replace(/\\%/g, '%')
    .replace(/\\\$/g, '___ESCAPED_DOLLAR___')

  // 2. Normalize \( ... \) to $ ... $
  clean = clean.replace(/\\\(([\s\S]*?)\\\)/g, (_, m) => `$${m}$`)

  // 3. Normalize outside-math symbols
  clean = clean.replace(/\\implies/g, ' ⟹ ')
  clean = clean.replace(/\\to\b/g, ' → ')
  clean = clean.replace(/\\rightarrow\b/g, ' → ')
  clean = clean.replace(/\\dots\b/g, '…')

  // 3b. Safety fallback: unwrap any stray LaTeX section commands in inline text
  clean = clean.replace(/\\(?:sub)*(?:section|paragraph)\*?\{([^}]+)\}/g, '$1')

  // 4. Tokenize cleanly handling balanced braces and math
  const parts = tokenizeInlineLatex(clean)

  return parts.map((part, idx) => {
    if (!part) return null

    // Inline Math: $...$
    if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
      const rawMath = part.slice(1, -1).replace(/___ESCAPED_DOLLAR___/g, '\\$')
      if (!showFormulas) return <code key={idx} className="ws-raw-math">{rawMath}</code>
      try {
        const html = katex.renderToString(rawMath, { displayMode: false, throwOnError: false })
        return (
          <span
            key={idx}
            className="inline-math px-0.5"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        )
      } catch {
        return <code key={idx} className="font-mono text-xs">{part.replace(/___ESCAPED_DOLLAR___/g, '$')}</code>
      }
    }

    // Bold: \textbf{...}
    if (part.startsWith('\\textbf{') && part.endsWith('}')) {
      const inner = part.slice(8, -1).replace(/___ESCAPED_DOLLAR___/g, '\\$')
      return <strong key={idx}>{renderInlineLatex(inner, showFormulas)}</strong>
    }

    // Markdown Bold: **...**
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      const inner = part.slice(2, -2).replace(/___ESCAPED_DOLLAR___/g, '\\$')
      return <strong key={idx}>{renderInlineLatex(inner, showFormulas)}</strong>
    }

    // Italic: \textit{...} or \emph{...}
    if ((part.startsWith('\\textit{') || part.startsWith('\\emph{')) && part.endsWith('}')) {
      const inner = part.slice(part.indexOf('{') + 1, -1).replace(/___ESCAPED_DOLLAR___/g, '\\$')
      return <em key={idx}>{renderInlineLatex(inner, showFormulas)}</em>
    }

    // Markdown Italic: *...*
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      const inner = part.slice(1, -1).replace(/___ESCAPED_DOLLAR___/g, '\\$')
      return <em key={idx}>{renderInlineLatex(inner, showFormulas)}</em>
    }

    // Code: \texttt{...}
    if (part.startsWith('\\texttt{') && part.endsWith('}')) {
      const inner = part.slice(8, -1).replace(/___ESCAPED_DOLLAR___/g, '$')
      return (
        <code key={idx} className="ws-inline-code">
          {inner}
        </code>
      )
    }

    // Text unwrap: \text{...}
    if (part.startsWith('\\text{') && part.endsWith('}')) {
      const inner = part.slice(6, -1).replace(/___ESCAPED_DOLLAR___/g, '$')
      return <span key={idx}>{renderInlineLatex(inner, showFormulas)}</span>
    }

    // Markdown Code: `...`
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      const inner = part.slice(1, -1).replace(/___ESCAPED_DOLLAR___/g, '$')
      return (
        <code key={idx} className="ws-inline-code">
          {inner}
        </code>
      )
    }

    return part.replace(/___ESCAPED_DOLLAR___/g, '$')
  })
}

/**
 * Splits a LaTeX table body by top-level row ('\\') or column ('&') delimiters,
 * ignoring delimiters nested inside braces {...} or inner environments (\begin{...}...\end{...}).
 */
function splitTopLevelLatex(input: string, delimiter: 'row' | 'col'): string[] {
  const parts: string[] = []
  let start = 0
  let braceDepth = 0
  let envDepth = 0
  let i = 0

  while (i < input.length) {
    if (input.startsWith('\\begin{', i)) {
      envDepth++
      i += 7
      continue
    }
    if (input.startsWith('\\end{', i)) {
      envDepth = Math.max(0, envDepth - 1)
      i += 5
      continue
    }
    if (input[i] === '\\') {
      if (delimiter === 'row' && braceDepth === 0 && envDepth === 0 && input.startsWith('\\\\', i)) {
        parts.push(input.slice(start, i))
        i += 2
        start = i
        continue
      }
      i += 2
      continue
    }
    if (input[i] === '{') {
      braceDepth++
    } else if (input[i] === '}') {
      braceDepth = Math.max(0, braceDepth - 1)
    } else if (delimiter === 'col' && braceDepth === 0 && envDepth === 0 && input[i] === '&') {
      parts.push(input.slice(start, i))
      start = i + 1
    }
    i++
  }

  parts.push(input.slice(start))
  return parts
}

/**
 * Normalizes a cell extracted from a math-mode \begin{array} environment
 * so KaTeX renders math symbols while keeping plain text labels clean.
 */
function normalizeArrayCell(rawCell: string): string {
  const cell = rawCell.trim()
  if (!cell) return ''

  const pureTextMatch = cell.match(/^\\text\{([^{}]+)\}$/)
  if (pureTextMatch && !/[\\_^$]/.test(pureTextMatch[1])) {
    return pureTextMatch[1]
  }

  const pureStyledMatch = cell.match(/^\\(textbf|textit|emph|texttt)\{([^{}]+)\}$/)
  if (pureStyledMatch && !/[\\_^$]/.test(pureStyledMatch[2])) {
    return cell
  }

  if (!cell.includes('$') && /[\\_^]/.test(cell)) {
    return `$${cell}$`
  }

  return cell
}

/**
 * Parses LaTeX array or tabular environment into structured headers and rows.
 */
function parseLatexTable(raw: string): { headers: string[]; rows: string[][] } | null {
  const arrayMatch = raw.match(/\\begin\{(array|tabular)\}(?:\{[^}]+\})?([\s\S]*?)\\end\{\1\}/)
  if (!arrayMatch) return null
  const isMathArray = arrayMatch[1] === 'array'
  const body = arrayMatch[2]
  const rawRows = splitTopLevelLatex(body, 'row')
    .map((r) => r.replace(/\\hline/g, '').trim())
    .filter((r) => r.length > 0 && r.includes('&'))

  if (rawRows.length < 2) return null

  const parsedRows = rawRows.map((r) =>
    splitTopLevelLatex(r, 'col').map((cell) => {
      const trimmedCell = cell.trim()
      if (isMathArray) return normalizeArrayCell(trimmedCell)
      return trimmedCell.replace(/^\\text\{([^}]+)\}$/, '$1')
    })
  )

  const headers = parsedRows[0]
  const rows = parsedRows.slice(1)
  return { headers, rows }
}

/**
 * Strips formatting macros from LaTeX strings to produce clean, plain text for IDs and comparisons.
 */
function stripLatexFormatting(str: string): string {
  let res = str
  for (let pass = 0; pass < 3; pass++) {
    res = res.replace(/\\[a-zA-Z]+(?:\*|\[[^\]]*\])?\{([^{}]*)\}/g, '$1')
  }
  res = res.replace(/\\[a-zA-Z]+\b/g, '')
  res = res.replace(/[$_{}\\]/g, '')
  return res.trim()
}

/**
 * Parses LaTeX sectioning commands with balanced braces:
 * \section{...}, \subsection{...}, \subsubsection{...}, \paragraph{...}
 * Handles nested braces such as \subsubsection{1. Immediate Load: \texttt{MVI A, 32H}}
 */
function parseLatexHeading(str: string): { level: number; text: string; rest: string } | null {
  const match = str.match(/^\\(section|subsection|subsubsection|paragraph)\*?\s*\{/)
  if (!match) return null

  const secType = match[1]
  const level =
    secType === 'section'
      ? 2
      : secType === 'subsection'
      ? 3
      : secType === 'subsubsection'
      ? 4
      : 5

  const braceStart = match[0].length - 1
  let depth = 1
  let j = braceStart + 1

  while (j < str.length && depth > 0) {
    if (str[j] === '\\') {
      j += 2
      continue
    }
    if (str[j] === '{') depth++
    else if (str[j] === '}') depth--
    j++
  }

  if (depth !== 0) return null

  const text = str.slice(braceStart + 1, j - 1).trim()
  const rest = str.slice(j).trim()
  return { level, text, rest }
}

/**
 * Recursively parses LaTeX / Markdown text into structured AST nodes.
 */
export function parseLatexNodes(source: string, chapterTitle?: string): AstNode[] {
  const lines = source.split('\n')
  const nodes: AstNode[] = []
  let i = 0
  const normalizedChapterTitle = chapterTitle
    ? chapterTitle.toLowerCase().replace(/[^\w\s-]/g, '').trim()
    : null

  while (i < lines.length) {
    const rawLine = lines[i]
    const trimmed = rawLine.trim()

    // 1. Skip empty lines and LaTeX comments
    if (!trimmed || trimmed.startsWith('%')) {
      i++
      continue
    }

    // 2. LaTeX Display Math & Tables: \[ ... \]
    if (trimmed.startsWith('\\[')) {
      let formula = ''
      if (trimmed.endsWith('\\]') && trimmed.length > 4) {
        formula = trimmed.slice(2, -2)
        i++
      } else {
        formula = trimmed.replace(/^\\\[/, '') + '\n'
        i++
        while (i < lines.length && !lines[i].trim().includes('\\]')) {
          formula += lines[i] + '\n'
          i++
        }
        if (i < lines.length && lines[i].trim().includes('\\]')) {
          formula += lines[i].trim().replace(/\\\]/, '')
          i++
        }
      }
      const cleanFormula = formula.trim()
      const tableData = parseLatexTable(cleanFormula)
      if (tableData) {
        nodes.push({ type: 'table', headers: tableData.headers, rows: tableData.rows })
      } else {
        nodes.push({ type: 'display_math', formula: cleanFormula })
      }
      continue
    }

    // 2b. LaTeX Tabular Environment: \begin{tabular}{...} ... \end{tabular} or \begin{table}
    if (trimmed.match(/^\\begin\{(tabular|table)\}/)) {
      const isTableEnv = trimmed.match(/^\\begin\{(tabular|table)\}/)![1]
      let tableContent = rawLine + '\n'
      i++
      while (i < lines.length && !lines[i].trim().includes(`\\end{${isTableEnv}}`)) {
        tableContent += lines[i] + '\n'
        i++
      }
      if (i < lines.length && lines[i].trim().includes(`\\end{${isTableEnv}}`)) {
        tableContent += lines[i] + '\n'
        i++
      }
      const tableData = parseLatexTable(tableContent)
      if (tableData) {
        nodes.push({ type: 'table', headers: tableData.headers, rows: tableData.rows })
      }
      continue
    }

    // 2c. Markdown Table: | Col 1 | Col 2 |
    if (trimmed.startsWith('|') && trimmed.includes('|') && trimmed.length > 2) {
      const tableLines: string[] = []
      let tIdx = i
      while (tIdx < lines.length && lines[tIdx].trim().startsWith('|')) {
        tableLines.push(lines[tIdx].trim())
        tIdx++
      }
      if (tableLines.length >= 2) {
        const headers = tableLines[0]
          .split('|')
          .map((c) => c.trim())
          .filter(Boolean)
        const rowLines = tableLines.slice(1).filter((l) => !l.match(/^\|?[\s-:]+\|?$/))
        const rows = rowLines.map((l) =>
          l
            .split('|')
            .map((c) => c.trim())
            .filter((_, cIdx, arr) => (headers.length === arr.length ? true : cIdx > 0 && cIdx < arr.length - 1))
        )
        if (headers.length > 0 && rows.length > 0) {
          nodes.push({ type: 'table', headers, rows })
          i = tIdx
          continue
        }
      }
    }

    // 3. LaTeX Equation / Align Environments: \begin{equation} or \begin{align}
    if (trimmed.match(/^\\begin\{(equation|align|align\*)\}/)) {
      const envMatch = trimmed.match(/^\\begin\{(equation|align|align\*)\}/)!
      const envName = envMatch[1]
      let formula = ''
      i++
      while (i < lines.length && !lines[i].trim().includes(`\\end{${envName}}`)) {
        formula += lines[i] + '\n'
        i++
      }
      if (i < lines.length && lines[i].trim().includes(`\\end{${envName}}`)) {
        i++
      }
      const cleanFormula = envName.startsWith('align')
        ? `\\begin{aligned}${formula}\\end{aligned}`
        : formula.trim()
      nodes.push({ type: 'display_math', formula: cleanFormula })
      continue
    }

    // 4. Markdown Display math: $$...$$
    if (trimmed.startsWith('$$')) {
      let formula = ''
      if (trimmed.endsWith('$$') && trimmed.length > 4) {
        formula = trimmed.slice(2, -2)
        i++
      } else {
        i++
        while (i < lines.length && !lines[i].trim().endsWith('$$')) {
          formula += lines[i] + '\n'
          i++
        }
        if (i < lines.length && lines[i].trim().endsWith('$$')) {
          const endContent = lines[i].trim().replace(/\$\$$/, '')
          if (endContent) formula += endContent
          i++
        }
      }
      nodes.push({ type: 'display_math', formula: formula.trim() })
      continue
    }

    // 5. LaTeX Code: \begin{lstlisting}[language=...] ... \end{lstlisting}
    if (trimmed.startsWith('\\begin{lstlisting}')) {
      const langMatch = trimmed.match(/language=([\w-]+)/)
      const language = langMatch ? langMatch[1] : 'python'
      let code = ''
      i++
      while (i < lines.length && !lines[i].trim().startsWith('\\end{lstlisting}')) {
        code += lines[i] + '\n'
        i++
      }
      if (i < lines.length && lines[i].trim().startsWith('\\end{lstlisting}')) {
        i++
      }
      nodes.push({ type: 'code', language, code: code.trimEnd() })
      continue
    }

    // 5b. LaTeX Code environment: \begin{code}{language} ... \end{code} or \begin{code} ... \end{code}
    if (trimmed.match(/^\\begin\{code\}/)) {
      const langMatch = trimmed.match(/^\\begin\{code\}(?:\{([^}]+)\})?/)
      const language = langMatch && langMatch[1] ? langMatch[1] : 'assembly'
      let code = ''
      i++
      while (i < lines.length && !lines[i].trim().startsWith('\\end{code}')) {
        code += lines[i] + '\n'
        i++
      }
      if (i < lines.length && lines[i].trim().startsWith('\\end{code}')) {
        i++
      }
      nodes.push({ type: 'code', language, code: code.trimEnd() })
      continue
    }

    // 6. Markdown Code block: ```lang ... ```
    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3) || 'python'
      let code = ''
      i++
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        code += lines[i] + '\n'
        i++
      }
      if (i < lines.length && lines[i].trim().startsWith('```')) {
        i++
      }
      nodes.push({ type: 'code', language, code: code.trimEnd() })
      continue
    }

    // 7. Interactive Widget directive: \widget{name} or ::widget[name] or \begin{widget}{name}...\end{widget}
    const beginWidgetMatch = trimmed.match(/^\\begin\{widget\}\{([\w-]+)\}/)
    if (beginWidgetMatch) {
      nodes.push({ type: 'widget', name: beginWidgetMatch[1] })
      i++
      while (i < lines.length && !lines[i].trim().startsWith('\\end{widget}')) {
        i++
      }
      if (i < lines.length && lines[i].trim().startsWith('\\end{widget}')) {
        i++
      }
      continue
    }

    const widgetMatch = trimmed.match(/^\\widget\{([\w-]+)\}$/) || trimmed.match(/^::widget\[([\w-]+)\]$/)
    if (widgetMatch) {
      nodes.push({ type: 'widget', name: widgetMatch[1] })
      i++
      continue
    }

    // 7b. Excalidraw Sketch / Figure directive: \sketch{/path/to/diagram.svg}{Caption} or \figure{...}{...}
    const inlineSketchMatch = trimmed.match(/^\\(?:sketch|figure)\{([^}]+)\}(?:\{([^}]+)\})?/)
    if (inlineSketchMatch) {
      nodes.push({
        type: 'figure',
        src: inlineSketchMatch[1].trim(),
        caption: inlineSketchMatch[2] ? inlineSketchMatch[2].trim() : undefined,
      })
      i++
      continue
    }

    const beginSketchMatch = trimmed.match(/^\\begin\{(?:sketch|figure)\}\{([^}]+)\}(?:\{([^}]+)\})?/)
    if (beginSketchMatch) {
      nodes.push({
        type: 'figure',
        src: beginSketchMatch[1].trim(),
        caption: beginSketchMatch[2] ? beginSketchMatch[2].trim() : undefined,
      })
      i++
      while (i < lines.length && !lines[i].trim().match(/^\\end\{(?:sketch|figure)\}/)) {
        i++
      }
      if (i < lines.length && lines[i].trim().match(/^\\end\{(?:sketch|figure)\}/)) {
        i++
      }
      continue
    }

    // 8. Math Decoder directive: \mathdecoder{id} or ::math-decoder[id] or \begin{decoder}{id}...\end{decoder}
    const beginDecoderMatch = trimmed.match(/^\\begin\{decoder\}\{([\w-]+)\}/)
    if (beginDecoderMatch) {
      nodes.push({ type: 'math_decoder', id: beginDecoderMatch[1] })
      i++
      while (i < lines.length && !lines[i].trim().startsWith('\\end{decoder}')) {
        i++
      }
      if (i < lines.length && lines[i].trim().startsWith('\\end{decoder}')) {
        i++
      }
      continue
    }

    const decoderMatch = trimmed.match(/^\\mathdecoder\{([\w-]+)\}$/) || trimmed.match(/^::math-decoder\[([\w-]+)\]$/)
    if (decoderMatch) {
      nodes.push({ type: 'math_decoder', id: decoderMatch[1] })
      i++
      continue
    }

    // 9. LaTeX Callouts: \begin{note}{Title} ... \end{note} / \begin{note}{kind}{Title} / tip / warning / theorem / definition
    // Fully recursive environment parser
    const calloutEnvMatch = trimmed.match(/^\\begin\{(note|tip|warning|theorem|definition)\}(?:\{([^}]+)\})?(?:\{([^}]+)\})?/)
    if (calloutEnvMatch) {
      const envKind = calloutEnvMatch[1]
      let kind: 'note' | 'tip' | 'warning' =
        envKind === 'tip' ? 'tip' : envKind === 'warning' ? 'warning' : 'note'
      let rawTitle = ''

      if (calloutEnvMatch[3]) {
        // Two arguments: \begin{note}{kind}{Title}
        const explicitKind = calloutEnvMatch[2].toLowerCase()
        if (explicitKind === 'tip' || explicitKind === 'warning' || explicitKind === 'note') {
          kind = explicitKind
        }
        rawTitle = calloutEnvMatch[3]
      } else if (calloutEnvMatch[2]) {
        // Single argument: \begin{note}{Title}
        rawTitle = calloutEnvMatch[2]
      } else {
        rawTitle = envKind.charAt(0).toUpperCase() + envKind.slice(1)
      }
      
      i++
      const innerLines: string[] = []
      let depth = 1
      while (i < lines.length) {
        const l = lines[i]
        const lTrim = l.trim()
        if (lTrim.match(new RegExp(`^\\\\begin\\{${envKind}\\}`))) {
          depth++
        } else if (lTrim.match(new RegExp(`^\\\\end\\{${envKind}\\}`))) {
          depth--
          if (depth === 0) {
            i++
            break
          }
        }
        innerLines.push(l)
        i++
      }

      const children = parseLatexNodes(innerLines.join('\n'))
      nodes.push({ type: 'callout', kind, title: rawTitle, children })
      continue
    }

    // 9b. LaTeX Self-Check: \begin{check}{Question Title} ... \end{check}
    const checkMatch = trimmed.match(/^\\begin\{check\}(\{([^}]+)\})?/)
    if (checkMatch) {
      const promptTitle = checkMatch[2] || 'Check your understanding'
      i++
      const promptLines: string[] = []
      const options: string[] = []
      let correctIndex = 0
      let explanation = ''

      while (i < lines.length) {
        const l = lines[i]
        const lTrim = l.trim()
        if (lTrim.startsWith('\\end{check}')) {
          i++
          break
        }
        if (lTrim.startsWith('\\item')) {
          let optText = lTrim.replace(/^\\item\s*/, '')
          if (optText.includes('[correct]')) {
            correctIndex = options.length
            optText = optText.replace(/\[correct\]/, '').trim()
          }
          options.push(optText)
        } else if (lTrim.startsWith('\\explanation{')) {
          const expMatch = lTrim.match(/^\\explanation\{([^}]+)\}/)
          if (expMatch) {
            explanation = expMatch[1]
          } else {
            explanation = lTrim.replace(/^\\explanation\{/, '').replace(/\}$/, '')
          }
        } else if (options.length === 0 && lTrim.length > 0) {
          promptLines.push(lTrim)
        }
        i++
      }

      const fullQuestion =
        promptLines.length > 0
          ? `${promptTitle}: ${promptLines.join(' ')}`
          : promptTitle

      nodes.push({
        type: 'check',
        question: fullQuestion,
        options,
        correctIndex,
        explanation: explanation || 'Great job understanding this concept!',
      })
      continue
    }

    // 10. Markdown Callout: > [!note] Title \n > Body
    if (trimmed.startsWith('> [!')) {
      const match = trimmed.match(/^>\s*\[!(note|tip|warning)\]\s*(.*)$/i)
      const kind = (match ? match[1].toLowerCase() : 'note') as 'note' | 'tip' | 'warning'
      const title = match ? match[2] : ''
      const innerLines: string[] = []
      i++
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        innerLines.push(lines[i].replace(/^>\s?/, ''))
        i++
      }
      const children = parseLatexNodes(innerLines.join('\n'))
      const fallbackTitle = title || (kind.charAt(0).toUpperCase() + kind.slice(1))
      nodes.push({ type: 'callout', kind, title: fallbackTitle, children })
      continue
    }

    // 11. LaTeX Headings: \section{...}, \subsection{...}, \subsubsection{...}, \paragraph{...}
    const heading = parseLatexHeading(trimmed)
    if (heading) {
      const { level, text, rest } = heading
      const cleanHeading = stripLatexFormatting(text)
      const id = cleanHeading.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-')

      // Suppress heading if it duplicates the chapter title
      const norm = cleanHeading.toLowerCase().replace(/[^\w\s-]/g, '').trim()
      if (normalizedChapterTitle && norm === normalizedChapterTitle) {
        if (rest && !rest.startsWith('%')) {
          lines[i] = rest
        } else {
          i++
        }
        continue
      }

      nodes.push({ type: 'heading', level, text, id })
      if (rest && !rest.startsWith('%')) {
        lines[i] = rest
      } else {
        i++
      }
      continue
    }

    // 12. Markdown Headings: #, ##, ###
    if (rawLine.startsWith('#')) {
      const match = rawLine.match(/^(#{1,6})\s+(.*)$/)
      if (match) {
        const level = match[1].length
        const text = match[2]
        const id = text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-')

        // Suppress heading if it duplicates the chapter title
        const norm = text.toLowerCase().replace(/[^\w\s-]/g, '').trim()
        if (normalizedChapterTitle && norm === normalizedChapterTitle) {
          i++
          continue
        }

        nodes.push({ type: 'heading', level, text, id })
        i++
        continue
      }
    }

    // 13. LaTeX Lists: \begin{itemize} or \begin{enumerate}
    // Supports nested code blocks, formulas, environments, and rich item contents
    if (trimmed.startsWith('\\begin{itemize}') || trimmed.startsWith('\\begin{enumerate}')) {
      const isOrdered = trimmed.startsWith('\\begin{enumerate}')
      const envName = isOrdered ? 'enumerate' : 'itemize'
      i++
      const listLines: string[] = []
      let depth = 1
      while (i < lines.length) {
        const l = lines[i]
        const lTrim = l.trim()
        if (lTrim.startsWith(`\\begin{${envName}}`)) {
          depth++
        } else if (lTrim.startsWith(`\\end{${envName}}`)) {
          depth--
          if (depth === 0) {
            i++
            break
          }
        }
        listLines.push(l)
        i++
      }

      const items: Array<{ text: string; children?: AstNode[] }> = []
      let currentItemText = ''
      let currentItemNestedLines: string[] = []
      let inNestedEnv = false
      let nestedEnvName = ''
      let nestedDepth = 0
      let inCodeFence = false

      const flushItem = () => {
        if (!currentItemText && currentItemNestedLines.length === 0) return

        let cleanText = currentItemText.trim()
        const extractedCodeNodes: AstNode[] = []

        // Safety net: extract any \begin{code} ... \end{code} that might have been merged into text
        const codeBlockRegex = /\\begin\{code\}(?:\{([^}]+)\})?([\s\S]*?)\\end\{code\}/g
        if (codeBlockRegex.test(cleanText)) {
          codeBlockRegex.lastIndex = 0
          cleanText = cleanText
            .replace(codeBlockRegex, (_, lang, code) => {
              extractedCodeNodes.push({
                type: 'code',
                language: lang || 'assembly',
                code: code.trim(),
              })
              return ''
            })
            .trim()
        }

        const parsedChildren =
          currentItemNestedLines.length > 0
            ? parseLatexNodes(currentItemNestedLines.join('\n'))
            : []

        const allChildren = [...extractedCodeNodes, ...parsedChildren]

        items.push({
          text: cleanText,
          children: allChildren.length > 0 ? allChildren : undefined,
        })

        currentItemText = ''
        currentItemNestedLines = []
        inNestedEnv = false
        nestedEnvName = ''
        nestedDepth = 0
        inCodeFence = false
      }

      for (const line of listLines) {
        const lTrim = line.trim()

        // Markdown code fence toggle
        if (inCodeFence) {
          currentItemNestedLines.push(line)
          if (lTrim.startsWith('```')) {
            inCodeFence = false
          }
          continue
        }

        if (lTrim.startsWith('```')) {
          inCodeFence = true
          currentItemNestedLines.push(line)
          continue
        }

        // Inside a nested LaTeX environment
        if (inNestedEnv) {
          currentItemNestedLines.push(line)
          if (lTrim.match(new RegExp(`^\\\\begin\\{${nestedEnvName}\\}`))) {
            nestedDepth++
          } else if (lTrim.match(new RegExp(`^\\\\end\\{${nestedEnvName}\\}`))) {
            nestedDepth--
            if (nestedDepth === 0) {
              inNestedEnv = false
              nestedEnvName = ''
            }
          }
          continue
        }

        // Entering any LaTeX environment (code, itemize, enumerate, note, tip, warning, lstlisting, widget, etc.)
        const beginMatch = lTrim.match(/^\\begin\{([a-zA-Z0-9_-]+)\}/)
        if (beginMatch) {
          inNestedEnv = true
          nestedEnvName = beginMatch[1]
          nestedDepth = 1
          currentItemNestedLines.push(line)
          // Handle single-line \begin{...}...\end{...}
          if (lTrim.match(new RegExp(`\\\\end\\{${nestedEnvName}\\}`))) {
            inNestedEnv = false
            nestedEnvName = ''
            nestedDepth = 0
          }
          continue
        }

        // Display math inside item
        if (lTrim.startsWith('\\[') || lTrim.startsWith('$$')) {
          currentItemNestedLines.push(line)
          continue
        }

        // Interactive widget inside item
        if (lTrim.startsWith('\\widget') || lTrim.startsWith('::widget')) {
          currentItemNestedLines.push(line)
          continue
        }

        // New list item
        if (lTrim.startsWith('\\item')) {
          flushItem()
          const itemContent = lTrim.replace(/^\\item\s*/, '')
          // If item content starts immediately with \begin{...}
          const itemBeginMatch = itemContent.match(/^\\begin\{([a-zA-Z0-9_-]+)\}/)
          if (itemBeginMatch) {
            inNestedEnv = true
            nestedEnvName = itemBeginMatch[1]
            nestedDepth = 1
            currentItemNestedLines.push(itemContent)
            if (itemContent.match(new RegExp(`\\\\end\\{${nestedEnvName}\\}`))) {
              inNestedEnv = false
              nestedEnvName = ''
              nestedDepth = 0
            }
          } else {
            currentItemText = itemContent
          }
          continue
        }

        // If we already started collecting nested blocks, keep collecting
        if (currentItemNestedLines.length > 0) {
          currentItemNestedLines.push(line)
        } else {
          // Regular continuation text
          if (currentItemText) {
            currentItemText += ' ' + lTrim
          } else {
            currentItemText = lTrim
          }
        }
      }

      flushItem()

      nodes.push({ type: 'list', ordered: isOrdered, items })
      continue
    }

    // 14. Markdown Bullet / Numbered lists
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const items: Array<{ text: string; children?: AstNode[] }> = []
      while (i < lines.length && (lines[i].trim().startsWith('- ') || lines[i].trim().startsWith('* '))) {
        items.push({ text: lines[i].trim().slice(2) })
        i++
      }
      nodes.push({ type: 'list', ordered: false, items })
      continue
    }

    // 15. Regular Paragraph
    let pText = trimmed
    i++
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('%') &&
      !lines[i].trim().startsWith('\\section') &&
      !lines[i].trim().startsWith('\\subsection') &&
      !lines[i].trim().startsWith('\\subsubsection') &&
      !lines[i].trim().startsWith('\\paragraph') &&
      !parseLatexHeading(lines[i].trim()) &&
      !lines[i].trim().startsWith('\\[') &&
      !lines[i].trim().startsWith('\\begin') &&
      !lines[i].trim().startsWith('\\end') &&
      !lines[i].trim().startsWith('\\widget') &&
      !lines[i].trim().startsWith('\\mathdecoder') &&
      !lines[i].startsWith('#') &&
      !lines[i].trim().startsWith('$$') &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('::') &&
      !lines[i].trim().startsWith('>') &&
      !lines[i].trim().startsWith('- ') &&
      !lines[i].trim().startsWith('* ') &&
      !lines[i].trim().startsWith('|')
    ) {
      pText += ' ' + lines[i].trim()
      i++
    }

    // Check if the paragraph has display math \[ ... \] inside it
    if (pText.includes('\\[') && pText.includes('\\]')) {
      const pSegments = pText.split(/(\\\[[\s\S]*?\\\])/g)
      for (const seg of pSegments) {
        const segTrim = seg.trim()
        if (!segTrim) continue
        if (segTrim.startsWith('\\[') && segTrim.endsWith('\\]')) {
          const form = segTrim.slice(2, -2).trim()
          const tableData = parseLatexTable(form)
          if (tableData) {
            nodes.push({ type: 'table', headers: tableData.headers, rows: tableData.rows })
          } else {
            nodes.push({ type: 'display_math', formula: form })
          }
        } else {
          nodes.push({ type: 'paragraph', text: segTrim })
        }
      }
    } else {
      nodes.push({ type: 'paragraph', text: pText })
    }
  }

  return nodes
}

function renderCodeContent(code: string, language: string): React.ReactNode {
  const lines = code.split('\n')
  const isAssembly = /^(assembly|asm|8085|8086|x86)$/i.test(language)

  return (
    <div className="font-mono text-[12.5px] leading-relaxed p-4 overflow-x-auto select-text">
      {lines.map((line, lIdx) => {
        let commentIdx = -1
        if (isAssembly) {
          commentIdx = line.indexOf(';')
          if (commentIdx === -1) commentIdx = line.indexOf('//')
        } else {
          commentIdx = line.indexOf('#')
          if (commentIdx === -1) commentIdx = line.indexOf('//')
        }

        let mainPart = line
        let commentPart = ''
        if (commentIdx !== -1) {
          mainPart = line.slice(0, commentIdx)
          commentPart = line.slice(commentIdx)
        }

        const asmTokenRegex = /(".*?"|'.*?'|\b(?:MOV|MVI|LXI|LDA|STA|LHLD|SHLD|LDAX|STAX|XCHG|PUSH|POP|INX|DCX|INR|DCR|ADD|ADI|ADC|ACI|SUB|SUI|SBB|SBI|DAA|DAD|ANA|ANI|ORA|ORI|XRA|XRI|CMP|CPI|RLC|RRC|RAL|RAR|CMA|CMC|STC|JMP|JC|JNC|JZ|JNZ|JP|JM|JPE|JPO|CALL|CC|CNC|CZ|CNZ|CP|CM|CPE|CPO|RET|RC|RNC|RZ|RNZ|RP|RM|RPE|RPO|PCHL|RST|EI|DI|SIM|RIM|NOP|HLT|LEA|CLD|STD|REP|MOVSB|MOVSW|LOOP|LOOPZ|LOOPNZ|INT|IRET)\b|\b(?:A|B|C|D|E|H|L|M|PSW|SP|PC|AX|BX|CX|DX|SI|DI|BP|CS|DS|SS|ES|IP|AL|AH|BL|BH|CL|CH|DL|DH|R0|R1|R2|R3|R4|R5|R6|R7|DPTR|ACC)\b|\b0x[0-9a-fA-F]+\b|\b[0-9][0-9a-fA-F]*[hH]\b|\b\d+\b)/g

        const pyTokenRegex = /(".*?"|'.*?'|\b(?:def|return|if|else|elif|for|in|and|or|not|True|False|None|import|from|class|while)\b|\b(?:float|int|str|bool|list|dict|void|double)\b|\b\d+(?:\.\d+)?\b)/g

        const tokens = mainPart.split(isAssembly ? asmTokenRegex : pyTokenRegex)

        return (
          <div key={lIdx} className="table-row">
            <span className="table-cell select-none pr-4 text-right text-zinc-400/50 dark:text-zinc-600 font-mono text-[11px] w-6">
              {lIdx + 1}
            </span>
            <span className="table-cell whitespace-pre">
              {tokens.map((tok, tIdx) => {
                if (!tok) return null
                if (tok.startsWith('"') || tok.startsWith("'")) {
                  return (
                    <span key={tIdx} className="text-emerald-700 dark:text-emerald-400">
                      {tok}
                    </span>
                  )
                }
                if (isAssembly) {
                  if (
                    /^(MOV|MVI|LXI|LDA|STA|LHLD|SHLD|LDAX|STAX|XCHG|PUSH|POP|INX|DCX|INR|DCR|ADD|ADI|ADC|ACI|SUB|SUI|SBB|SBI|DAA|DAD|ANA|ANI|ORA|ORI|XRA|XRI|CMP|CPI|RLC|RRC|RAL|RAR|CMA|CMC|STC|JMP|JC|JNC|JZ|JNZ|JP|JM|JPE|JPO|CALL|CC|CNC|CZ|CNZ|CP|CM|CPE|CPO|RET|RC|RNC|RZ|RNZ|RP|RM|RPE|RPO|PCHL|RST|EI|DI|SIM|RIM|NOP|HLT|LEA|CLD|STD|REP|MOVSB|MOVSW|LOOP|LOOPZ|LOOPNZ|INT|IRET)$/i.test(
                      tok
                    )
                  ) {
                    return (
                      <span key={tIdx} className="font-semibold text-blue-700 dark:text-blue-400">
                        {tok}
                      </span>
                    )
                  }
                  if (
                    /^(A|B|C|D|E|H|L|M|PSW|SP|PC|AX|BX|CX|DX|SI|DI|BP|CS|DS|SS|ES|IP|AL|AH|BL|BH|CL|CH|DL|DH|R0|R1|R2|R3|R4|R5|R6|R7|DPTR|ACC)$/i.test(
                      tok
                    )
                  ) {
                    return (
                      <span key={tIdx} className="font-medium text-purple-700 dark:text-purple-400">
                        {tok}
                      </span>
                    )
                  }
                  if (/^(0x[0-9a-fA-F]+|[0-9][0-9a-fA-F]*[hH]|\d+)$/i.test(tok)) {
                    return (
                      <span key={tIdx} className="text-amber-700 dark:text-amber-400">
                        {tok}
                      </span>
                    )
                  }
                } else {
                  if (
                    /^(def|return|if|else|elif|for|in|and|or|not|True|False|None|import|from|class|while)$/.test(
                      tok
                    )
                  ) {
                    return (
                      <span key={tIdx} className="font-medium text-blue-700 dark:text-blue-400">
                        {tok}
                      </span>
                    )
                  }
                  if (/^(float|int|str|bool|list|dict|void|double)$/.test(tok)) {
                    return (
                      <span key={tIdx} className="text-teal-700 dark:text-teal-400">
                        {tok}
                      </span>
                    )
                  }
                  if (/^\d+(?:\.\d+)?$/.test(tok)) {
                    return (
                      <span key={tIdx} className="text-amber-700 dark:text-amber-400">
                        {tok}
                      </span>
                    )
                  }
                }
                return (
                  <span key={tIdx} className="text-zinc-800 dark:text-zinc-200">
                    {tok}
                  </span>
                )
              })}
              {commentPart && (
                <span className="text-zinc-400 dark:text-zinc-500 italic">
                  {commentPart}
                </span>
              )}
            </span>
          </div>
        )
      })}
    </div>
  )
}

/**
 * Recursive renderer for AST nodes.
 */
const widgets: Record<string, React.ComponentType> = {
  '8085-pinout': Interactive8085Pinout,
  'interactive-8085-pinout': Interactive8085Pinout,
  '8085-timing': Interactive8085Timing,
  'interactive-8085-timing': Interactive8085Timing,
  '8086-segmentation': Interactive8086Segmentation,
  'interactive-8086-segmentation': Interactive8086Segmentation,
  '8255-control-word': Interactive8255ControlWord,
  'interactive-8255-control-word': Interactive8255ControlWord,
  '8051-ram': Interactive8051Ram,
  'interactive-8051-ram': Interactive8051Ram,
  '8257-dma': Interactive8257Dma,
  'interactive-8257-dma': Interactive8257Dma,
  'memory-mapping': InteractiveMemoryMapping,
  'interactive-memory-mapping': InteractiveMemoryMapping,
  '8085-interrupts': Interactive8085Interrupts,
  'interactive-8085-interrupts': Interactive8085Interrupts,
  '8051-timers': Interactive8051Timers,
  'interactive-8051-timers': Interactive8051Timers,
}

function DisplayMath({ formula, showFormulas }: { formula: string; showFormulas: boolean }) {
  if (showFormulas) {
    try {
      const html = katex.renderToString(formula, { displayMode: true, throwOnError: false })
      return <div className="ws-equation" dangerouslySetInnerHTML={{ __html: html }} />
    } catch {
      // Preserve the source if a formula cannot be typeset.
    }
  }

  return <pre className="ws-equation"><code>{formula}</code></pre>
}

function CodeExample({ code, language, highlightCode }: {
  code: string
  language: string
  highlightCode: boolean
}) {
  const { error } = useToast()
  const [copied, setCopied] = React.useState(false)
  const timeout = React.useRef<ReturnType<typeof setTimeout>>(undefined)

  React.useEffect(() => () => clearTimeout(timeout.current), [])

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      clearTimeout(timeout.current)
      timeout.current = setTimeout(() => setCopied(false), 1800)
    } catch {
      error('Could not copy the code', 'Select the code to copy it manually.')
    }
  }

  return (
    <div className="ws-code-example">
      <div className="ws-code-bar">
        <span className="ws-mono">{language}</span>
        <button type="button" className="ws-button" onClick={copy}>
          {copied ? <IconCheck /> : <IconCopy />} {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      {highlightCode ? renderCodeContent(code, language) : <pre className="ws-plain-code"><code>{code}</code></pre>}
    </div>
  )
}

interface ReadingOptions {
  edits?: ServedEdit[]
  decoders: DecodersMap
  showFormulas: boolean
  highlightCode: boolean
}

function renderAstNodes(nodes: AstNode[], options: ReadingOptions): React.ReactNode {
  const { decoders, showFormulas, highlightCode } = options
  const renderText = (text: string) => renderInlineLatex(text, showFormulas)

  return nodes.map((node, index) => {
    switch (node.type) {
      case 'heading': {
        const Heading = node.level <= 2 ? 'h2' : node.level === 3 ? 'h3' : 'h4'
        return <Heading key={index} id={node.id}>{renderText(node.text)}</Heading>
      }
      case 'paragraph': {
        const key = blockKey(index, node.text)
        const original = <p data-edit-key={key} data-edit-source={node.text}>{renderText(node.text)}</p>
        const edit = options.edits?.find((edit) => edit.blockKey === key && edit.original === node.text)
        return edit ? <CommunityEdit key={index} edit={edit} original={original}><p>{renderText(edit.replacement)}</p></CommunityEdit> : <React.Fragment key={index}>{original}</React.Fragment>
      }
      case 'display_math':
        return <DisplayMath key={index} formula={node.formula} showFormulas={showFormulas} />
      case 'table':
        return (
          <div
            key={index}
            className="ws-table-wrapper my-6 overflow-x-auto rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 shadow-2xs font-sans"
          >
            <table className="w-full text-left text-xs sm:text-[13px] border-collapse">
              <thead>
                <tr className="border-b border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-800/60 font-semibold text-zinc-900 dark:text-zinc-100">
                  {node.headers.map((h, hIdx) => (
                    <th key={hIdx} className="px-4 py-2.5 whitespace-nowrap">
                      {renderText(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                {node.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-4 py-2.5 text-zinc-700 dark:text-zinc-300 leading-relaxed align-top">
                        {renderText(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      case 'code':
        return <CodeExample key={index} code={node.code} language={node.language} highlightCode={highlightCode} />
      case 'figure':
        return (
          <EditableFigure key={index} node={node} index={index} edits={options.edits}>
          <figure className="ws-sketch-figure" data-edit-key={blockKey(index,node.src)} data-edit-source={node.src}>
            <div className="ws-sketch-card">
              <img
                src={node.src}
                alt={node.alt || node.caption || 'Excalidraw technical diagram'}
                loading="lazy"
              />
            </div>
            {node.caption && (
              <figcaption className="ws-sketch-caption">
                {renderText(node.caption)}
              </figcaption>
            )}
          </figure>
          </EditableFigure>
        )
      case 'callout': {
        const Icon = node.kind === 'warning' ? IconAlertTriangle : node.kind === 'tip' ? IconCheck : IconInfo
        return (
          <aside key={index} className="ws-reading-note" data-kind={node.kind}>
            <Icon size={18} />
            <div>
              <strong>{node.title}</strong>
              <div className="ws-reading-note-body">{renderAstNodes(node.children, { ...options, edits: [] })}</div>
            </div>
          </aside>
        )
      }
      case 'list': {
        const List = node.ordered ? 'ol' : 'ul'
        return (
          <List key={index} className="ws-doc-list">
            {node.items.map((item, itemIndex) => (
              <li key={itemIndex}>
                {renderText(item.text)}
                {item.children && renderAstNodes(item.children, options)}
              </li>
            ))}
          </List>
        )
      }
      case 'widget': {
        const Widget = widgets[node.name]
        if (!Widget) return null
        const key = blockKey(index,node.name)
        const original = <div className="ws-experiment" data-edit-key={key} data-edit-source={node.name}><Widget /></div>
        const edit = options.edits?.find((edit)=>edit.blockKey===key && edit.original===node.name)
        return edit ? <CommunityEdit key={index} edit={edit} original={original}><figure><img src={edit.replacement} alt="Community illustration" loading="lazy" referrerPolicy="no-referrer" /></figure></CommunityEdit> : <React.Fragment key={index}>{original}</React.Fragment>
      }
      case 'math_decoder': {
        const decoder = decoders[node.id]
        return decoder ? <MathDecoder key={index} {...decoder} showFormulas={showFormulas} /> : null
      }
      case 'check':
        return (
          <SelfCheck key={index} question={node.question} options={node.options}
            correctIndex={node.correctIndex} explanation={node.explanation} renderText={renderText} />
        )
    }
  })
}

function EditableFigure({ node, index, edits, children }: { node: Extract<AstNode,{type:'figure'}>; index:number; edits?:ServedEdit[]; children:React.ReactNode }) {
  const edit=edits?.find((edit)=>edit.blockKey===blockKey(index,node.src)&&edit.original===node.src)
  return edit ? <CommunityEdit edit={edit} original={children}><figure className="ws-sketch-figure"><img src={edit.replacement} alt={node.alt||node.caption||'Community illustration'} loading="lazy" referrerPolicy="no-referrer" />{node.caption&&<figcaption>{node.caption}</figcaption>}</figure></CommunityEdit> : children
}

export function DocumentCompiler({
  edits,
  source = '',
  nodes,
  decoders = {},
  chapterTitle,
  className,
  showFormulas = true,
  highlightCode = true,
}: DocumentCompilerProps) {
  const parsed = React.useMemo(() => nodes ?? parseLatexNodes(source, chapterTitle), [nodes, source, chapterTitle])

  return (
    <div className={cn('ws-document', className)}>
      {renderAstNodes(parsed, { decoders, showFormulas, highlightCode, edits })}
    </div>
  )
}
