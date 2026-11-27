import { lessons } from '../../../data/lessons'
import type { Chapter, Section, Subject, UserProfile } from '../types'
import { ALL_UP_CHAPTERS } from '../../lib/content-service'

const MICROPROCESSOR_MODULES = [
  {
    id: '8085-microprocessor',
    title: '8085 8-Bit Architecture & Programming',
    description: 'Explore the internal architecture, functional blocks, pin multiplexing, memory decoding, instruction set, timing diagrams, and interrupt structure of the 8085.',
  },
  {
    id: '8086-microprocessor',
    title: '8086 & 8088 16-Bit Microprocessors',
    description: 'Study the BIU/EU architecture, memory segmentation, minimum and maximum modes, addressing, and interrupts.',
  },
  {
    id: 'interfacing-ics',
    title: 'Peripheral Interfacing & Support Controllers',
    description: 'Learn how the 8255, 8257, 8259, and 8251 support parallel I/O, DMA, interrupts, and serial communication.',
  },
  {
    id: 'microcontrollers-and-advanced-processors',
    title: '8051 Microcontroller & Advanced x86 Evolution',
    description: 'Compare processor architectures, explore the 8051, and trace x86 evolution.',
  },
] as const

const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function mapChapter(lesson: (typeof lessons)[number], order: number): Chapter {
  return {
    id: lesson.slug,
    slug: lesson.slug,
    title: lesson.title,
    summary: lesson.summary,
    readTime: `${lesson.readMinutes} min read`,
    order,
    level: 'Foundational',
    content: { lead: lesson.summary, sections: [], keyTakeaways: [] },
  }
}

function mapMicroprocessorChapter(doc: (typeof ALL_UP_CHAPTERS)[number], order: number): Chapter {
  return {
    id: doc.id,
    slug: doc.slug,
    title: doc.title,
    summary: doc.summary,
    readTime: doc.readTime,
    order,
    level: doc.level,
    content: { lead: doc.summary, sections: [], keyTakeaways: [] },
  }
}

const lessonSubjects: Subject[] = Array.from(new Set(lessons.map((lesson) => lesson.subject))).map((title) => {
  const id = slugify(title)
  const subjectLessons = lessons.filter((lesson) => lesson.subject === title)
  const isMicroprocessor = title === 'Advanced Microprocessor'
  const sections: Section[] = isMicroprocessor
    ? MICROPROCESSOR_MODULES.map((module, index) => ({
        id: module.id,
        slug: module.id,
        title: module.title,
        description: module.description,
        order: index + 1,
        chapters: ALL_UP_CHAPTERS.filter((chapter) => chapter.sectionId === module.id)
          .map((chapter, chapterIndex) => mapMicroprocessorChapter(chapter, chapterIndex + 1)),
      }))
    : [{
        id: `${id}-core`,
        slug: `${id}-core`,
        title: `${title} foundations`,
        description: `Core ideas and practical foundations in ${title.toLowerCase()}.`,
        order: 1,
        chapters: subjectLessons.map((lesson, index) => mapChapter(lesson, index + 1)),
      }]

  return {
    id,
    slug: id,
    title,
    shortTitle: isMicroprocessor ? 'µP' : title.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase(),
    tagline: `A shared course in ${title.toLowerCase()}`,
    description: isMicroprocessor
      ? 'Master microprocessor architecture, pin functions, memory segmentation, instruction sets, bus timing, interrupts, peripheral interfacing, and microcontroller systems.'
      : `Build a clear foundation in ${title.toLowerCase()} through concise lessons and examples.`,
    icon: 'BookOpen',
    totalChapters: sections.reduce((count, section) => count + section.chapters.length, 0),
    sections,
  }
})

const microprocessorSections: Section[] = MICROPROCESSOR_MODULES.map((module, index) => ({
  id: module.id,
  slug: module.id,
  title: module.title,
  description: module.description,
  order: index + 1,
  chapters: ALL_UP_CHAPTERS.filter((chapter) => chapter.sectionId === module.id)
    .map((chapter, chapterIndex) => mapMicroprocessorChapter(chapter, chapterIndex + 1)),
}))

const microprocessorSubject: Subject = {
  id: 'advanced-microprocessor',
  slug: 'advanced-microprocessor',
  title: 'Advanced Microprocessor',
  shortTitle: 'µP',
  tagline: 'A shared course in microprocessor systems',
  description: 'Master processor architecture, pin functions, memory segmentation, instruction sets, bus timing, interrupts, peripheral interfacing, and microcontroller systems.',
  icon: 'BookOpen',
  totalChapters: microprocessorSections.reduce((count, section) => count + section.chapters.length, 0),
  sections: microprocessorSections,
}

export const mockSubjects: Subject[] = [
  microprocessorSubject,
  ...lessonSubjects.filter((subject) => subject.id !== microprocessorSubject.id),
]

export const mockUser: UserProfile = {
  name: 'Commonroom learner',
  handle: 'learner',
  email: '',
  role: 'Learner',
  avatar: '',
  level: 1,
  completedChapters: [],
  bookmarkedChapters: [],
}

export function getSubjectById(id?: string) {
  return mockSubjects.find((subject) => subject.id === id)
}

export function getSubjectBySlug(slug?: string) {
  return mockSubjects.find((subject) => subject.slug === slug || slugify(subject.title) === slug)
}

export function getChapterBySlug(slug?: string) {
  for (const subject of mockSubjects) {
    for (const section of subject.sections) {
      const chapter = section.chapters.find((item) => item.slug === slug || item.id === slug)
      if (chapter) return { subject, section, chapter }
    }
  }
  return undefined
}

export function getChapterByPath(subjectId?: string, sectionId?: string, chapterId?: string) {
  const subject = getSubjectById(subjectId)
  const section = subject?.sections.find((item) => item.id === sectionId)
  const chapter = section?.chapters.find((item) => item.id === chapterId || item.slug === chapterId)
  return subject && section && chapter ? { subject, section, chapter } : undefined
}

export function getAllChaptersFlattened() {
  return mockSubjects.flatMap((subject) => subject.sections.flatMap((section) =>
    section.chapters.map((chapter) => ({ subject, section, chapter })),
  ))
}
