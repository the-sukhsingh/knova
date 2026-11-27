import type { ChapterDocumentData } from './content-service'

// Section A: 8085 8-bit Microprocessor
import secA01Tex from '../content/microprocessor/section-a-8085/01-architecture-and-registers.tex?raw'
import secA02Tex from '../content/microprocessor/section-a-8085/02-pin-diagram-and-signals.tex?raw'
import secA03Tex from '../content/microprocessor/section-a-8085/03-memory-mapping-and-interfacing.tex?raw'
import secA04Tex from '../content/microprocessor/section-a-8085/04-addressing-modes-and-instruction-set.tex?raw'
import secA05Tex from '../content/microprocessor/section-a-8085/05-timing-diagrams-and-machine-cycles.tex?raw'
import secA06Tex from '../content/microprocessor/section-a-8085/06-interrupts-and-serial-io.tex?raw'
import secA07Tex from '../content/microprocessor/section-a-8085/07-8085-assembly-programs.tex?raw'

// Section B: 8086 16-bit Microprocessor
import secB01Tex from '../content/microprocessor/section-b-8086/01-architecture-and-segmentation.tex?raw'
import secB02Tex from '../content/microprocessor/section-b-8086/02-pin-diagram-and-operating-modes.tex?raw'
import secB03Tex from '../content/microprocessor/section-b-8086/03-addressing-modes-and-instruction-set.tex?raw'
import secB04Tex from '../content/microprocessor/section-b-8086/04-interrupt-system.tex?raw'

// Section C: Interfacing ICs (8255, 8257, 8259, 8251)
import secC01Tex from '../content/microprocessor/section-c-interfacing/01-8255-ppi.tex?raw'
import secC02Tex from '../content/microprocessor/section-c-interfacing/02-8257-dma-controller.tex?raw'
import secC03Tex from '../content/microprocessor/section-c-interfacing/03-8259-pic.tex?raw'
import secC04Tex from '../content/microprocessor/section-c-interfacing/04-8251-usart.tex?raw'

// Section D: Microcontrollers and Advanced Processors
import secD01Tex from '../content/microprocessor/section-d-microcontroller/01-risc-vs-cisc-architectures.tex?raw'
import secD02Tex from '../content/microprocessor/section-d-microcontroller/02-8051-microcontroller-architecture.tex?raw'
import secD03Tex from '../content/microprocessor/section-d-microcontroller/03-8051-pins-timers-and-peripherals.tex?raw'
import secD04Tex from '../content/microprocessor/section-d-microcontroller/04-x86-evolution-80186-to-pentium.tex?raw'

// Common decoders
const UP_DECODERS = {
  '8085-flags-decoder': {
    formula: 'F = S \\cdot 2^7 + Z \\cdot 2^6 + AC \\cdot 2^4 + P \\cdot 2^2 + 1 \\cdot 2^1 + CY \\cdot 2^0',
    title: '8085 Flag Register Byte Decoder',
    plainEnglish:
      'The 8-bit Flag register stores ALU status across five active 1-bit flags (Sign, Zero, Auxiliary Carry, Parity, Carry). Bits 5, 3, and 1 occupy fixed placeholder states.',
    terms: [
      { symbol: 'S', name: 'Sign Flag (Bit 7)', shape: '1 bit', description: 'Mirrors MSB bit 7 of the ALU output. 1 indicates negative in two\'s complement.' },
      { symbol: 'Z', name: 'Zero Flag (Bit 6)', shape: '1 bit', description: 'Set to 1 if the calculation result equals 00H; 0 if non-zero.' },
      { symbol: 'AC', name: 'Auxiliary Carry Flag (Bit 4)', shape: '1 bit', description: 'Set to 1 when addition produces a carry from bit D3 to D4. Used by DAA.' },
      { symbol: 'P', name: 'Parity Flag (Bit 2)', shape: '1 bit', description: 'Set to 1 if the accumulator contains an even number of 1-bits (even parity).' },
      { symbol: 'CY', name: 'Carry Flag (Bit 0)', shape: '1 bit', description: 'Set to 1 if an arithmetic operation generates a carry out of MSB bit D7, or a borrow in subtraction.' },
    ],
  },
  '8086-address-decoder': {
    formula: '\\text{Physical Address} = (\\text{Segment Register} \\times 10\\text{H}) + \\text{Offset Register}',
    title: '8086 20-Bit Physical Address Generator',
    plainEnglish:
      'The 8086 hardware shifts the 16-bit segment base address left by 4 bits (multiplying by 16 in decimal or 10H in hex) and adds the 16-bit offset to form a 20-bit address capable of accessing 1 MB of RAM.',
    terms: [
      { symbol: '\\text{Segment}', name: 'Segment Base Register', shape: '16 bits', description: 'Holds the base paragraph address (CS, DS, SS, or ES) aligned to a 16-byte boundary.' },
      { symbol: '\\times 10\\text{H}', name: '4-bit Left Shift', shape: 'Constant', description: 'Shifts the base left by 4 bit positions, appending 4 zero bits at the LSB to expand 16 bits to 20 bits.' },
      { symbol: '\\text{Offset}', name: 'Displacement Offset', shape: '16 bits', description: 'The 16-bit displacement pointer (IP, SP, BP, SI, DI, or BX) within the 64 KB segment window.' },
    ],
  },
}

// SECTION A: 8085 8-BIT MICROPROCESSOR
export const UP_SECTION_01_CHAPTERS: ChapterDocumentData[] = [
  {
    id: 'architecture-and-registers',
    subjectId: 'microprocessor',
    sectionId: '8085-microprocessor',
    slug: 'architecture-and-registers',
    title: '8085 Architecture, Functional Blocks & Registers',
    summary: 'Internal bus structure, ALU, general-purpose register pairs (BC, DE, HL), pointers, and the 8-bit flag status register.',
    readTime: '9 min read',
    order: 1,
    level: 'Foundational',
    source: secA01Tex,
    decoders: UP_DECODERS,
  },
  {
    id: 'pin-diagram-and-signals',
    subjectId: 'microprocessor',
    sectionId: '8085-microprocessor',
    slug: 'pin-diagram-and-signals',
    title: '8085 40-Pin DIP Layout & Signal Demultiplexing',
    summary: 'Multiplexed AD0–AD7 lines, Address Latch Enable (ALE) with 74LS373, control strobes (RD, WR, IO/M), clock, and reset logic.',
    readTime: '10 min read',
    order: 2,
    level: 'Foundational',
    source: secA02Tex,
    decoders: UP_DECODERS,
  },
  {
    id: 'memory-mapping-and-interfacing',
    subjectId: 'microprocessor',
    sectionId: '8085-microprocessor',
    slug: 'memory-mapping-and-interfacing',
    title: 'Memory Mapping, 74LS138 Decoding & I/O Schemes',
    summary: '64 KB address space, absolute vs partial decoding, foldback memory, and Memory-Mapped I/O vs I/O-Mapped I/O comparison.',
    readTime: '11 min read',
    order: 3,
    level: 'Intermediate',
    source: secA03Tex,
    decoders: UP_DECODERS,
  },
  {
    id: 'addressing-modes-and-instruction-set',
    subjectId: 'microprocessor',
    sectionId: '8085-microprocessor',
    slug: 'addressing-modes-and-instruction-set',
    title: 'Addressing Modes, Instruction Formats & Opcodes',
    summary: 'The 5 addressing modes, 1/2/3-byte formats, arithmetic, logic, branch, and data transfer instruction classifications.',
    readTime: '12 min read',
    order: 4,
    level: 'Intermediate',
    source: secA04Tex,
    decoders: UP_DECODERS,
  },
  {
    id: 'timing-diagrams-and-machine-cycles',
    subjectId: 'microprocessor',
    sectionId: '8085-microprocessor',
    slug: 'timing-diagrams-and-machine-cycles',
    title: 'Timing Diagrams, Machine Cycles & T-States',
    summary: 'Clock cycles, Opcode Fetch (4T), Memory Read/Write (3T), I/O Read/Write, and bus timing waveform synchronization.',
    readTime: '11 min read',
    order: 5,
    level: 'Intermediate',
    source: secA05Tex,
    decoders: UP_DECODERS,
  },
  {
    id: 'interrupts-and-serial-io',
    subjectId: 'microprocessor',
    sectionId: '8085-microprocessor',
    slug: 'interrupts-and-serial-io',
    title: '8085 Hardware & Software Interrupts, SIM/RIM & Serial I/O',
    summary: 'Hardware vs software interrupts, TRAP, RST 7.5–5.5, INTR, priority resolution, vector locations, SIM/RIM masking, and SID/SOD lines.',
    readTime: '10 min read',
    order: 6,
    level: 'Advanced',
    source: secA06Tex,
    decoders: UP_DECODERS,
  },
  {
    id: '8085-assembly-programs',
    subjectId: 'microprocessor',
    sectionId: '8085-microprocessor',
    slug: '8085-assembly-programs',
    title: '8085 Assembly Language Programming',
    summary: '16 core syllabus programs with full opcode tables, data transfer, arithmetic, BCD, code conversion, array max, and bubble sort.',
    readTime: '15 min read',
    order: 7,
    level: 'Advanced',
    source: secA07Tex,
    decoders: UP_DECODERS,
  },
]

// SECTION B: 8086 16-BIT MICROPROCESSOR
export const UP_SECTION_02_CHAPTERS: ChapterDocumentData[] = [
  {
    id: '8086-architecture-and-segmentation',
    subjectId: 'microprocessor',
    sectionId: '8086-microprocessor',
    slug: '8086-architecture-and-segmentation',
    title: '8086 BIU/EU Architecture & 1 MB Memory Segmentation',
    summary: 'Pipelined Bus Interface Unit (BIU), Execution Unit (EU), 6-byte queue, segment registers, and 20-bit physical address math.',
    readTime: '12 min read',
    order: 1,
    level: 'Foundational',
    source: secB01Tex,
    decoders: UP_DECODERS,
  },
  {
    id: '8086-pin-diagram-and-operating-modes',
    subjectId: 'microprocessor',
    sectionId: '8086-microprocessor',
    slug: '8086-pin-diagram-and-operating-modes',
    title: '8086 Pinout, Minimum vs Maximum Modes & 8088 Comparison',
    summary: 'Memory banks (Even/Odd via BHE), Minimum vs Maximum modes, 8288 bus controller, and architectural differences with the 8088.',
    readTime: '11 min read',
    order: 2,
    level: 'Intermediate',
    source: secB02Tex,
    decoders: UP_DECODERS,
  },
  {
    id: '8086-addressing-modes-and-instruction-set',
    subjectId: 'microprocessor',
    sectionId: '8086-microprocessor',
    slug: '8086-addressing-modes-and-instruction-set',
    title: '8086 Addressing Modes & Advanced String Operations',
    summary: 'Effective address formulas, based/indexed modes, XLAT lookup table conversion, and REP string manipulation primitives.',
    readTime: '11 min read',
    order: 3,
    level: 'Intermediate',
    source: secB03Tex,
    decoders: UP_DECODERS,
  },
  {
    id: '8086-interrupt-system',
    subjectId: 'microprocessor',
    sectionId: '8086-microprocessor',
    slug: '8086-interrupt-system',
    title: '8086 Interrupt Vector Table (IVT) & Dedicated Types 0–4',
    summary: '1 KB Interrupt Vector Table, 256 vector types, dedicated Divide Error/NMI/Breakpoint/Overflow interrupts, and IRET.',
    readTime: '10 min read',
    order: 4,
    level: 'Advanced',
    source: secB04Tex,
    decoders: UP_DECODERS,
  },
]

// SECTION C: INTERFACING ICS
export const UP_SECTION_03_CHAPTERS: ChapterDocumentData[] = [
  {
    id: '8255-programmable-peripheral-interface',
    subjectId: 'microprocessor',
    sectionId: 'interfacing-ics',
    slug: '8255-programmable-peripheral-interface',
    title: '8255 PPI: Architecture, Modes 0/1/2 & Control Words',
    summary: '24 I/O pins across Ports A, B, C, I/O configuration vs BSR modes, handshaking signals, and peripheral interfacing.',
    readTime: '12 min read',
    order: 1,
    level: 'Intermediate',
    source: secC01Tex,
    decoders: UP_DECODERS,
  },
  {
    id: '8257-dma-controller',
    subjectId: 'microprocessor',
    sectionId: 'interfacing-ics',
    slug: '8257-dma-controller',
    title: '8257 DMA Controller: Architecture & Bus Mastership',
    summary: '4 independent DMA channels, cycle stealing vs burst mode, HOLD/HLDA handshaking, address/count registers, and high-speed I/O.',
    readTime: '11 min read',
    order: 2,
    level: 'Advanced',
    source: secC02Tex,
    decoders: UP_DECODERS,
  },
  {
    id: '8259-priority-interrupt-controller',
    subjectId: 'microprocessor',
    sectionId: 'interfacing-ics',
    slug: '8259-priority-interrupt-controller',
    title: '8259 PIC: Priority Resolver, Cascading & ICW/OCW Words',
    summary: 'IRR, ISR, IMR registers, cascading up to 64 priority interrupt inputs, Initialization Words (ICW1–4), and End of Interrupt (EOI).',
    readTime: '12 min read',
    order: 3,
    level: 'Advanced',
    source: secC03Tex,
    decoders: UP_DECODERS,
  },
  {
    id: '8251-usart-serial-communication',
    subjectId: 'microprocessor',
    sectionId: 'interfacing-ics',
    slug: '8251-usart-serial-communication',
    title: '8251 USART: Serial Communication, Mode & Status Words',
    summary: 'Asynchronous and synchronous frames, transmitter/receiver buffers, baud rate factors, parity, framing errors, and RS-232 signals.',
    readTime: '11 min read',
    order: 4,
    level: 'Advanced',
    source: secC04Tex,
    decoders: UP_DECODERS,
  },
]

// SECTION D: MICROCONTROLLERS & ADVANCED PROCESSORS
export const UP_SECTION_04_CHAPTERS: ChapterDocumentData[] = [
  {
    id: 'risc-vs-cisc-architectures',
    subjectId: 'microprocessor',
    sectionId: 'microcontrollers-and-advanced-processors',
    slug: 'risc-vs-cisc-architectures',
    title: 'RISC vs. CISC Architectures: Philosophy & Design',
    summary: 'Instruction complexity, CPI, Load/Store pipeline, memory-to-memory addressing, compiler vs silicon complexity, and modern x86 $\\mu$ops.',
    readTime: '10 min read',
    order: 1,
    level: 'Foundational',
    source: secD01Tex,
    decoders: UP_DECODERS,
  },
  {
    id: '8051-microcontroller-architecture',
    subjectId: 'microprocessor',
    sectionId: 'microcontrollers-and-advanced-processors',
    slug: '8051-microcontroller-architecture',
    title: '8051 Architecture, Harvard Memory & On-Chip RAM Map',
    summary: 'Computer-on-a-chip, 128 bytes RAM (Register Banks 0–3, Bit-Addressable Area, Scratchpad), SFR register space, and PSW flags.',
    readTime: '12 min read',
    order: 2,
    level: 'Intermediate',
    source: secD02Tex,
    decoders: UP_DECODERS,
  },
  {
    id: '8051-pins-timers-and-peripherals',
    subjectId: 'microprocessor',
    sectionId: 'microcontrollers-and-advanced-processors',
    slug: '8051-pins-timers-and-peripherals',
    title: '8051 Pinout, Ports, Timers & Microprocessor Comparison',
    summary: 'Open-drain Port 0 pull-ups, Port 3 alternate signals, Timers 0/1 (Modes 0–3), UART baud rate generation, and $\\mu$P vs $\\mu$C comparison.',
    readTime: '11 min read',
    order: 3,
    level: 'Intermediate',
    source: secD03Tex,
    decoders: UP_DECODERS,
  },
  {
    id: 'x86-evolution-80186-to-pentium',
    subjectId: 'microprocessor',
    sectionId: 'microcontrollers-and-advanced-processors',
    slug: 'x86-evolution-80186-to-pentium',
    title: 'x86 Evolution: 80186, 80286 Protected Mode, 80386 & Pentium',
    summary: '80286 MMU privilege rings, 80386 32-bit paging and V86 mode, 80486 on-chip FPU/cache, and Pentium superscalar dual pipeline execution.',
    readTime: '13 min read',
    order: 4,
    level: 'Advanced',
    source: secD04Tex,
    decoders: UP_DECODERS,
  },
]
