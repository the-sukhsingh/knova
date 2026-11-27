import * as React from 'react'
import { cn } from '../../../lib/utils'

interface MemoryBlock {
  outputPin: string
  cba: string
  chipName: string
  chipType: 'ROM' | 'RAM' | 'Unused'
  startAddr: number
  endAddr: number
  sizeKb: number
  description: string
}

const MEMORY_MAP: MemoryBlock[] = [
  {
    outputPin: '/Y0',
    cba: '000',
    chipName: '8KB EPROM 2764',
    chipType: 'ROM',
    startAddr: 0x0000,
    endAddr: 0x1fff,
    sizeKb: 8,
    description: 'Contains 8085 reset vector (0000H), interrupt service routines (RST vectors), and system monitor BIOS.',
  },
  {
    outputPin: '/Y1',
    cba: '001',
    chipName: '8KB SRAM 6264 (Primary RAM)',
    chipType: 'RAM',
    startAddr: 0x2000,
    endAddr: 0x3fff,
    sizeKb: 8,
    description: 'System stack (SP), variables, lookup tables, and user assembly lab program storage.',
  },
  {
    outputPin: '/Y2',
    cba: '010',
    chipName: '8KB SRAM 6264 (Secondary RAM)',
    chipType: 'RAM',
    startAddr: 0x4000,
    endAddr: 0x5fff,
    sizeKb: 8,
    description: 'Expanded user buffer space, I/O transfer buffers, and data processing arrays.',
  },
  {
    outputPin: '/Y3',
    cba: '011',
    chipName: '8KB Peripheral Memory Space',
    chipType: 'RAM',
    startAddr: 0x6000,
    endAddr: 0x7fff,
    sizeKb: 8,
    description: 'Memory-mapped I/O peripherals (e.g. ADC/DAC buffers, display RAM).',
  },
  {
    outputPin: '/Y4',
    cba: '100',
    chipName: 'Unmapped / Reserved Space',
    chipType: 'Unused',
    startAddr: 0x8000,
    endAddr: 0x9fff,
    sizeKb: 8,
    description: 'Decoder line /Y4 unassigned. Access generates bus float without device response.',
  },
  {
    outputPin: '/Y5',
    cba: '101',
    chipName: 'Unmapped / Reserved Space',
    chipType: 'Unused',
    startAddr: 0xa000,
    endAddr: 0xbfff,
    sizeKb: 8,
    description: 'Decoder line /Y5 unassigned.',
  },
  {
    outputPin: '/Y6',
    cba: '110',
    chipName: 'Unmapped / Reserved Space',
    chipType: 'Unused',
    startAddr: 0xc000,
    endAddr: 0xdfff,
    sizeKb: 8,
    description: 'Decoder line /Y6 unassigned.',
  },
  {
    outputPin: '/Y7',
    cba: '111',
    chipName: 'Unmapped / Reserved Space',
    chipType: 'Unused',
    startAddr: 0xe000,
    endAddr: 0xffff,
    sizeKb: 8,
    description: 'Decoder line /Y7 unassigned.',
  },
]

export function InteractiveMemoryMapping() {
  const [address, setAddress] = React.useState<number>(0x2500)
  const [isMemoryCycle, setIsMemoryCycle] = React.useState<boolean>(true) // IO/M' = 0

  const toHex16 = (n: number) => n.toString(16).toUpperCase().padStart(4, '0') + 'H'
  const toBin16 = (n: number) => n.toString(2).padStart(16, '0')

  // Decode address
  const a15 = (address >> 15) & 1
  const a14 = (address >> 14) & 1
  const a13 = (address >> 13) & 1
  const cbaIndex = (a15 << 2) | (a14 << 1) | a13
  const offset = address & 0x1fff // low 13 bits (A12-A0)

  // Decoder enable logic: G1 = 1, /G2A = IO/M' (0 for memory), /G2B = 0 (GND)
  const decoderEnabled = isMemoryCycle // G1=1 (Vcc), /G2A=IO/M'=0, /G2B=0
  const activeBlock = decoderEnabled ? MEMORY_MAP[cbaIndex] : null

  // Calculate percentage along 64KB bar (65536)

  return (
    <div className="my-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-[#fafafa] dark:bg-[#18181b]/70 p-5 md:p-6 shadow-xs font-sans">
      {/* Header */}
      <div className="pb-4 border-b border-zinc-200/70 dark:border-zinc-800 mb-4">
        <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-zinc-500 dark:text-zinc-400">
          74LS138 3-to-8 Address Decoder
        </span>
        <h3 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
          8085 Memory Interfacing & Address Space Mapping
        </h3>
        <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
          Explore how the 3 highest address lines (A15–A13) partition the 64 KB memory space into eight 8 KB slots with zero address collisions.
        </p>
      </div>

      {/* Preset Address Selector */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-zinc-100/80 dark:bg-zinc-800/60 rounded-xl text-xs mb-4">
        <span className="text-zinc-500 font-medium px-2">Presets:</span>
        {[
          { label: 'EPROM Reset Vector (0000H)', addr: 0x0000 },
          { label: 'EPROM Monitor Code (1050H)', addr: 0x1050 },
          { label: 'User RAM Program Base (2000H)', addr: 0x2000 },
          { label: 'Lab Program Data Cell (2500H)', addr: 0x2500 },
          { label: 'Second 8KB RAM Block (4200H)', addr: 0x4200 },
          { label: 'Peripheral Port Area (6400H)', addr: 0x6400 },
        ].map((p) => (
          <button
            key={p.addr}
            type="button"
            onClick={() => {
              setAddress(p.addr)
              setIsMemoryCycle(true)
            }}
            className={cn(
              'px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer',
              address === p.addr && isMemoryCycle
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 font-semibold shadow-2xs'
                : 'bg-white dark:bg-zinc-900/60 border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
            )}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Left Column: Address Input & 74LS138 Decoding Logic */}
        <div className="md:col-span-7 bg-white dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800 p-5 rounded-xl font-mono text-xs space-y-4 shadow-2xs">
          <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-800">
            <span className="font-semibold text-zinc-900 dark:text-zinc-100 font-sans">
              Address Bus Decoding Logic
            </span>
            <div className="flex items-center gap-2">
              <label className="text-[11px] text-zinc-500 font-sans cursor-pointer flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={isMemoryCycle}
                  onChange={(e) => setIsMemoryCycle(e.target.checked)}
                  className="rounded text-zinc-900 focus:ring-zinc-900"
                />
                <span>IO/M' = 0 (Memory)</span>
              </label>
            </div>
          </div>

          {/* Hex & Binary Breakdown */}
          <div className="p-3 bg-zinc-50/70 dark:bg-zinc-800/40 border border-zinc-200/70 dark:border-zinc-700/60 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-zinc-500 font-sans">16-Bit Address (A15–A0):</span>
              <span className="text-base font-bold text-zinc-900 dark:text-zinc-100">{toHex16(address)}</span>
            </div>
            <input
              type="range"
              min="0"
              max="65535"
              step="256"
              value={address}
              onChange={(e) => setAddress(parseInt(e.target.value))}
              className="w-full accent-zinc-900 dark:accent-zinc-100 cursor-pointer"
            />
            <div className="text-[11px] font-mono text-zinc-500 pt-1 flex justify-between">
              <span>Bin: {toBin16(address)}b</span>
              <span>Dec: {address}</span>
            </div>
          </div>

          {/* 74LS138 Pin breakdown */}
          <div className="grid grid-cols-2 gap-3 font-sans">
            <div className="p-3 bg-zinc-50/70 dark:bg-zinc-800/40 border border-zinc-200/70 dark:border-zinc-700/60 rounded-xl space-y-1">
              <div className="text-[10px] uppercase font-mono tracking-wider font-semibold text-zinc-500">
                Decoder Inputs (C, B, A)
              </div>
              <div className="text-xs font-mono font-bold text-zinc-900 dark:text-zinc-100 mt-1">
                A15(C)={a15}, A14(B)={a14}, A13(A)={a13}
              </div>
              <div className="text-[11px] text-zinc-600 dark:text-zinc-400">
                Binary code: <strong className="font-mono">{`${a15}${a14}${a13}`}</strong> (Index {cbaIndex})
              </div>
            </div>

            <div className="p-3 bg-zinc-50/70 dark:bg-zinc-800/40 border border-zinc-200/70 dark:border-zinc-700/60 rounded-xl space-y-1">
              <div className="text-[10px] uppercase font-mono tracking-wider font-semibold text-zinc-500">
                Chip Offset (A12–A0)
              </div>
              <div className="text-xs font-mono font-bold text-zinc-900 dark:text-zinc-100 mt-1">
                {toHex16(offset)}
              </div>
              <div className="text-[11px] text-zinc-600 dark:text-zinc-400">
                Offset within selected 8 KB IC
              </div>
            </div>
          </div>

          {/* Active 74LS138 Output Lines */}
          <div className="space-y-1.5">
            <span className="text-[10px] uppercase font-mono font-semibold tracking-wider text-zinc-500 block">
              74LS138 Output Lines (/Y0 to /Y7)
            </span>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1 text-center font-mono">
              {MEMORY_MAP.map((m, idx) => {
                const isActive = decoderEnabled && idx === cbaIndex
                return (
                  <div
                    key={m.outputPin}
                    className={cn(
                      'p-2 rounded-lg border transition-all text-xs',
                      isActive
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 font-bold shadow-2xs'
                        : 'bg-zinc-50/60 dark:bg-zinc-800/30 border-zinc-200/70 dark:border-zinc-800 text-zinc-400'
                    )}
                  >
                    <div>{m.outputPin}</div>
                    <div className="text-[10px] mt-0.5">{isActive ? '0V' : '5V'}</div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Right Column: 64KB Memory Map Visualizer */}
        <div className="md:col-span-5 space-y-4">
          <div className="p-5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 text-xs shadow-2xs space-y-3">
            <h5 className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm">
              64 Kilobyte System Memory Map
            </h5>

            {/* Vertical Memory Bar */}
            <div className="space-y-1 font-mono">
              {MEMORY_MAP.slice(0, 4).map((m, idx) => {
                const isSelected = decoderEnabled && idx === cbaIndex
                return (
                  <div
                    key={m.outputPin}
                    onClick={() => {
                      setAddress(m.startAddr)
                      setIsMemoryCycle(true)
                    }}
                    className={cn(
                      'p-2.5 rounded-lg border transition-all cursor-pointer flex items-center justify-between',
                      isSelected
                        ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-50 dark:bg-zinc-800 shadow-2xs'
                        : 'border-zinc-200/70 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-800/20 hover:border-zinc-400'
                    )}
                  >
                    <div>
                      <div className="font-sans font-semibold text-zinc-900 dark:text-zinc-100 text-xs">
                        {m.chipName}
                      </div>
                      <div className="text-[10px] text-zinc-500">
                        Select: {m.outputPin} (CBA={m.cba})
                      </div>
                    </div>
                    <div className="text-right text-[11px] font-mono">
                      <div>{toHex16(m.startAddr)}</div>
                      <div className="text-[10px] text-zinc-400">to {toHex16(m.endAddr)}</div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Selected Block Info */}
            {activeBlock && (
              <div className="mt-3 p-3 bg-zinc-50/70 dark:bg-zinc-800/40 border border-zinc-200/70 dark:border-zinc-700/60 rounded-xl space-y-1">
                <span className="font-semibold text-zinc-900 dark:text-zinc-100 block">
                  Active Chip: {activeBlock.chipName}
                </span>
                <p className="text-[11.5px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {activeBlock.description}
                </p>
                <div className="pt-1.5 border-t border-zinc-200/60 dark:border-zinc-700/60 text-[11px] font-mono text-zinc-500">
                  Physical Pin /CS = 0V (Active) · Offset = {toHex16(offset)}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
