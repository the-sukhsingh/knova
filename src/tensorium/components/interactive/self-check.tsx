import * as React from 'react'
import { IconRotateCcw } from '../ui/icons'
import { cn } from '../../lib/utils'
import { trackLearningEvent } from '#/lib/flagsmith-client'

export interface SelfCheckProps {
  id?: string
  question: string
  options: string[]
  correctIndex: number
  explanation: string
  renderText?: (text: string) => React.ReactNode
}

export function SelfCheck({
  id,
  question,
  options,
  correctIndex,
  explanation,
  renderText = (text) => text,
}: SelfCheckProps) {
  const groupName = React.useId()
  const firstOption = React.useRef<HTMLInputElement>(null)
  const [selected, setSelected] = React.useState<number | null>(null)
  const [checked, setChecked] = React.useState(false)
  const correct = checked && selected === correctIndex

  function reset() {
    setSelected(null)
    setChecked(false)
    requestAnimationFrame(() => firstOption.current?.focus())
  }

  return (
    <form
      id={id}
      className="my-8 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5 sm:p-6 shadow-xs font-sans not-prose"
      onSubmit={(event) => {
        event.preventDefault()
        if (selected === null) return
        setChecked(true)
        // Experiment metric: fires on the reader's first answer to a quick check.
        void trackLearningEvent(selected === correctIndex ? 'comprehension_passed' : 'comprehension_needs_help')
      }}
    >
      <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
        Try it
      </div>

      <fieldset className="min-w-0">
        <legend className="text-base font-semibold text-zinc-900 dark:text-zinc-100 leading-snug mb-4">
          {renderText(question)}
        </legend>

        <div className="space-y-2">
          {options.map((option, index) => {
            const isSelected = selected === index
            const isCorrect = checked && index === correctIndex
            const isIncorrect = checked && isSelected && index !== correctIndex

            return (
              <label
                key={index}
                className={cn(
                  'flex items-start gap-3 p-3 sm:p-3.5 rounded-xl border text-sm transition-all cursor-pointer select-none',
                  isSelected && !checked
                    ? 'border-zinc-400 dark:border-zinc-500 bg-white dark:bg-zinc-800/80 shadow-2xs'
                    : 'border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 hover:border-zinc-300 dark:hover:border-zinc-700',
                  isCorrect &&
                    'border-emerald-500/80 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100',
                  isIncorrect &&
                    'border-rose-400 bg-rose-50/70 dark:bg-rose-950/30 text-rose-900 dark:text-rose-100'
                )}
              >
                <input
                  ref={index === 0 ? firstOption : undefined}
                  type="radio"
                  name={groupName}
                  checked={isSelected}
                  disabled={checked}
                  onChange={() => setSelected(index)}
                  className="sr-only"
                />
                <span
                  className={cn(
                    'w-4 h-4 rounded-full border flex items-center justify-center shrink-0 mt-0.5 transition-colors',
                    isSelected
                      ? 'border-zinc-900 dark:border-zinc-100'
                      : 'border-zinc-300 dark:border-zinc-600',
                    isCorrect && 'border-emerald-600 bg-emerald-600',
                    isIncorrect && 'border-rose-500 bg-rose-500'
                  )}
                  aria-hidden="true"
                >
                  {isSelected && !checked && (
                    <span className="w-1.5 h-1.5 rounded-full bg-zinc-900 dark:bg-zinc-100" />
                  )}
                  {checked && (isCorrect || isIncorrect) && (
                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                  )}
                </span>
                <span className="flex-1 leading-relaxed text-zinc-800 dark:text-zinc-200">
                  {renderText(option)}
                </span>
                {isCorrect && (
                  <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full bg-emerald-100/70 dark:bg-emerald-900/40 shrink-0">
                    Correct
                  </span>
                )}
                {isIncorrect && (
                  <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 px-2 py-0.5 rounded-full bg-rose-100/70 dark:bg-rose-900/40 shrink-0">
                    Your answer
                  </span>
                )}
              </label>
            )
          })}
        </div>
      </fieldset>

      <div className="flex items-center gap-2 mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800">
        <button
          className={cn(
            'px-4 py-2 rounded-xl text-xs font-medium border transition-colors shadow-2xs',
            selected === null || checked
              ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 border-zinc-200 dark:border-zinc-700/60 cursor-not-allowed'
              : 'bg-white dark:bg-zinc-800 border-zinc-200/90 dark:border-zinc-700 text-zinc-800 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-700/60 cursor-pointer'
          )}
          type="submit"
          disabled={selected === null || checked}
        >
          Check answer
        </button>
        {checked && (
          <button
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white transition-colors"
            type="button"
            onClick={reset}
          >
            <IconRotateCcw size={13} />
            <span>Try again</span>
          </button>
        )}
      </div>

      <div aria-live="polite">
        {checked && (
          <div
            className={cn(
              'mt-4 p-4 rounded-xl text-sm border leading-relaxed',
              correct
                ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/50 text-emerald-900 dark:text-emerald-100'
                : 'bg-zinc-50 dark:bg-zinc-800/40 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
            )}
          >
            <strong className="block font-semibold mb-1">
              {correct ? '✓ Correct answer' : 'Explanation:'}
            </strong>
            <p className="text-zinc-600 dark:text-zinc-400">{renderText(explanation)}</p>
          </div>
        )}
      </div>
    </form>
  )
}
