import * as React from 'react'
import { cn } from '../../../lib/utils'

interface SfrItem {
  name: string
  address: string
  bitAddressable: boolean
  resetVal: string
  description: string
  bitNames?: string[]
}

const SFR_MAP: SfrItem[] = [
  { name: 'ACC', address: 'E0H', bitAddressable: true, resetVal: '00H', description: 'Accumulator: Principal register for all arithmetic and logic instructions.', bitNames: ['ACC.7', 'ACC.6', 'ACC.5', 'ACC.4', 'ACC.3', 'ACC.2', 'ACC.1', 'ACC.0'] },
  { name: 'B', address: 'F0H', bitAddressable: true, resetVal: '00H', description: 'B Register: Used exclusively alongside ACC in MUL AB and DIV AB operations.', bitNames: ['B.7', 'B.6', 'B.5', 'B.4', 'B.3', 'B.2', 'B.1', 'B.0'] },
  { name: 'PSW', address: 'D0H', bitAddressable: true, resetVal: '00H', description: 'Program Status Word: Contains CPU flag status and register bank selector bits (RS1, RS0).', bitNames: ['CY', 'AC', 'F0', 'RS1', 'RS0', 'OV', '-', 'P'] },
  { name: 'SP', address: '81H', bitAddressable: false, resetVal: '07H', description: 'Stack Pointer: 8-bit pointer. Increments before PUSH and decrements after POP. Resets to 07H (top of Bank 0).' },
  { name: 'DPL', address: '82H', bitAddressable: false, resetVal: '00H', description: 'Data Pointer Low Byte: Lower 8 bits of 16-bit DPTR used for external code/data addressing.' },
  { name: 'DPH', address: '83H', bitAddressable: false, resetVal: '00H', description: 'Data Pointer High Byte: Higher 8 bits of 16-bit DPTR.' },
  { name: 'P0', address: '80H', bitAddressable: true, resetVal: 'FFH', description: 'Port 0 Latch: Open-drain bidirectional port. Serves as multiplexed Address/Data bus (AD0-AD7) for external memory.', bitNames: ['P0.7', 'P0.6', 'P0.5', 'P0.4', 'P0.3', 'P0.2', 'P0.1', 'P0.0'] },
  { name: 'P1', address: '90H', bitAddressable: true, resetVal: 'FFH', description: 'Port 1 Latch: Quasi-bidirectional 8-bit I/O port with internal pull-up resistors.', bitNames: ['P1.7', 'P1.6', 'P1.5', 'P1.4', 'P1.3', 'P1.2', 'P1.1', 'P1.0'] },
  { name: 'P2', address: 'A0H', bitAddressable: true, resetVal: 'FFH', description: 'Port 2 Latch: Quasi-bidirectional port. Emits higher address byte (A8-A15) during external memory access.', bitNames: ['P2.7', 'P2.6', 'P2.5', 'P2.4', 'P2.3', 'P2.2', 'P2.1', 'P2.0'] },
  { name: 'P3', address: 'B0H', bitAddressable: true, resetVal: 'FFH', description: 'Port 3 Latch: Multifunction port (RxD, TxD, INT0\', INT1\', T0, T1, WR\', RD\').', bitNames: ['RD\'', 'WR\'', 'T1', 'T0', 'INT1\'', 'INT0\'', 'TxD', 'RxD'] },
  { name: 'TCON', address: '88H', bitAddressable: true, resetVal: '00H', description: 'Timer Control: Timer run controls (TR1, TR0) and interrupt overflow/edge flags (TF1, TF0, IE1, IT1, IE0, IT0).', bitNames: ['TF1', 'TR1', 'TF0', 'TR0', 'IE1', 'IT1', 'IE0', 'IT0'] },
  { name: 'TMOD', address: '89H', bitAddressable: false, resetVal: '00H', description: 'Timer Mode: Sets operating modes (0, 1, 2, 3), Counter/Timer select, and GATE control for Timers 0 & 1.' },
  { name: 'SCON', address: '98H', bitAddressable: true, resetVal: '00H', description: 'Serial Control: UART modes (SM0, SM1, SM2), reception enable (REN), and transmit/receive flags (TI, RI).', bitNames: ['SM0', 'SM1', 'SM2', 'REN', 'TB8', 'RB8', 'TI', 'RI'] },
  { name: 'IE', address: 'A8H', bitAddressable: true, resetVal: '00H', description: 'Interrupt Enable: Global interrupt enable (EA) and individual enables for serial, timers, and external interrupts.', bitNames: ['EA', '-', 'ET2', 'ES', 'ET1', 'EX1', 'ET0', 'EX0'] },
  { name: 'IP', address: 'B8H', bitAddressable: true, resetVal: '00H', description: 'Interrupt Priority: Programs high or low priority level for each interrupt source.', bitNames: ['-', '-', 'PT2', 'PS', 'PT1', 'PX1', 'PT0', 'PX0'] },
]

export function Interactive8051Ram() {
  const [selectedRegion, setSelectedRegion] = React.useState<'banks' | 'bit' | 'scratchpad' | 'sfr'>('banks')
  const [selectedSfr, setSelectedSfr] = React.useState<SfrItem>(SFR_MAP[0])
  const [activeBank, setActiveBank] = React.useState<number>(0) // 0 to 3

  return (
    <div className="my-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-[#fafafa] dark:bg-[#18181b]/70 p-5 md:p-6 shadow-xs font-sans">
      {/* Header */}
      <div className="pb-4 border-b border-zinc-200/70 dark:border-zinc-800 mb-4">
        <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-zinc-500 dark:text-zinc-400">
          Harvard Architecture Memory Architecture
        </span>
        <h3 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
          Intel 8051 Internal RAM & Special Function Registers (SFR)
        </h3>
        <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
          Explore 128 bytes of low internal RAM (Register Banks 0–3, Bit-Addressable Area, Scratchpad) and Special Function Registers (SFRs).
        </p>
      </div>

      {/* Region Selector Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-zinc-100/80 dark:bg-zinc-800/60 rounded-xl text-xs mb-4">
        <button
          type="button"
          onClick={() => setSelectedRegion('banks')}
          className={cn(
            'px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors border',
            selectedRegion === 'banks'
              ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-2xs font-semibold'
              : 'bg-white dark:bg-zinc-900/60 border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          )}
        >
          Register Banks 0–3 (00H–1FH)
        </button>
        <button
          type="button"
          onClick={() => setSelectedRegion('bit')}
          className={cn(
            'px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors border',
            selectedRegion === 'bit'
              ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-2xs font-semibold'
              : 'bg-white dark:bg-zinc-900/60 border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          )}
        >
          Bit-Addressable RAM (20H–2FH)
        </button>
        <button
          type="button"
          onClick={() => setSelectedRegion('scratchpad')}
          className={cn(
            'px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors border',
            selectedRegion === 'scratchpad'
              ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-2xs font-semibold'
              : 'bg-white dark:bg-zinc-900/60 border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          )}
        >
          Scratchpad RAM (30H–7FH)
        </button>
        <button
          type="button"
          onClick={() => setSelectedRegion('sfr')}
          className={cn(
            'px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors border',
            selectedRegion === 'sfr'
              ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-2xs font-semibold'
              : 'bg-white dark:bg-zinc-900/60 border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          )}
        >
          SFR Space (80H–FFH)
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Left Column: Visual RAM Structure */}
        <div className="md:col-span-5 bg-white dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800 p-5 rounded-xl font-mono text-xs space-y-2 shadow-2xs">
          <div className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 pb-2 border-b border-zinc-100 dark:border-zinc-800 flex justify-between">
            <span>On-Chip Memory Space</span>
            <span className="font-mono text-zinc-900 dark:text-zinc-100 font-bold">00H – FFH</span>
          </div>

          {/* SFR Block (80H - FFH) */}
          <div
            onClick={() => setSelectedRegion('sfr')}
            className={cn(
              'p-2.5 rounded-lg border transition-all cursor-pointer flex justify-between items-center',
              selectedRegion === 'sfr'
                ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-50 dark:bg-zinc-800 shadow-2xs'
                : 'border-zinc-200/70 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/20 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400'
            )}
          >
            <div>
              <strong className="block text-zinc-900 dark:text-zinc-100 font-sans text-xs">Special Function Registers (SFR)</strong>
              <span className="text-[10px] text-zinc-500">Ports, Timers, ACC, B, PSW, SCON</span>
            </div>
            <span className="text-[10px] font-bold font-mono">80H – FFH</span>
          </div>

          {/* Scratchpad RAM (30H - 7FH) */}
          <div
            onClick={() => setSelectedRegion('scratchpad')}
            className={cn(
              'p-2.5 rounded-lg border transition-all cursor-pointer flex justify-between items-center',
              selectedRegion === 'scratchpad'
                ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-50 dark:bg-zinc-800 shadow-2xs'
                : 'border-zinc-200/70 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/20 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400'
            )}
          >
            <div>
              <strong className="block text-zinc-900 dark:text-zinc-100 font-sans text-xs">General Purpose RAM (Scratchpad)</strong>
              <span className="text-[10px] text-zinc-500">80 bytes general storage & stack</span>
            </div>
            <span className="text-[10px] font-bold font-mono">30H – 7FH</span>
          </div>

          {/* Bit-Addressable RAM (20H - 2FH) */}
          <div
            onClick={() => setSelectedRegion('bit')}
            className={cn(
              'p-2.5 rounded border transition-all cursor-pointer flex justify-between items-center',
              selectedRegion === 'bit'
                ? 'border-amber-500 bg-amber-950/40 text-amber-200'
                : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700'
            )}
          >
            <div>
              <strong className="block text-zinc-100">Bit-Addressable RAM</strong>
              <span className="text-[10px] opacity-75">16 bytes = 128 individual bit addresses</span>
            </div>
            <span className="text-[10px] font-bold">20H – 2FH</span>
          </div>

          {/* Register Banks (00H - 1FH) */}
          <div
            onClick={() => setSelectedRegion('banks')}
            className={cn(
              'p-2.5 rounded border transition-all cursor-pointer flex justify-between items-center',
              selectedRegion === 'banks'
                ? 'border-sky-500 bg-sky-950/40 text-sky-200'
                : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700'
            )}
          >
            <div>
              <strong className="block text-zinc-100">4 Register Banks (R0–R7 each)</strong>
              <span className="text-[10px] opacity-75">Bank 0, 1, 2, 3 selected by PSW.4 & PSW.3</span>
            </div>
            <span className="text-[10px] font-bold">00H – 1FH</span>
          </div>
        </div>

        {/* Right Column: Detailed View based on selection */}
        <div className="md:col-span-7 bg-white dark:bg-zinc-900/90 p-5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 text-xs space-y-3.5 shadow-2xs">
          {selectedRegion === 'banks' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-800">
                <h5 className="font-semibold text-zinc-900 dark:text-zinc-100">Register Banks (32 bytes total)</h5>
                <span className="text-zinc-500 font-mono">00H – 1FH</span>
              </div>

              {/* Bank selector */}
              <div className="flex gap-1.5 font-mono">
                {[0, 1, 2, 3].map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setActiveBank(b)}
                    className={cn(
                      'flex-1 py-1.5 rounded-lg text-center cursor-pointer transition-colors border',
                      activeBank === b
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 font-bold shadow-2xs'
                        : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200/80 dark:border-zinc-700 hover:border-zinc-400'
                    )}
                  >
                    Bank {b}
                  </button>
                ))}
              </div>

              <div className="p-2.5 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg text-zinc-600 dark:text-zinc-400 text-[11px] leading-relaxed">
                Selected via Program Status Word (PSW):
                <strong className="text-zinc-900 dark:text-zinc-100 ml-1">
                  RS1={activeBank >= 2 ? '1' : '0'}, RS0={activeBank % 2 === 1 ? '1' : '0'}
                </strong>. Address range: <strong>{`0x0${activeBank * 8}H – 0x0${activeBank * 8 + 7}H`.toUpperCase()}</strong>.
              </div>

              <div className="grid grid-cols-4 gap-1.5 font-mono text-center">
                {Array.from({ length: 8 }).map((_, r) => {
                  const addr = activeBank * 8 + r
                  return (
                    <div key={r} className="p-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded">
                      <div className="font-bold text-zinc-900 dark:text-zinc-100">R{r}</div>
                      <div className="text-[10px] text-zinc-500 mt-0.5">{addr.toString(16).toUpperCase().padStart(2, '0')}H</div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {selectedRegion === 'bit' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-zinc-200 dark:border-zinc-800">
                <h5 className="font-bold text-zinc-900 dark:text-zinc-100">Bit-Addressable RAM (128 bits)</h5>
                <span className="text-zinc-500 font-mono">20H – 2FH</span>
              </div>
              <p className="text-zinc-600 dark:text-zinc-400 text-[11.5px] leading-relaxed">
                16 bytes of RAM where every bit has a unique direct bit address from <strong>00H to 7FH</strong>. Instructions like <code>SETB 05H</code> or <code>CLR 7FH</code> operate directly on individual bits!
              </p>
              <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/60 rounded-lg text-amber-900 dark:text-amber-200 text-[11.5px] font-mono leading-relaxed">
                Byte 20H bits: 00H to 07H
                <br />
                Byte 21H bits: 08H to 0FH
                <br />
                ...
                <br />
                Byte 2FH bits: 78H to 7FH
              </div>
            </div>
          )}

          {selectedRegion === 'scratchpad' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-zinc-200 dark:border-zinc-800">
                <h5 className="font-bold text-zinc-900 dark:text-zinc-100">Scratchpad RAM (80 bytes)</h5>
                <span className="text-zinc-500 font-mono">30H – 7FH</span>
              </div>
              <p className="text-zinc-600 dark:text-zinc-400 text-[11.5px] leading-relaxed">
                Used for general variables, lookup tables, and stack operations. Default Stack Pointer starts at <strong>07H</strong> on reset, meaning stack grows upward into Bank 1 and beyond unless re-initialized to 30H or higher.
              </p>
            </div>
          )}

          {selectedRegion === 'sfr' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-zinc-200 dark:border-zinc-800">
                <h5 className="font-bold text-zinc-900 dark:text-zinc-100">Special Function Registers (80H–FFH)</h5>
                <span className="text-zinc-500 font-mono">21 Registers</span>
              </div>

              {/* SFR Chips */}
              <div className="flex flex-wrap gap-1 font-mono">
                {SFR_MAP.map((s) => (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => setSelectedSfr(s)}
                    className={cn(
                      'px-2 py-1 rounded text-xs transition-colors cursor-pointer',
                      selectedSfr.name === s.name
                        ? 'bg-indigo-600 text-white font-bold'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200'
                    )}
                  >
                    {s.name}
                  </button>
                ))}
              </div>

              {/* Selected SFR details card */}
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-zinc-200/70 dark:border-zinc-700/60 space-y-2">
                <div className="flex justify-between items-center font-mono">
                  <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">{selectedSfr.name}</span>
                  <span className="text-zinc-500">Address: <strong>{selectedSfr.address}</strong> (Reset: {selectedSfr.resetVal})</span>
                </div>
                <p className="text-[11.5px] text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  {selectedSfr.description}
                </p>

                {selectedSfr.bitNames && (
                  <div className="pt-2 border-t border-zinc-200 dark:border-zinc-700/60">
                    <span className="text-[10px] text-zinc-400 font-mono block mb-1">Bit Breakdown (Bit-Addressable):</span>
                    <div className="grid grid-cols-8 gap-1 text-center font-mono text-[10px]">
                      {selectedSfr.bitNames.map((bName, i) => (
                        <div key={i} className="p-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded">
                          <div className="text-[8px] text-zinc-400">.{7 - i}</div>
                          <div className="font-bold truncate text-indigo-700 dark:text-indigo-300">{bName}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
