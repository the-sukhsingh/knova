import * as React from 'react'
import { Button } from '../../ui/button'
import { cn } from '../../../lib/utils'
import { IconRotateCcw } from '../../ui/icons'

export function Interactive8051Timers() {
  const [selectedTimer] = React.useState<0 | 1>(1) // Timer 1 or Timer 0
  const [mode, setMode] = React.useState<number>(2) // Mode 0, 1, 2
  const [cT] = React.useState<boolean>(false) // Timer (0) vs Counter (1)
  const [gate] = React.useState<boolean>(false) // 0: Software control (TRx), 1: Hardware gate (INTx)
  const [th1, setTh1] = React.useState<number>(0xfd) // 253 (FDH = -3 for 9600 baud)
  const [tl1, setTl1] = React.useState<number>(0xfd)
  const [tr1, setTr1] = React.useState<boolean>(false) // Timer Run
  const [tf1, setTf1] = React.useState<boolean>(false) // Timer Overflow Flag
  const [smod] = React.useState<boolean>(false) // SMOD bit in PCON (Double baud)

  // Crystal frequency: 11.0592 MHz
  const fOsc = 11059200
  const timerClock = fOsc / 12 // 921600 Hz

  // Compute TMOD register byte
  const tmodByte = React.useMemo(() => {
    const t1Bits = ((gate ? 1 : 0) << 3) | ((cT ? 1 : 0) << 2) | mode
    return selectedTimer === 1 ? t1Bits << 4 : t1Bits
  }, [gate, cT, mode, selectedTimer])

  // Compute Baud Rate for Mode 2
  const baudRate = React.useMemo(() => {
    const reload = 256 - th1
    if (reload <= 0) return 0
    const multiplier = smod ? 2 : 1
    return Math.round((multiplier * timerClock) / (32 * reload))
  }, [th1, smod, timerClock])

  // Clock tick timer
  React.useEffect(() => {
    if (!tr1) return
    const interval = setInterval(() => {
      setTl1((prev) => {
        if (mode === 2) {
          // 8-bit Auto-Reload
          if (prev >= 255) {
            setTf1(true)
            return th1 // Auto-reload from TH1
          }
          setTf1(false)
          return prev + 1
        } else if (mode === 1) {
          // 16-bit
          if (prev >= 65535) {
            setTf1(true)
            return 0
          }
          setTf1(false)
          return prev + 1
        } else {
          // 13-bit
          if (prev >= 8191) {
            setTf1(true)
            return 0
          }
          setTf1(false)
          return prev + 1
        }
      })
    }, 200)
    return () => clearInterval(interval)
  }, [tr1, mode, th1])

  const stepOnce = () => {
    setTl1((prev) => {
      if (mode === 2) {
        if (prev >= 255) {
          setTf1(true)
          return th1
        }
        setTf1(false)
        return prev + 1
      }
      return prev + 1
    })
  }

  const resetAll = () => {
    setTr1(false)
    setTf1(false)
    setTh1(0xfd)
    setTl1(0xfd)
  }

  const hex2 = (n: number) => n.toString(16).toUpperCase().padStart(2, '0') + 'H'

  return (
    <div className="my-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-[#fafafa] dark:bg-[#18181b]/70 p-5 md:p-6 shadow-xs font-sans">
      {/* Header */}
      <div className="pb-4 border-b border-zinc-200/70 dark:border-zinc-800 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-zinc-500 dark:text-zinc-400">
            Peripherals & Serial Baud Generation
          </span>
          <h3 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
            Intel 8051 Timer / Counter & Baud Rate Generator
          </h3>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
            Configure TMOD register modes, inspect internal 12-clock divider pulses, and witness Mode 2 Auto-Reload generate standard 9600 UART Baud rates.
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

      {/* Preset Modes */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-zinc-100/80 dark:bg-zinc-800/60 rounded-xl text-xs mb-4">
        <span className="text-zinc-500 font-medium px-2">Timer Modes:</span>
        {[
          { m: 1, label: 'Mode 1: 16-Bit General Timer' },
          { m: 2, label: 'Mode 2: 8-Bit Auto-Reload (UART Baud Generator)' },
          { m: 0, label: 'Mode 0: 13-Bit Legacy Timer' },
        ].map((item) => (
          <button
            key={item.m}
            type="button"
            onClick={() => {
              setMode(item.m)
              setTr1(false)
              setTf1(false)
            }}
            className={cn(
              'px-3 py-1.5 rounded-lg border transition-colors cursor-pointer',
              mode === item.m
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 font-semibold shadow-2xs'
                : 'bg-white dark:bg-zinc-900/60 border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Left: TMOD Configuration & Controls */}
        <div className="md:col-span-7 bg-white dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800 p-5 rounded-xl font-mono text-xs space-y-4 shadow-2xs">
          {/* TMOD Register Display */}
          <div className="p-3 bg-zinc-50/70 dark:bg-zinc-800/40 border border-zinc-200/70 dark:border-zinc-700/60 rounded-xl space-y-2">
            <div className="flex items-center justify-between font-sans">
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                TMOD Register (89H)
              </span>
              <span className="font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100">
                Value: {hex2(tmodByte)}
              </span>
            </div>

            <div className="grid grid-cols-8 gap-1 text-center font-mono">
              {[
                { name: 'GATE', val: gate ? 1 : 0 },
                { name: 'C/T\'', val: cT ? 1 : 0 },
                { name: 'M1', val: (mode >> 1) & 1 },
                { name: 'M0', val: mode & 1 },
                { name: 'GATE', val: 0 },
                { name: 'C/T\'', val: 0 },
                { name: 'M1', val: 0 },
                { name: 'M0', val: 0 },
              ].map((b, idx) => (
                <div key={idx} className="p-1 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded">
                  <div className="text-[9px] text-zinc-400">{b.name}</div>
                  <div className="font-bold text-xs mt-0.5 text-zinc-900 dark:text-zinc-100">{b.val}</div>
                </div>
              ))}
            </div>
            <div className="flex justify-between text-[10px] text-zinc-400 font-sans pt-1">
              <span>← Timer 1 Configuration</span>
              <span>Timer 0 Configuration →</span>
            </div>
          </div>

          {/* Mode 2 Reload Value Controls */}
          {mode === 2 && (
            <div className="p-3.5 bg-zinc-50/70 dark:bg-zinc-800/40 border border-zinc-200/70 dark:border-zinc-700/60 rounded-xl space-y-2">
              <div className="flex justify-between items-center font-sans">
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                  TH1 Reload Value (Auto-Reload Source):
                </span>
                <span className="font-mono font-bold text-sm text-zinc-900 dark:text-zinc-100">
                  {hex2(th1)} ({th1} decimal)
                </span>
              </div>
              <input
                type="range"
                min="200"
                max="255"
                value={th1}
                onChange={(e) => {
                  const val = parseInt(e.target.value)
                  setTh1(val)
                  setTl1(val)
                }}
                className="w-full accent-zinc-900 dark:accent-zinc-100 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono text-zinc-500">
                <span onClick={() => { setTh1(0xfd); setTl1(0xfd); }} className="cursor-pointer hover:underline">FDH (9600 Baud)</span>
                <span onClick={() => { setTh1(0xfa); setTl1(0xfa); }} className="cursor-pointer hover:underline">FAH (4800 Baud)</span>
                <span onClick={() => { setTh1(0xf4); setTl1(0xf4); }} className="cursor-pointer hover:underline">F4H (2400 Baud)</span>
              </div>
            </div>
          )}

          {/* Simulation Controls */}
          <div className="flex items-center gap-2 pt-1 font-sans">
            <Button
              size="sm"
              variant={tr1 ? 'secondary' : 'default'}
              onClick={() => setTr1((p) => !p)}
              className="h-8 px-4 text-xs font-medium"
            >
              {tr1 ? 'Halt Timer (TR1=0)' : 'Start Timer (TR1=1)'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={tr1}
              onClick={stepOnce}
              className="h-8 px-3 text-xs font-medium font-mono"
            >
              Single Tick →
            </Button>
          </div>
        </div>

        {/* Right: Real-Time Counter & Baud Output */}
        <div className="md:col-span-5 space-y-4">
          <div className="p-5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 text-xs shadow-2xs space-y-3">
            <h5 className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm">
              Live Timer Registers & Status
            </h5>

            <div className="grid grid-cols-2 gap-2 font-mono">
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700/60 rounded-xl text-center">
                <span className="text-[10px] text-zinc-500 block">TL1 Register (Counter)</span>
                <span className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-0.5 block">
                  {hex2(tl1)}
                </span>
                <span className="text-[10px] text-zinc-400">Dec: {tl1}</span>
              </div>

              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700/60 rounded-xl text-center">
                <span className="text-[10px] text-zinc-500 block">Overflow Flag (TF1)</span>
                <span className={cn('text-xl font-bold mt-0.5 block', tf1 ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-400')}>
                  {tf1 ? 'HIGH (1)' : 'LOW (0)'}
                </span>
                <span className="text-[10px] text-zinc-400">{tf1 ? 'Interrupt fired' : 'No overflow'}</span>
              </div>
            </div>

            {/* Baud Rate Readout Card */}
            {mode === 2 && (
              <div className="p-3.5 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 rounded-xl space-y-1 shadow-2xs font-mono">
                <span className="text-[10px] uppercase tracking-wider block opacity-80">
                  Computed Serial UART Baud Rate
                </span>
                <div className="text-2xl font-bold">
                  {baudRate} bps
                </div>
                <div className="text-[11px] opacity-75 font-sans">
                  Target: 9600 Baud · Crystal: 11.0592 MHz (Zero % Error)
                </div>
              </div>
            )}

            <div className="p-3 bg-zinc-50/70 dark:bg-zinc-800/40 border border-zinc-200/70 dark:border-zinc-700/60 rounded-xl space-y-1 text-zinc-600 dark:text-zinc-400 font-sans text-[11.5px] leading-relaxed">
              <p>• <strong>11.0592 MHz Advantage</strong>: Dividing by 12 yields exactly 921.6 kHz. Further dividing by 32 yields 28,800. Setting TH1 = -3 (FDH) gives exactly 9,600 Baud with 0% error.</p>
              <p>• <strong>Auto-Reload Mechanism</strong>: When TL1 increments from FFH to 00H, the hardware automatically re-copies the contents of TH1 into TL1 in 0 machine cycles.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
