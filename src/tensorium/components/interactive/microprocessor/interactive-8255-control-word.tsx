import * as React from 'react'
import { cn } from '../../../lib/utils'

export function Interactive8255ControlWord() {
  const [isIoMode, setIsIoMode] = React.useState<boolean>(true)

  // I/O Mode bits
  const [modeA, setModeA] = React.useState<number>(0) // 0: Mode 0, 1: Mode 1, 2: Mode 2
  const [portAIn, setPortAIn] = React.useState<boolean>(false) // 0: Output, 1: Input
  const [portCUIn, setPortCUIn] = React.useState<boolean>(false)
  const [modeB, setModeB] = React.useState<number>(0) // 0: Mode 0, 1: Mode 1
  const [portBIn, setPortBIn] = React.useState<boolean>(false)
  const [portCLIn, setPortCLIn] = React.useState<boolean>(false)

  // BSR Mode bits
  const [bsrBit, setBsrBit] = React.useState<number>(0) // 0 to 7 (PC0 to PC7)
  const [bsrSet, setBsrSet] = React.useState<boolean>(true) // 1: Set, 0: Reset

  // Compute Control Word Byte
  const controlByte = React.useMemo(() => {
    if (isIoMode) {
      let b7 = 1
      let b6 = modeA === 2 ? 1 : 0
      let b5 = modeA === 1 ? 1 : 0
      let b4 = portAIn ? 1 : 0
      let b3 = portCUIn ? 1 : 0
      let b2 = modeB === 1 ? 1 : 0
      let b1 = portBIn ? 1 : 0
      let b0 = portCLIn ? 1 : 0

      return (b7 << 7) | (b6 << 6) | (b5 << 5) | (b4 << 4) | (b3 << 3) | (b2 << 2) | (b1 << 1) | b0
    } else {
      let b7 = 0
      let b321 = (bsrBit & 0x07) << 1
      let b0 = bsrSet ? 1 : 0
      return b7 | b321 | b0
    }
  }, [isIoMode, modeA, portAIn, portCUIn, modeB, portBIn, portCLIn, bsrBit, bsrSet])

  const toHex8 = (n: number) => n.toString(16).toUpperCase().padStart(2, '0') + 'H'
  const toBin8 = (n: number) => n.toString(2).padStart(8, '0')

  return (
    <div className="my-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-[#fafafa] dark:bg-[#18181b]/70 p-5 md:p-6 shadow-xs font-sans">
      {/* Header */}
      <div className="pb-4 border-b border-zinc-200/70 dark:border-zinc-800 mb-4">
        <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-zinc-500 dark:text-zinc-400">
          Peripheral Interface Configuration
        </span>
        <h3 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
          Intel 8255 PPI Control Word Generator
        </h3>
        <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
          Toggle between I/O Configuration and Bit Set/Reset (BSR) modes, configure Group A and Group B ports, and observe the live generated 8-bit hex control register byte.
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="flex items-center gap-1.5 p-1.5 bg-zinc-100/80 dark:bg-zinc-800/60 rounded-xl text-xs mb-4">
        <button
          type="button"
          onClick={() => setIsIoMode(true)}
          className={cn(
            'px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors border',
            isIoMode
              ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-2xs font-semibold'
              : 'bg-white dark:bg-zinc-900/60 border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          )}
        >
          I/O Mode (D7 = 1)
        </button>
        <button
          type="button"
          onClick={() => setIsIoMode(false)}
          className={cn(
            'px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors border',
            !isIoMode
              ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-2xs font-semibold'
              : 'bg-white dark:bg-zinc-900/60 border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          )}
        >
          BSR Mode (D7 = 0)
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start mt-1">
        {/* Configuration Controls */}
        <div className="md:col-span-7 bg-white dark:bg-zinc-900 p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 text-xs space-y-4">
          {isIoMode ? (
            <>
              {/* Group A Settings */}
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-zinc-200/70 dark:border-zinc-700/60 space-y-2.5">
                <div className="font-bold text-zinc-900 dark:text-zinc-100 flex justify-between">
                  <span>Group A Configuration (Port A & Port C Upper)</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-mono">D6, D5, D4, D3</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-zinc-500 block mb-1">Port A Mode:</label>
                    <select
                      value={modeA}
                      onChange={(e) => setModeA(parseInt(e.target.value))}
                      className="w-full p-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-mono"
                    >
                      <option value={0}>Mode 0 (Basic I/O)</option>
                      <option value={1}>Mode 1 (Strobed I/O)</option>
                      <option value={2}>Mode 2 (Bi-directional)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-zinc-500 block mb-1">Port A Direction:</label>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setPortAIn(false)}
                        className={cn('flex-1 py-1 rounded font-mono', !portAIn ? 'bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600')}
                      >
                        Output (0)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPortAIn(true)}
                        className={cn('flex-1 py-1 rounded font-mono', portAIn ? 'bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600')}
                      >
                        Input (1)
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-zinc-500 block mb-1">Port C Upper (PC7 - PC4) Direction:</label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPortCUIn(false)}
                      className={cn('px-3 py-1 rounded font-mono', !portCUIn ? 'bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600')}
                    >
                      Output (0)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPortCUIn(true)}
                      className={cn('px-3 py-1 rounded font-mono', portCUIn ? 'bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600')}
                    >
                      Input (1)
                    </button>
                  </div>
                </div>
              </div>

              {/* Group B Settings */}
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-zinc-200/70 dark:border-zinc-700/60 space-y-2.5">
                <div className="font-bold text-zinc-900 dark:text-zinc-100 flex justify-between">
                  <span>Group B Configuration (Port B & Port C Lower)</span>
                  <span className="text-indigo-600 dark:text-indigo-400 font-mono">D2, D1, D0</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-zinc-500 block mb-1">Port B Mode:</label>
                    <select
                      value={modeB}
                      onChange={(e) => setModeB(parseInt(e.target.value))}
                      className="w-full p-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-mono"
                    >
                      <option value={0}>Mode 0 (Basic I/O)</option>
                      <option value={1}>Mode 1 (Strobed I/O)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-zinc-500 block mb-1">Port B Direction:</label>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setPortBIn(false)}
                        className={cn('flex-1 py-1 rounded font-mono', !portBIn ? 'bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600')}
                      >
                        Output (0)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPortBIn(true)}
                        className={cn('flex-1 py-1 rounded font-mono', portBIn ? 'bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600')}
                      >
                        Input (1)
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-zinc-500 block mb-1">Port C Lower (PC3 - PC0) Direction:</label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPortCLIn(false)}
                      className={cn('px-3 py-1 rounded font-mono', !portCLIn ? 'bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600')}
                    >
                      Output (0)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPortCLIn(true)}
                      className={cn('px-3 py-1 rounded font-mono', portCLIn ? 'bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600')}
                    >
                      Input (1)
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* BSR Settings */
            <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-zinc-200/70 dark:border-zinc-700/60 space-y-3">
              <div className="font-bold text-zinc-900 dark:text-zinc-100">
                Bit Set / Reset (BSR) Mode Controls (Port C Only)
              </div>
              <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
                BSR mode modifies only a single bit of Port C without affecting other Port C pins. Excellent for controlling status flags or strobe lines.
              </p>

              <div>
                <label className="text-zinc-500 block mb-1">Select Port C Bit (PC0 to PC7):</label>
                <div className="grid grid-cols-4 gap-1.5 font-mono">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setBsrBit(i)}
                      className={cn(
                        'py-1.5 rounded border text-center transition-all cursor-pointer',
                        bsrBit === i
                          ? 'bg-indigo-600 text-white border-indigo-500 font-bold'
                          : 'bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700'
                      )}
                    >
                      PC{i} ({i.toString(2).padStart(3, '0')}b)
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-zinc-500 block mb-1">Action:</label>
                <div className="flex gap-2 font-mono">
                  <button
                    type="button"
                    onClick={() => setBsrSet(true)}
                    className={cn('px-4 py-1.5 rounded font-bold cursor-pointer', bsrSet ? 'bg-emerald-600 text-white' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300')}
                  >
                    SET Bit to 1 (D0 = 1)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBsrSet(false)}
                    className={cn('px-4 py-1.5 rounded font-bold cursor-pointer', !bsrSet ? 'bg-rose-600 text-white' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300')}
                  >
                    RESET Bit to 0 (D0 = 0)
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Live Control Word Byte Breakdown */}
        <div className="md:col-span-5 bg-white dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800 p-5 rounded-xl font-mono text-xs space-y-4 shadow-2xs">
          <div className="border-b border-zinc-100 dark:border-zinc-800 pb-3">
            <span className="text-[10px] text-zinc-500 uppercase tracking-widest block font-medium">Computed Control Register Byte</span>
            <div className="text-3xl font-bold text-zinc-900 dark:text-zinc-100 mt-1">{toHex8(controlByte)}</div>
            <div className="text-xs text-zinc-500 mt-0.5">Binary: {toBin8(controlByte)}b</div>
          </div>

          {/* 8-Bit Visual Array */}
          <div className="space-y-1.5">
            <span className="text-[10px] text-zinc-500 uppercase tracking-wider block font-medium">Bit-by-Bit Register Mapping</span>
            <div className="grid grid-cols-8 gap-1 text-center">
              {['D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'D1', 'D0'].map((d, i) => {
                const bitVal = (controlByte >> (7 - i)) & 1
                return (
                  <div key={d} className="p-1.5 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/70 dark:border-zinc-700/60 rounded-lg">
                    <div className="text-[9px] text-zinc-400">{d}</div>
                    <div className={cn('text-sm font-bold mt-0.5', bitVal ? 'text-zinc-900 dark:text-zinc-100 font-bold' : 'text-zinc-400 dark:text-zinc-600')}>
                      {bitVal}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="p-3 bg-zinc-50/70 dark:bg-zinc-800/40 border border-zinc-200/70 dark:border-zinc-700/60 rounded-xl text-[11px] leading-relaxed text-zinc-700 dark:text-zinc-300 space-y-1">
            <strong className="text-zinc-900 dark:text-zinc-100 block">Assembly Usage:</strong>
            <code>MVI A, {toHex8(controlByte)} ; Load control word</code>
            <br />
            <code>OUT 83H ; Send to 8255 Control Register</code>
          </div>
        </div>
      </div>
    </div>
  )
}
