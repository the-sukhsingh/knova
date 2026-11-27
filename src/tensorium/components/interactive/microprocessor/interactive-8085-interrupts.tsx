import * as React from 'react'
import { Button } from '../../ui/button'
import { cn } from '../../../lib/utils'
import { IconRotateCcw } from '../../ui/icons'

interface InterruptDef {
  name: string
  vectorAddr: string
  type: 'Vectored' | 'Non-Vectored'
  triggerType: 'Edge + Level' | 'Rising Edge' | 'High Level' | 'Level'
  priority: number
  maskable: boolean
  description: string
}

const INTERRUPTS: InterruptDef[] = [
  {
    name: 'TRAP (RST 4.5)',
    vectorAddr: '0024H',
    type: 'Vectored',
    triggerType: 'Edge + Level',
    priority: 1,
    maskable: false,
    description: 'Highest priority. Non-maskable: cannot be disabled by DI or SIM. Edge + level sensitive to reject false spikes.',
  },
  {
    name: 'RST 7.5',
    vectorAddr: '003CH',
    type: 'Vectored',
    triggerType: 'Rising Edge',
    priority: 2,
    maskable: true,
    description: 'Rising edge-triggered. Latched into an internal D flip-flop until serviced, cleared by reset, or reset via SIM Bit 4 (R7.5).',
  },
  {
    name: 'RST 6.5',
    vectorAddr: '0034H',
    type: 'Vectored',
    triggerType: 'High Level',
    priority: 3,
    maskable: true,
    description: 'Level-sensitive. Must remain HIGH until sampled during penultimate T-state of current instruction cycle.',
  },
  {
    name: 'RST 5.5',
    vectorAddr: '002CH',
    type: 'Vectored',
    triggerType: 'High Level',
    priority: 4,
    maskable: true,
    description: 'Level-sensitive maskable interrupt.',
  },
  {
    name: 'INTR',
    vectorAddr: 'External Call',
    type: 'Non-Vectored',
    triggerType: 'Level',
    priority: 5,
    maskable: true,
    description: 'Lowest priority. Non-vectored: CPU issues INTA\' strobe; interrupting peripheral must place opcode (e.g. CALL or RST n) on data bus.',
  },
]

export function Interactive8085Interrupts() {
  const [globalIe, setGlobalIe] = React.useState<boolean>(true) // EI (1) vs DI (0)
  const [m75, setM75] = React.useState<boolean>(false) // 0: unmasked, 1: masked
  const [m65, setM65] = React.useState<boolean>(false)
  const [m55, setM55] = React.useState<boolean>(false)
  const [pending75, setPending75] = React.useState<boolean>(false)
  const [activeVector, setActiveVector] = React.useState<string | null>(null)
  const [statusLog, setStatusLog] = React.useState<string>('CPU ready in EI (Interrupts Enabled) state.')

  // Compute SIM Register byte
  const simByte = React.useMemo(() => {
    // Bit 7: SOD (0), Bit 6: SOE (0), Bit 5: X (0), Bit 4: R7.5 (0), Bit 3: MSE (1), Bit 2: M7.5, Bit 1: M6.5, Bit 0: M5.5
    return (1 << 3) | ((m75 ? 1 : 0) << 2) | ((m65 ? 1 : 0) << 1) | (m55 ? 1 : 0)
  }, [m75, m65, m55])

  // Trigger Interrupt handler
  const triggerInterrupt = (name: string) => {
    if (name.includes('TRAP')) {
      setActiveVector('0024H (TRAP ISR)')
      setStatusLog('TRAP triggered! Non-maskable: CPU vectors unconditionally to 0024H regardless of EI/DI or masks.')
      return
    }

    if (!globalIe) {
      if (name === 'RST 7.5') setPending75(true)
      setStatusLog(`${name} blocked! Global interrupt flag is DISABLED (DI). ${name === 'RST 7.5' ? 'RST 7.5 latched in internal flip-flop.' : ''}`)
      return
    }

    if (name === 'RST 7.5') {
      if (m75) {
        setPending75(true)
        setStatusLog('RST 7.5 masked by SIM (M7.5=1). Request latched in internal D flip-flop, pending unmasking.')
      } else {
        setPending75(false)
        setActiveVector('003CH (RST 7.5 ISR)')
        setStatusLog('RST 7.5 accepted! CPU clears internal flip-flop and vectors to 003CH.')
      }
      return
    }

    if (name === 'RST 6.5') {
      if (m65) {
        setStatusLog('RST 6.5 rejected! Masked by SIM (M6.5=1). Level interrupt is ignored.')
      } else {
        setActiveVector('0034H (RST 6.5 ISR)')
        setStatusLog('RST 6.5 accepted! CPU vectors to 0034H.')
      }
      return
    }

    if (name === 'RST 5.5') {
      if (m55) {
        setStatusLog('RST 5.5 rejected! Masked by SIM (M5.5=1).')
      } else {
        setActiveVector('002CH (RST 5.5 ISR)')
        setStatusLog('RST 5.5 accepted! CPU vectors to 002CH.')
      }
      return
    }

    if (name === 'INTR') {
      setActiveVector('CALL 4000H (Supplied via INTA\')')
      setStatusLog('INTR acknowledged! CPU pulses INTA\' low; external 8259 PIC places CALL 4000H onto data bus.')
    }
  }

  const resetAll = () => {
    setGlobalIe(true)
    setM75(false)
    setM65(false)
    setM55(false)
    setPending75(false)
    setActiveVector(null)
    setStatusLog('Interrupt subsystem reset to initial enabled state.')
  }

  return (
    <div className="my-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-[#fafafa] dark:bg-[#18181b]/70 p-5 md:p-6 shadow-xs font-sans">
      {/* Header */}
      <div className="pb-4 border-b border-zinc-200/70 dark:border-zinc-800 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-zinc-500 dark:text-zinc-400">
            Interrupt Priority & Masking Engine
          </span>
          <h3 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
            Intel 8085 Interrupt System & SIM / RIM Register Flow
          </h3>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
            Test hardware interrupts against the priority ladder, toggle SIM mask bits, and observe CPU vector branching.
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={resetAll}
          className="h-8 px-2.5 text-xs self-start sm:self-auto font-mono"
        >
          <IconRotateCcw size={13} className="mr-1.5" />
          <span>Reset</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Left: Controls & SIM Register Builder */}
        <div className="md:col-span-7 bg-white dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800 p-5 rounded-xl font-mono text-xs space-y-4 shadow-2xs">
          {/* Global EI / DI toggle */}
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <div>
              <span className="font-semibold text-zinc-900 dark:text-zinc-100 font-sans block">
                Global Interrupt Enable (IE)
              </span>
              <span className="text-[11px] text-zinc-500 font-sans">
                Controls maskable interrupt gate (EI / DI instructions)
              </span>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setGlobalIe(true)}
                className={cn(
                  'px-3 py-1 rounded-lg border font-mono text-xs transition-colors cursor-pointer',
                  globalIe
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 font-bold shadow-2xs'
                    : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700'
                )}
              >
                EI (IE=1)
              </button>
              <button
                type="button"
                onClick={() => setGlobalIe(false)}
                className={cn(
                  'px-3 py-1 rounded-lg border font-mono text-xs transition-colors cursor-pointer',
                  !globalIe
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 font-bold shadow-2xs'
                    : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700'
                )}
              >
                DI (IE=0)
              </button>
            </div>
          </div>

          {/* SIM (Set Interrupt Mask) Register */}
          <div className="space-y-2">
            <div className="flex items-center justify-between font-sans">
              <span className="font-semibold text-zinc-900 dark:text-zinc-100 text-xs">
                SIM Register Mask Bits (0 = Unmasked, 1 = Masked)
              </span>
              <span className="font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100">
                Word: {simByte.toString(16).toUpperCase().padStart(2, '0')}H
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setM75((p) => !p)}
                className={cn(
                  'p-2.5 rounded-lg border text-left transition-colors cursor-pointer',
                  m75
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-2xs'
                    : 'bg-zinc-50 dark:bg-zinc-800/40 border-zinc-200/80 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200'
                )}
              >
                <div className="text-[10px] opacity-75">Bit 2 (M7.5)</div>
                <div className="font-bold text-xs">{m75 ? 'Masked (1)' : 'Unmasked (0)'}</div>
              </button>

              <button
                type="button"
                onClick={() => setM65((p) => !p)}
                className={cn(
                  'p-2.5 rounded-lg border text-left transition-colors cursor-pointer',
                  m65
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-2xs'
                    : 'bg-zinc-50 dark:bg-zinc-800/40 border-zinc-200/80 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200'
                )}
              >
                <div className="text-[10px] opacity-75">Bit 1 (M6.5)</div>
                <div className="font-bold text-xs">{m65 ? 'Masked (1)' : 'Unmasked (0)'}</div>
              </button>

              <button
                type="button"
                onClick={() => setM55((p) => !p)}
                className={cn(
                  'p-2.5 rounded-lg border text-left transition-colors cursor-pointer',
                  m55
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-2xs'
                    : 'bg-zinc-50 dark:bg-zinc-800/40 border-zinc-200/80 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200'
                )}
              >
                <div className="text-[10px] opacity-75">Bit 0 (M5.5)</div>
                <div className="font-bold text-xs">{m55 ? 'Masked (1)' : 'Unmasked (0)'}</div>
              </button>
            </div>
          </div>

          {/* Trigger Buttons */}
          <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
            <span className="font-semibold text-zinc-900 dark:text-zinc-100 font-sans block">
              Simulate External Pin Trigger:
            </span>
            <div className="flex flex-wrap gap-1.5 font-mono">
              {INTERRUPTS.map((it) => (
                <button
                  key={it.name}
                  type="button"
                  onClick={() => triggerInterrupt(it.name)}
                  className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700/80 text-zinc-800 dark:text-zinc-200 transition-colors cursor-pointer text-xs font-semibold"
                >
                  Fire {it.name.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          {/* Active Vector / Branch Status */}
          <div className="p-3.5 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 rounded-xl flex items-center justify-between shadow-2xs">
            <div>
              <span className="text-[10px] uppercase font-mono tracking-wider opacity-80 block font-medium">
                CPU Interrupt Branch Destination
              </span>
              <div className="text-base font-bold font-mono mt-0.5">
                {activeVector ?? 'Executing Main Program (No Interrupt Service)'}
              </div>
            </div>
            {pending75 && (
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500 text-white font-bold">
                R7.5 Pending FF
              </span>
            )}
          </div>
        </div>

        {/* Right: Priority Hierarchy & Vector Table */}
        <div className="md:col-span-5 space-y-4">
          <div className="p-5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 text-xs shadow-2xs space-y-3">
            <h5 className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm">
              8085 Interrupt Priority Ladder
            </h5>

            <div className="space-y-1.5 font-mono">
              {INTERRUPTS.map((it) => {
                const isMasked = (it.name.includes('7.5') && m75) || (it.name.includes('6.5') && m65) || (it.name.includes('5.5') && m55)
                return (
                  <div
                    key={it.name}
                    className="p-2.5 rounded-lg border border-zinc-200/70 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-sans font-semibold text-zinc-900 dark:text-zinc-100 text-xs">
                        #{it.priority} {it.name}
                      </div>
                      <div className="text-[10px] text-zinc-500">
                        {it.triggerType} · {it.maskable ? (isMasked ? 'MASKED' : 'ENABLED') : 'NON-MASKABLE'}
                      </div>
                    </div>
                    <div className="text-right text-[11px] font-bold text-zinc-900 dark:text-zinc-100">
                      {it.vectorAddr}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Live Status Log */}
            <div className="mt-3 p-3 bg-zinc-50/70 dark:bg-zinc-800/40 border border-zinc-200/70 dark:border-zinc-700/60 rounded-xl space-y-1">
              <span className="font-semibold text-zinc-900 dark:text-zinc-100 block font-sans">
                Interrupt Controller Log:
              </span>
              <p className="text-[11.5px] leading-relaxed text-zinc-600 dark:text-zinc-400 font-sans">
                {statusLog}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
