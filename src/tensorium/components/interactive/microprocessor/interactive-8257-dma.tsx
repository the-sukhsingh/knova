import * as React from 'react'
import { Button } from '../../ui/button'
import { cn } from '../../../lib/utils'
import { IconChevronLeft, IconChevronRight, IconRotateCcw } from '../../ui/icons'

interface DmaStep {
  id: string
  title: string
  phase: string
  busMaster: '8085 CPU' | '8257 DMA Controller'
  hold: boolean
  hlda: boolean
  drq: boolean
  dack: boolean
  tc: boolean
  ior: boolean
  iow: boolean
  memr: boolean
  memw: boolean
  addressBus: string
  dataBus: string
  transferDirection: 'peripheral-to-ram' | 'ram-to-peripheral' | 'idle'
  explanation: string
}

const DMA_STAGES: DmaStep[] = [
  {
    id: 'stage-1-drq',
    title: 'Stage 1: Peripheral Asserts DMA Request (DRQ)',
    phase: 'Request Phase',
    busMaster: '8085 CPU',
    hold: false,
    hlda: false,
    drq: true,
    dack: false,
    tc: false,
    ior: true,
    iow: true,
    memr: true,
    memw: true,
    addressBus: '2050H (CPU PC)',
    dataBus: 'Normal CPU fetch',
    transferDirection: 'idle',
    explanation:
      'The I/O peripheral (e.g. disk controller or high-speed ADC) is ready to transfer data. It asserts DRQ (DMA Request) on Channel 2 of the 8257. The 8085 CPU continues executing normal program instructions on the system bus.',
  },
  {
    id: 'stage-2-hold',
    title: 'Stage 2: 8257 Asserts HOLD to CPU',
    phase: 'Arbitration Phase',
    busMaster: '8085 CPU',
    hold: true,
    hlda: false,
    drq: true,
    dack: false,
    tc: false,
    ior: true,
    iow: true,
    memr: true,
    memw: true,
    addressBus: '2051H (CPU completing cycle)',
    dataBus: 'Internal CPU state',
    transferDirection: 'idle',
    explanation:
      'The 8257 detects DRQ2 and activates its active-high HOLD pin connected directly to the 8085 CPU HOLD input. The 8257 requests the CPU to relinquish control of the system address, data, and control lines.',
  },
  {
    id: 'stage-3-hlda',
    title: 'Stage 3: CPU Grants Buses & Asserts HLDA',
    phase: 'Bus Float & Acknowledge',
    busMaster: '8257 DMA Controller',
    hold: true,
    hlda: true,
    drq: true,
    dack: false,
    tc: false,
    ior: true,
    iow: true,
    memr: true,
    memw: true,
    addressBus: 'High-Impedance (Floating)',
    dataBus: 'High-Impedance (Floating)',
    transferDirection: 'idle',
    explanation:
      'The 8085 CPU completes its current machine cycle. It tri-states (places in High-Z) its address bus (A15–A8), multiplexed address/data bus (AD7–AD0), and control lines (RD, WR, IO/M). The CPU asserts HLDA (Hold Acknowledge) HIGH, giving bus ownership to 8257.',
  },
  {
    id: 'stage-4-flyby',
    title: 'Stage 4: Fly-By Transfer (I/O Read + Memory Write)',
    phase: 'Direct Memory Access Transfer',
    busMaster: '8257 DMA Controller',
    hold: true,
    hlda: true,
    drq: true,
    dack: true,
    tc: false,
    ior: false, // Active low I/O Read
    iow: true,
    memr: true,
    memw: false, // Active low Memory Write
    addressBus: '8000H (DMA Channel 2 Address)',
    dataBus: 'A5H (Direct byte stream)',
    transferDirection: 'peripheral-to-ram',
    explanation:
      'The 8257 asserts /DACK2 to acknowledge the peripheral and drives address 8000H onto the bus. It simultaneously pulses /IOR LOW and /MEMW LOW! The byte A5H transfers directly from the peripheral into RAM in ONE single bus clock cycle without entering any CPU register.',
  },
  {
    id: 'stage-5-tc',
    title: 'Stage 5: Terminal Count (TC) & Bus Handover',
    phase: 'Completion Phase',
    busMaster: '8085 CPU',
    hold: false,
    hlda: false,
    drq: false,
    dack: false,
    tc: true,
    ior: true,
    iow: true,
    memr: true,
    memw: true,
    addressBus: '2052H (CPU resumes)',
    dataBus: 'Normal CPU fetch',
    transferDirection: 'idle',
    explanation:
      'The 14-bit Byte Count Register decrements to zero, signaling end of the block transfer. The 8257 pulses TC (Terminal Count) HIGH to interrupt the CPU or peripheral. The 8257 drops HOLD LOW, and the 8085 CPU regains full bus control seamlessly.',
  },
]

export function Interactive8257Dma() {
  const [currentStepIndex, setCurrentStepIndex] = React.useState(0)
  const [isPlaying, setIsPlaying] = React.useState(false)
  const [selectedChannel, setSelectedChannel] = React.useState<number>(2)
  const [transferType, setTransferType] = React.useState<'write' | 'read'>('write')

  const step = DMA_STAGES[currentStepIndex]

  React.useEffect(() => {
    if (!isPlaying) return
    const timer = setInterval(() => {
      setCurrentStepIndex((prev) => (prev + 1) % DMA_STAGES.length)
    }, 2800)
    return () => clearInterval(timer)
  }, [isPlaying])

  const nextStep = () => setCurrentStepIndex((prev) => (prev + 1) % DMA_STAGES.length)
  const prevStep = () => setCurrentStepIndex((prev) => (prev - 1 + DMA_STAGES.length) % DMA_STAGES.length)
  const reset = () => {
    setCurrentStepIndex(0)
    setIsPlaying(false)
  }

  return (
    <div className="my-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-[#fafafa] dark:bg-[#18181b]/70 p-5 md:p-6 shadow-xs font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-200/70 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-zinc-500 dark:text-zinc-400">
              Direct Memory Access Controller
            </span>
            <span className="text-[11px] px-2 py-0.5 rounded-full font-mono font-medium bg-zinc-200/80 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
              {step.phase}
            </span>
          </div>
          <h3 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
            Intel 8257 DMA Transfer & Bus Arbitration Engine
          </h3>
        </div>

        {/* Playback Controls */}
        <div className="flex items-center gap-1.5 self-start sm:self-auto">
          <Button
            size="sm"
            variant="outline"
            onClick={prevStep}
            title="Previous stage"
            className="h-8 px-2.5 text-xs font-medium"
          >
            <IconChevronLeft size={14} />
          </Button>
          <Button
            size="sm"
            variant={isPlaying ? 'secondary' : 'default'}
            onClick={() => setIsPlaying((p) => !p)}
            className="h-8 px-3 text-xs font-medium min-w-[70px]"
          >
            {isPlaying ? 'Pause' : 'Play'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={nextStep}
            title="Next stage"
            className="h-8 px-2.5 text-xs font-medium"
          >
            <IconChevronRight size={14} />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={reset}
            title="Reset simulation"
            className="h-8 px-2 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            <IconRotateCcw size={14} />
          </Button>
        </div>
      </div>

      {/* Channel and Mode Selectors */}
      <div className="flex flex-wrap items-center justify-between gap-3 my-4">
        <div className="flex items-center gap-1.5 text-xs font-mono">
          <span className="text-zinc-500 font-sans font-medium text-xs mr-1">DMA Channel:</span>
          {[0, 1, 2, 3].map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setSelectedChannel(ch)}
              className={cn(
                'px-2.5 py-1 rounded-lg border transition-colors cursor-pointer',
                selectedChannel === ch
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 font-bold shadow-2xs'
                  : 'bg-white dark:bg-zinc-900/60 border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
              )}
            >
              Ch {ch}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setTransferType('write')}
            className={cn(
              'px-2.5 py-1 rounded-lg border transition-colors cursor-pointer font-medium',
              transferType === 'write'
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-2xs'
                : 'bg-white dark:bg-zinc-900/60 border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
            )}
          >
            DMA Write (I/O → RAM)
          </button>
          <button
            type="button"
            onClick={() => setTransferType('read')}
            className={cn(
              'px-2.5 py-1 rounded-lg border transition-colors cursor-pointer font-medium',
              transferType === 'read'
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-2xs'
                : 'bg-white dark:bg-zinc-900/60 border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
            )}
          >
            DMA Read (RAM → I/O)
          </button>
        </div>
      </div>

      {/* Stages Timeline */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 my-3">
        {DMA_STAGES.map((s, idx) => {
          const isActive = idx === currentStepIndex
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setCurrentStepIndex(idx)
                setIsPlaying(false)
              }}
              className={cn(
                'px-2.5 py-1.5 rounded-lg text-left text-xs transition-all border',
                isActive
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 font-semibold shadow-2xs'
                  : 'bg-white dark:bg-zinc-800/60 border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              )}
            >
              <div className="text-[10px] font-mono opacity-80">Stage {idx + 1}</div>
              <div className="truncate font-medium">{s.title.split(':')[1]?.trim() || s.title}</div>
            </button>
          )
        })}
      </div>

      {/* Main Bus Architecture Visualizer */}
      <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-4 md:p-5 my-4 shadow-2xs">
        {/* Status Line: Bus Master and Control Strobes */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-zinc-100 dark:border-zinc-800 text-xs font-mono">
          <div className="flex items-center gap-2">
            <span className="text-zinc-500 font-sans">Active Bus Master:</span>
            <span
              className={cn(
                'px-2.5 py-0.5 rounded-md font-bold text-[11px] border',
                step.busMaster === '8257 DMA Controller'
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700'
              )}
            >
              {step.busMaster}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className={cn('px-2 py-0.5 rounded text-[11px] font-semibold border', step.hold ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900' : 'bg-zinc-100 text-zinc-400 border-zinc-200 dark:border-zinc-700 dark:bg-zinc-800')}>
              HOLD: {step.hold ? '1' : '0'}
            </span>
            <span className={cn('px-2 py-0.5 rounded text-[11px] font-semibold border', step.hlda ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900' : 'bg-zinc-100 text-zinc-400 border-zinc-200 dark:border-zinc-700 dark:bg-zinc-800')}>
              HLDA: {step.hlda ? '1' : '0'}
            </span>
            <span className={cn('px-2 py-0.5 rounded text-[11px] font-semibold border', step.dack ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900' : 'bg-zinc-100 text-zinc-400 border-zinc-200 dark:border-zinc-700 dark:bg-zinc-800')}>
              /DACK{selectedChannel}: {step.dack ? '0 (Active)' : '1'}
            </span>
            <span className={cn('px-2 py-0.5 rounded text-[11px] font-semibold border', step.tc ? 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-800' : 'bg-zinc-100 text-zinc-400 border-zinc-200 dark:border-zinc-700 dark:bg-zinc-800')}>
              TC: {step.tc ? 'PULSE' : '0'}
            </span>
          </div>
        </div>

        {/* 4 Architecture Units Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5">
          {/* Unit 1: Peripheral Device */}
          <div
            className={cn(
              'p-3.5 rounded-xl border transition-colors',
              step.drq
                ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-50 dark:bg-zinc-800/80 shadow-2xs'
                : 'border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30'
            )}
          >
            <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
              I/O Peripheral
            </div>
            <div className="font-semibold text-sm text-zinc-900 dark:text-zinc-100 mt-0.5 mb-1">
              Disk Controller
            </div>
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-700/60 rounded-lg p-2 font-mono text-center text-xs">
              <span className="text-zinc-500 block text-[10px]">DRQ{selectedChannel} Request</span>
              <span className="font-bold text-zinc-900 dark:text-zinc-100">{step.drq ? 'ASSERTED (HIGH)' : 'IDLE (LOW)'}</span>
            </div>
            <div className="mt-2 text-[11px] text-zinc-500">
              Hardware device asserting request.
            </div>
          </div>

          {/* Unit 2: 8257 DMA Controller */}
          <div
            className={cn(
              'p-3.5 rounded-xl border transition-colors',
              step.busMaster === '8257 DMA Controller'
                ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-50 dark:bg-zinc-800/80 shadow-2xs'
                : 'border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30'
            )}
          >
            <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
              Arbitrator / Controller
            </div>
            <div className="font-semibold text-sm text-zinc-900 dark:text-zinc-100 mt-0.5 mb-1">
              Intel 8257 DMAC
            </div>
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-700/60 rounded-lg p-2 font-mono text-center text-xs">
              <span className="text-zinc-500 block text-[10px]">Ch {selectedChannel} Address Reg</span>
              <span className="font-bold text-zinc-900 dark:text-zinc-100">8000H</span>
            </div>
            <div className="mt-2 text-[11px] text-zinc-500">
              Contains 16-bit DAR & 14-bit TC.
            </div>
          </div>

          {/* Unit 3: 8085 CPU */}
          <div
            className={cn(
              'p-3.5 rounded-xl border transition-colors',
              step.busMaster === '8085 CPU'
                ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-50 dark:bg-zinc-800/80 shadow-2xs'
                : 'border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30'
            )}
          >
            <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
              Host Processor
            </div>
            <div className="font-semibold text-sm text-zinc-900 dark:text-zinc-100 mt-0.5 mb-1">
              8085 MPU
            </div>
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-700/60 rounded-lg p-2 font-mono text-center text-xs">
              <span className="text-zinc-500 block text-[10px]">CPU Bus State</span>
              <span className="font-bold text-zinc-900 dark:text-zinc-100">{step.hlda ? 'TRI-STATED (High-Z)' : 'DRIVING BUS'}</span>
            </div>
            <div className="mt-2 text-[11px] text-zinc-500">
              Suspends execution when HLDA=1.
            </div>
          </div>

          {/* Unit 4: System RAM */}
          <div
            className={cn(
              'p-3.5 rounded-xl border transition-colors',
              step.transferDirection !== 'idle'
                ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-50 dark:bg-zinc-800/80 shadow-2xs'
                : 'border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30'
            )}
          >
            <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
              Target Storage
            </div>
            <div className="font-semibold text-sm text-zinc-900 dark:text-zinc-100 mt-0.5 mb-1">
              System RAM
            </div>
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-700/60 rounded-lg p-2 font-mono text-center text-xs">
              <span className="text-zinc-500 block text-[10px]">Location 8000H</span>
              <span className="font-bold text-zinc-900 dark:text-zinc-100">{step.dack ? 'Writing A5H' : 'Ready'}</span>
            </div>
            <div className="mt-2 text-[11px] text-zinc-500">
              Receives byte directly via /MEMW.
            </div>
          </div>
        </div>

        {/* Bus Traffic Monitor */}
        <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
          <div className="flex items-center gap-2">
            <span className="text-zinc-500">Address Bus (A15–A0):</span>
            <span className="font-semibold text-zinc-900 dark:text-zinc-100">{step.addressBus}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-zinc-500">Data Bus (D7–D0):</span>
            <span className="font-semibold text-zinc-900 dark:text-zinc-100">{step.dataBus}</span>
          </div>
        </div>
      </div>

      {/* Explanatory Pedagogical Card */}
      <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-4 shadow-2xs">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="w-2 h-2 rounded-full bg-zinc-900 dark:bg-zinc-100" />
          <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{step.title}</h4>
        </div>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">{step.explanation}</p>
        <div className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 text-xs font-mono text-zinc-500 flex items-center justify-between">
          <span>Mode: {transferType === 'write' ? 'Fly-by DMA Write (Peripheral → Memory)' : 'Fly-by DMA Read (Memory → Peripheral)'}</span>
          <span>Stage {currentStepIndex + 1} of {DMA_STAGES.length}</span>
        </div>
      </div>
    </div>
  )
}
