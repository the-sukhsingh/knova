import * as React from 'react'
import katex from 'katex'
import { cn } from '../../lib/utils'

export interface MathTerm {
  symbol: string
  name: string
  shape: string
  description: string
  highlightColor?: string
}

export interface MathDecoderProps {
  formula: string
  title?: string
  plainEnglish?: string
  terms: MathTerm[]
  className?: string
  showFormulas?: boolean
}

function MathText({ formula, display = false, typeset }: { formula: string; display?: boolean; typeset: boolean }) {
  if (typeset) {
    try {
      const html = katex.renderToString(formula, { displayMode: display, throwOnError: false })
      return <span dangerouslySetInnerHTML={{ __html: html }} />
    } catch {
      // The source remains readable if typesetting fails.
    }
  }

  return <code className="ws-raw-math">{formula}</code>
}

function renderDescription(text: string, typeset: boolean) {
  return text.split(/(\$[^$]+\$)/g).map((part, index) =>
    index % 2 ? <MathText key={index} formula={part.slice(1, -1)} typeset={typeset} /> : part
  )
}

export function MathDecoder({
  formula, title = 'Formula breakdown', plainEnglish, terms, className, showFormulas = true,
}: MathDecoderProps) {
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null)
  const detailsId = React.useId()
  const active = activeIndex !== null ? terms[activeIndex] : undefined

  return (
    <section className={cn('ws-decoder', className)} aria-label={title}>
      <h3>{title}</h3>
      <div className="ws-equation"><MathText formula={formula} display typeset={showFormulas} /></div>
      {plainEnglish && <p>{renderDescription(plainEnglish, showFormulas)}</p>}
      {terms.length > 0 && (
        <div className="ws-decoder-terms" aria-label="Formula terms" role="group">
          {terms.map((term, index) => (
            <button key={`${term.symbol}-${index}`} className="ws-button" type="button"
              aria-pressed={activeIndex === index} aria-controls={detailsId}
              onClick={() => setActiveIndex((current) => current === index ? null : index)}>
              <MathText formula={term.symbol} typeset={showFormulas} /> {term.name}
            </button>
          ))}
        </div>
      )}
      <div id={detailsId} aria-live="polite">
        {active && (
          <div className="ws-decoder-detail">
            <strong>{active.name}</strong>
            <span className="ws-meta">{active.shape}</span>
            <p>{renderDescription(active.description, showFormulas)}</p>
          </div>
        )}
      </div>
    </section>
  )
}
