import * as React from 'react'
import { cn } from '../../../lib/utils'

interface PinInfo {
  num: number
  name: string
  side: 'left' | 'right'
  type: 'Address' | 'Address/Data' | 'Control & Status' | 'Interrupt' | 'Serial I/O' | 'DMA' | 'Power/Clock'
  direction: 'Input' | 'Output' | 'Bidirectional' | 'Power'
  description: string
  details: string
}

const PIN_DATA: PinInfo[] = [
  // Left side pins (1 to 20)
  { num: 1, name: 'X1', side: 'left', type: 'Power/Clock', direction: 'Input', description: 'Crystal Oscillator Input 1', details: 'Connected to a quartz crystal or LC network to set internal clock frequency. The internal clock frequency is half the crystal frequency (e.g. 6 MHz crystal yields 3 MHz operating frequency).' },
  { num: 2, name: 'X2', side: 'left', type: 'Power/Clock', direction: 'Input', description: 'Crystal Oscillator Input 2', details: 'Complementary crystal oscillator terminal matching Pin 1.' },
  { num: 3, name: 'RESET OUT', side: 'left', type: 'Control & Status', direction: 'Output', description: 'System Reset Output', details: 'Active-high output that indicates the MPU is being reset. Used to synchronize resetting of peripheral ICs (like 8255, 8259).' },
  { num: 4, name: 'SOD', side: 'left', type: 'Serial I/O', direction: 'Output', description: 'Serial Output Data', details: 'Serial output line controlled by software instruction SIM (Set Interrupt Mask). When bit 6 of Accumulator is 1 during SIM, bit 7 is latched onto SOD.' },
  { num: 5, name: 'SID', side: 'left', type: 'Serial I/O', direction: 'Input', description: 'Serial Input Data', details: 'Serial input line read into bit 7 of Accumulator when the RIM (Read Interrupt Mask) instruction executes.' },
  { num: 6, name: 'TRAP', side: 'left', type: 'Interrupt', direction: 'Input', description: 'Non-Maskable Vectored Interrupt', details: 'Highest priority interrupt in 8085. Both edge- and level-sensitive to prevent false triggering while ensuring detection. Vectors to 0024H. Cannot be disabled by software (EI/DI).' },
  { num: 7, name: 'RST 7.5', side: 'left', type: 'Interrupt', direction: 'Input', description: 'Restart 7.5 Interrupt', details: 'Second highest priority. Rising-edge sensitive; internally registered in an internal flip-flop. Vectors to 003CH. Can be masked via SIM.' },
  { num: 8, name: 'RST 6.5', side: 'left', type: 'Interrupt', direction: 'Input', description: 'Restart 6.5 Interrupt', details: 'Third priority. Level-sensitive interrupt. Vectors to 0034H. Must be held high until sampled in penultimate T-state of instruction cycle.' },
  { num: 9, name: 'RST 5.5', side: 'left', type: 'Interrupt', direction: 'Input', description: 'Restart 5.5 Interrupt', details: 'Fourth priority. Level-sensitive. Vectors to 002CH. Maskable via SIM instruction.' },
  { num: 10, name: 'INTR', side: 'left', type: 'Interrupt', direction: 'Input', description: 'Interrupt Request', details: 'Lowest priority interrupt. General-purpose level-triggered maskable request. Non-vectored: the interrupting device must supply an opcode (such as CALL or RST n) on the data bus upon receiving INTA\'.' },
  { num: 11, name: 'INTA\'', side: 'left', type: 'Interrupt', direction: 'Output', description: 'Interrupt Acknowledge', details: 'Active-low output indicating the CPU acknowledged an INTR request. Strobe used by external logic to gate vector instruction onto data bus.' },
  { num: 12, name: 'AD0', side: 'left', type: 'Address/Data', direction: 'Bidirectional', description: 'Time-Multiplexed Address/Data Bit 0', details: 'Contains lower-order address bit A0 during T1 state of machine cycle; carries data bit D0 during T2, T3, and T4 states.' },
  { num: 13, name: 'AD1', side: 'left', type: 'Address/Data', direction: 'Bidirectional', description: 'Time-Multiplexed Address/Data Bit 1', details: 'Carries A1 during T1; carries D1 during subsequent states.' },
  { num: 14, name: 'AD2', side: 'left', type: 'Address/Data', direction: 'Bidirectional', description: 'Time-Multiplexed Address/Data Bit 2', details: 'Carries A2 during T1; carries D2 during subsequent states.' },
  { num: 15, name: 'AD3', side: 'left', type: 'Address/Data', direction: 'Bidirectional', description: 'Time-Multiplexed Address/Data Bit 3', details: 'Carries A3 during T1; carries D3 during subsequent states.' },
  { num: 16, name: 'AD4', side: 'left', type: 'Address/Data', direction: 'Bidirectional', description: 'Time-Multiplexed Address/Data Bit 4', details: 'Carries A4 during T1; carries D4 during subsequent states.' },
  { num: 17, name: 'AD5', side: 'left', type: 'Address/Data', direction: 'Bidirectional', description: 'Time-Multiplexed Address/Data Bit 5', details: 'Carries A5 during T1; carries D5 during subsequent states.' },
  { num: 18, name: 'AD6', side: 'left', type: 'Address/Data', direction: 'Bidirectional', description: 'Time-Multiplexed Address/Data Bit 6', details: 'Carries A6 during T1; carries D6 during subsequent states.' },
  { num: 19, name: 'AD7', side: 'left', type: 'Address/Data', direction: 'Bidirectional', description: 'Time-Multiplexed Address/Data Bit 7', details: 'Carries A7 during T1; carries D7 during subsequent states.' },
  { num: 20, name: 'Vss', side: 'left', type: 'Power/Clock', direction: 'Power', description: 'Ground Reference', details: '0V System electrical ground.' },

  // Right side pins (40 down to 21)
  { num: 40, name: 'Vcc', side: 'right', type: 'Power/Clock', direction: 'Power', description: '+5V Power Supply', details: 'Standard single +5V DC power supply input.' },
  { num: 39, name: 'HOLD', side: 'right', type: 'DMA', direction: 'Input', description: 'DMA Hold Request', details: 'Active-high input from DMA controller (e.g. 8257). Requests MPU to relinquish address and data buses. CPU tri-states buses after current machine cycle.' },
  { num: 38, name: 'HLDA', side: 'right', type: 'DMA', direction: 'Output', description: 'DMA Hold Acknowledge', details: 'Active-high output confirming CPU has suspended execution and floated address, data, and control lines, giving bus mastership to DMA controller.' },
  { num: 37, name: 'CLK OUT', side: 'right', type: 'Power/Clock', direction: 'Output', description: 'System Clock Output', details: 'Square wave clock output running at operating frequency (half crystal frequency). Used as system clock for peripheral ICs.' },
  { num: 36, name: 'RESET IN\'', side: 'right', type: 'Control & Status', direction: 'Input', description: 'Active-Low Reset Input', details: 'When low, resets Program Counter (PC) to 0000H, clears instruction register and flags. Must be held low for at least 3 clock periods.' },
  { num: 35, name: 'READY', side: 'right', type: 'Control & Status', direction: 'Input', description: 'Memory / IO Ready Signal', details: 'Sampled in T2 state. If high, memory/IO device is ready; if low, 8085 enters wait states (Tw) allowing slow memories to complete data transfer.' },
  { num: 34, name: 'IO/M\'', side: 'right', type: 'Control & Status', direction: 'Output', description: 'IO / Memory Cycle Identifier', details: 'High indicates an I/O operation (IN, OUT); Low indicates a memory access (Opcode Fetch, Memory Read, Memory Write).' },
  { num: 33, name: 'S1', side: 'right', type: 'Control & Status', direction: 'Output', description: 'Machine Cycle Status Bit 1', details: 'Used with IO/M\' and S0 to identify current bus cycle. (IO/M\', S1, S0): 0,1,1 = Opcode Fetch; 0,1,0 = Memory Read; 0,0,1 = Memory Write; 1,1,0 = I/O Read; 1,0,1 = I/O Write.' },
  { num: 32, name: 'RD\'', side: 'right', type: 'Control & Status', direction: 'Output', description: 'Active-Low Read Strobe', details: 'When low, signals selected memory or I/O device to place data onto data bus.' },
  { num: 31, name: 'WR\'', side: 'right', type: 'Control & Status', direction: 'Output', description: 'Active-Low Write Strobe', details: 'When low, indicates data on data bus is valid and ready to be written into selected memory location or I/O port.' },
  { num: 30, name: 'ALE', side: 'right', type: 'Control & Status', direction: 'Output', description: 'Address Latch Enable', details: 'High-going positive pulse generated during T1 of every machine cycle. Used as clock strobe for external latch (74LS373) to demultiplex AD0-AD7 into separate A0-A7.' },
  { num: 29, name: 'S0', side: 'right', type: 'Control & Status', direction: 'Output', description: 'Machine Cycle Status Bit 0', details: 'Status bit pairing with S1 and IO/M\' to encode bus cycle status.' },
  { num: 28, name: 'A15', side: 'right', type: 'Address', direction: 'Output', description: 'Unmultiplexed Address Bit 15', details: 'Most significant bit of 16-bit address bus. Carries address throughout T1 to T4.' },
  { num: 27, name: 'A14', side: 'right', type: 'Address', direction: 'Output', description: 'Unmultiplexed Address Bit 14', details: 'Carries A14 throughout instruction cycle.' },
  { num: 26, name: 'A13', side: 'right', type: 'Address', direction: 'Output', description: 'Unmultiplexed Address Bit 13', details: 'Carries A13 throughout instruction cycle.' },
  { num: 25, name: 'A12', side: 'right', type: 'Address', direction: 'Output', description: 'Unmultiplexed Address Bit 12', details: 'Carries A12 throughout instruction cycle.' },
  { num: 24, name: 'A11', side: 'right', type: 'Address', direction: 'Output', description: 'Unmultiplexed Address Bit 11', details: 'Carries A11 throughout instruction cycle.' },
  { num: 23, name: 'A10', side: 'right', type: 'Address', direction: 'Output', description: 'Unmultiplexed Address Bit 10', details: 'Carries A10 throughout instruction cycle.' },
  { num: 22, name: 'A9', side: 'right', type: 'Address', direction: 'Output', description: 'Unmultiplexed Address Bit 9', details: 'Carries A9 throughout instruction cycle.' },
  { num: 21, name: 'A8', side: 'right', type: 'Address', direction: 'Output', description: 'Unmultiplexed Address Bit 8', details: 'Carries A8 throughout instruction cycle.' },
]

const PIN_CATEGORIES = [
  'All Pins',
  'Address/Data',
  'Control & Status',
  'Interrupt',
  'Serial I/O',
  'DMA',
  'Power/Clock',
] as const

export function Interactive8085Pinout() {
  const [selectedPinNum, setSelectedPinNum] = React.useState<number>(30) // Default to ALE
  const [activeCategory, setActiveCategory] = React.useState<string>('All Pins')

  const selectedPin = React.useMemo(
    () => PIN_DATA.find((p) => p.num === selectedPinNum) ?? PIN_DATA[0],
    [selectedPinNum]
  )

  const leftPins = PIN_DATA.filter((p) => p.side === 'left').sort((a, b) => a.num - b.num)
  const rightPins = PIN_DATA.filter((p) => p.side === 'right').sort((a, b) => b.num - a.num) // 40 down to 21

  return (
    <div className="my-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-[#fafafa] dark:bg-[#18181b]/70 p-5 md:p-6 shadow-xs font-sans">
      {/* Header */}
      <div className="pb-4 border-b border-zinc-200/70 dark:border-zinc-800 mb-4">
        <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-zinc-500 dark:text-zinc-400">
          DIP-40 Package Explorer
        </span>
        <h3 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
          Intel 8085 Pin Diagram & Signal Functions
        </h3>
        <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
          Select a pin group or click any pin on the silicon package to inspect its electrical direction, multiplexing behavior, and functional role.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-zinc-100/80 dark:bg-zinc-800/60 rounded-xl text-xs mb-4">
        {PIN_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={cn(
              'px-3 py-1.5 rounded-lg transition-colors font-medium cursor-pointer border',
              activeCategory === cat
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 shadow-2xs font-semibold'
                : 'bg-white dark:bg-zinc-900/60 border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Visual 40-Pin Chip Representation */}
        <div className="lg:col-span-7 bg-white dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800 p-5 rounded-xl font-mono text-xs shadow-2xs">
          <div className="text-center font-bold tracking-widest text-zinc-500 dark:text-zinc-400 mb-3 uppercase text-[11px]">
            Intel 8085AH Dual In-Line Package (DIP-40)
          </div>

          <div className="relative border border-zinc-300 dark:border-zinc-700/80 rounded-xl p-3.5 bg-zinc-50/70 dark:bg-zinc-800/30">
            {/* Top Notch */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-3.5 border-b border-x border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 rounded-b-full shadow-2xs" />

            <div className="grid grid-cols-2 gap-3 pt-2">
              {/* Left Column Pins: 1 to 20 */}
              <div className="space-y-1">
                {leftPins.map((pin) => {
                  const isHighlighted = activeCategory === 'All Pins' || pin.type.includes(activeCategory)
                  const isSelected = pin.num === selectedPinNum
                  return (
                    <button
                      key={pin.num}
                      type="button"
                      onClick={() => setSelectedPinNum(pin.num)}
                      className={cn(
                        'w-full flex items-center justify-between px-2.5 py-1 rounded-lg text-left transition-all cursor-pointer border',
                        isSelected
                          ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 font-bold shadow-2xs'
                          : isHighlighted
                          ? 'bg-white dark:bg-zinc-800 border-zinc-200/80 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:border-zinc-400'
                          : 'bg-transparent border-transparent text-zinc-400 dark:text-zinc-600 hover:text-zinc-600 dark:hover:text-zinc-400'
                      )}
                    >
                      <span className="text-[10px] opacity-75">{pin.num}</span>
                      <span className="font-semibold">{pin.name}</span>
                    </button>
                  )
                })}
              </div>

              {/* Right Column Pins: 40 down to 21 */}
              <div className="space-y-1">
                {rightPins.map((pin) => {
                  const isHighlighted = activeCategory === 'All Pins' || pin.type.includes(activeCategory)
                  const isSelected = pin.num === selectedPinNum
                  return (
                    <button
                      key={pin.num}
                      type="button"
                      onClick={() => setSelectedPinNum(pin.num)}
                      className={cn(
                        'w-full flex items-center justify-between px-2.5 py-1 rounded-lg text-left transition-all cursor-pointer border',
                        isSelected
                          ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100 font-bold shadow-2xs'
                          : isHighlighted
                          ? 'bg-white dark:bg-zinc-800 border-zinc-200/80 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:border-zinc-400'
                          : 'bg-transparent border-transparent text-zinc-400 dark:text-zinc-600 hover:text-zinc-600 dark:hover:text-zinc-400'
                      )}
                    >
                      <span className="font-semibold">{pin.name}</span>
                      <span className="text-[10px] opacity-75">{pin.num}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Pin Detail Card */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 shadow-2xs">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3 mb-3.5">
              <div>
                <span className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider">Pin {selectedPin.num}</span>
                <h3 className="text-xl font-bold font-mono text-zinc-900 dark:text-zinc-100">{selectedPin.name}</h3>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold font-mono border bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700">
                {selectedPin.direction}
              </span>
            </div>

            <div className="space-y-3.5 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
              <div>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100 block mb-0.5">Classification:</span>
                <span className="inline-block px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[11px]">
                  {selectedPin.type}
                </span>
              </div>

              <div>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100 block mb-0.5">Primary Function:</span>
                <p>{selectedPin.description}</p>
              </div>

              <div>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100 block mb-0.5">Engineering Details:</span>
                <p className="text-zinc-600 dark:text-zinc-400">{selectedPin.details}</p>
              </div>
            </div>
          </div>

          {/* Quick Demux Reference Box */}
          <div className="p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 text-xs text-zinc-700 dark:text-zinc-300 space-y-1 shadow-2xs">
            <span className="font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <span>💡</span> Silicon Demultiplexing Rule:
            </span>
            <p className="text-[11.5px] leading-relaxed text-zinc-600 dark:text-zinc-400">
              8085 saves 8 physical pins by time-multiplexing <strong>AD0–AD7</strong>. Pin 30 (ALE) fires HIGH during T1 to strobe the low address byte into an external 74LS373 latch before the bus transforms into a data carrier during T2–T3.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
