import * as React from 'react'
import { cn } from '../../../lib/utils'

type SegmentPair = 'CS:IP' | 'DS:BX' | 'SS:SP' | 'ES:DI'

interface PresetConfig {
  name: SegmentPair
  segmentName: 'CS' | 'DS' | 'SS' | 'ES'
  offsetName: 'IP' | 'BX' | 'SP' | 'DI'
  defaultSeg: number
  defaultOff: number
  purpose: string
}

const PRESETS: Record<SegmentPair, PresetConfig> = {
  'CS:IP': {
    name: 'CS:IP',
    segmentName: 'CS',
    offsetName: 'IP',
    defaultSeg: 0x1000,
    defaultOff: 0x0250,
    purpose: 'Instruction Fetch (Code Segment + Instruction Pointer)',
  },
  'DS:BX': {
    name: 'DS:BX',
    segmentName: 'DS',
    offsetName: 'BX',
    defaultSeg: 0x3000,
    defaultOff: 0x1200,
    purpose: 'Data Memory Access (Data Segment + Base Register)',
  },
  'SS:SP': {
    name: 'SS:SP',
    segmentName: 'SS',
    offsetName: 'SP',
    defaultSeg: 0x5000,
    defaultOff: 0xFFFE,
    purpose: 'Stack Top Access (Stack Segment + Stack Pointer)',
  },
  'ES:DI': {
    name: 'ES:DI',
    segmentName: 'ES',
    offsetName: 'DI',
    defaultSeg: 0x7000,
    defaultOff: 0x0500,
    purpose: 'String Destination Operation (Extra Segment + Destination Index)',
  },
}

export function Interactive8086Segmentation() {
  const [selectedPair, setSelectedPair] = React.useState<SegmentPair>('CS:IP')
  const [segVal, setSegVal] = React.useState<number>(0x1000)
  const [offVal, setOffVal] = React.useState<number>(0x0250)

  const preset = PRESETS[selectedPair]

  const handleSelectPreset = (key: SegmentPair) => {
    setSelectedPair(key)
    setSegVal(PRESETS[key].defaultSeg)
    setOffVal(PRESETS[key].defaultOff)
  }

  // Calculate 20-bit physical address
  const shiftedSeg = (segVal * 16) & 0xFFFFF
  const physicalAddr = (shiftedSeg + offVal) & 0xFFFFF
  const segStart = shiftedSeg
  const segEnd = (shiftedSeg + 0xFFFF) & 0xFFFFF

  const toHex16 = (n: number) => n.toString(16).toUpperCase().padStart(4, '0') + 'H'
  const toHex20 = (n: number) => n.toString(16).toUpperCase().padStart(5, '0') + 'H'
  const toBin16 = (n: number) => n.toString(2).padStart(16, '0')
  const toBin20 = (n: number) => n.toString(2).padStart(20, '0')

  // Calculate percentage within 1MB space for the visual bar (1MB = 1048576)
  const percentStart = (segStart / 0xFFFFF) * 100
  const percentOffset = (physicalAddr / 0xFFFFF) * 100

  return (
    <div className="my-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-[#fafafa] dark:bg-[#18181b]/70 p-5 md:p-6 shadow-xs font-sans">
      {/* Header */}
      <div className="pb-4 border-b border-zinc-200/70 dark:border-zinc-800 mb-4">
        <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-zinc-500 dark:text-zinc-400">
          Address Generation Unit (BIU)
        </span>
        <h3 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
          8086 20-Bit Physical Address & Segmentation Calculator
        </h3>
        <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
          Adjust 16-bit Segment Base and Offset to witness the 4-bit left shift and arithmetic addition that yields the 20-bit address across 1 MB memory space.
        </p>
      </div>

      {/* Preset Buttons */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-zinc-100/80 dark:bg-zinc-800/60 rounded-xl text-xs mb-4">
        {(Object.keys(PRESETS) as SegmentPair[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => handleSelectPreset(key)}
            className={cn(
              'px-3 py-1.5 rounded-lg transition-colors font-medium cursor-pointer border',
              selectedPair === key
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-2xs font-semibold'
                : 'bg-white dark:bg-zinc-900/60 border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            )}
          >
            {key} ({PRESETS[key].segmentName})
          </button>
        ))}
      </div>

      {/* Inputs and Math Pipeline */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Step-by-Step Calculation Box */}
        <div className="md:col-span-7 bg-white dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800 p-4 md:p-5 rounded-xl font-mono text-xs space-y-4 shadow-2xs">
          <div className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 pb-2 border-b border-zinc-100 dark:border-zinc-800 flex justify-between">
            <span className="font-mono">Arithmetic Pipeline</span>
            <span className="text-zinc-900 dark:text-zinc-100 font-sans font-medium">{preset.purpose}</span>
          </div>

          <div className="space-y-3">
            {/* Step 1: Segment Base Input */}
            <div className="p-3 bg-zinc-50/70 dark:bg-zinc-800/40 border border-zinc-200/70 dark:border-zinc-700/60 rounded-xl space-y-1">
              <div className="flex justify-between items-center text-zinc-600 dark:text-zinc-400 font-sans">
                <span className="font-medium">1. {preset.segmentName} Register (16-bit Base):</span>
                <span className="font-mono text-zinc-900 dark:text-zinc-100 font-bold text-sm">{toHex16(segVal)}</span>
              </div>
              <div className="text-[10px] text-zinc-400 font-mono">{toBin16(segVal)}b</div>
              <input
                type="range"
                min="0"
                max="61440"
                step="4096"
                value={segVal}
                onChange={(e) => setSegVal(parseInt(e.target.value))}
                className="w-full accent-zinc-900 dark:accent-zinc-100 cursor-pointer mt-1"
              />
            </div>

            {/* Step 2: 4-bit Left Shift (x 16) */}
            <div className="p-3 bg-zinc-50/70 dark:bg-zinc-800/40 border border-zinc-200/70 dark:border-zinc-700/60 rounded-xl space-y-1">
              <div className="flex justify-between items-center text-zinc-600 dark:text-zinc-400 font-sans">
                <span className="font-medium">2. Shift Left 4 bits ({preset.segmentName} × 10H):</span>
                <span className="font-mono text-zinc-900 dark:text-zinc-100 font-bold text-sm">{toHex20(shiftedSeg)}</span>
              </div>
              <div className="text-[10px] text-zinc-500 font-mono">
                {toBin20(shiftedSeg)}b <span className="text-zinc-400">(4 zeros appended at LSB)</span>
              </div>
            </div>

            {/* Step 3: Offset Input */}
            <div className="p-3 bg-zinc-50/70 dark:bg-zinc-800/40 border border-zinc-200/70 dark:border-zinc-700/60 rounded-xl space-y-1">
              <div className="flex justify-between items-center text-zinc-600 dark:text-zinc-400 font-sans">
                <span className="font-medium">3. Add {preset.offsetName} Offset (16-bit):</span>
                <span className="font-mono text-zinc-900 dark:text-zinc-100 font-bold text-sm">+{toHex16(offVal)}</span>
              </div>
              <div className="text-[10px] text-zinc-400 font-mono">{toBin16(offVal)}b</div>
              <input
                type="range"
                min="0"
                max="65535"
                step="256"
                value={offVal}
                onChange={(e) => setOffVal(parseInt(e.target.value))}
                className="w-full accent-zinc-900 dark:accent-zinc-100 cursor-pointer mt-1"
              />
            </div>

            {/* Step 4: Final 20-bit Physical Address */}
            <div className="p-3.5 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 rounded-xl flex items-center justify-between shadow-2xs">
              <div>
                <span className="text-[10px] uppercase tracking-wider block font-medium opacity-80">
                  Computed 20-Bit Physical Address
                </span>
                <div className="text-xl font-bold font-mono mt-0.5">
                  {toHex20(physicalAddr)}
                </div>
              </div>
              <div className="text-right text-[11px] font-mono opacity-80">
                <div>Dec: {physicalAddr}</div>
                <div className="text-[10px] opacity-70">00000H – FFFFFH</div>
              </div>
            </div>
          </div>
        </div>

        {/* 1MB Memory Map Visualizer */}
        <div className="md:col-span-5 space-y-4">
          <div className="p-4 md:p-5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 text-xs shadow-2xs">
            <h5 className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm mb-3">1 Megabyte Physical Memory Map</h5>

            {/* Visual 1MB Memory Column */}
            <div className="relative w-full h-44 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-200/80 dark:border-zinc-700/80 p-2 overflow-hidden">
              {/* Top and Bottom Address Labels */}
              <div className="absolute top-1 right-2 text-[10px] font-mono text-zinc-400">FFFFFH (1MB Top)</div>
              <div className="absolute bottom-1 right-2 text-[10px] font-mono text-zinc-400">00000H (1MB Base)</div>

              {/* 64KB Segment Window */}
              <div
                className="absolute left-3 right-16 border border-zinc-400 dark:border-zinc-500 bg-zinc-200/60 dark:bg-zinc-700/40 rounded-lg transition-all duration-150"
                style={{
                  bottom: `${Math.min(85, Math.max(5, percentStart))}%`,
                  height: '18%',
                }}
              >
                <div className="text-[9px] font-mono font-bold text-zinc-800 dark:text-zinc-200 px-1 truncate">
                  64KB {preset.segmentName} Window
                </div>
                <div className="text-[8px] font-mono text-zinc-500 px-1 truncate">
                  {toHex20(segStart)} – {toHex20(segEnd)}
                </div>
              </div>

              {/* Exact Pointer Line */}
              <div
                className="absolute left-1 right-2 border-t-2 border-zinc-900 dark:border-zinc-100 transition-all duration-150"
                style={{
                  bottom: `${Math.min(94, Math.max(3, percentOffset))}%`,
                }}
              >
                <span className="absolute -top-3.5 right-0 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-mono text-[9px] px-1.5 py-0.5 rounded shadow-xs">
                  Target: {toHex20(physicalAddr)}
                </span>
              </div>
            </div>

            <div className="mt-3.5 space-y-1.5 text-[11.5px] leading-relaxed text-zinc-600 dark:text-zinc-400">
              <p>• <strong>Logical Segment</strong>: Exactly 64 KB (2¹⁶ bytes), relocatable anywhere on a 16-byte boundary (called a paragraph).</p>
              <p>• <strong>Segmentation Benefit</strong>: Programs can be relocated in memory simply by updating segment registers, leaving code displacement offsets untouched.</p>
              <p>• <strong>Overlapping Segments</strong>: Segments can overlap completely, partially, or be completely disjoint.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
