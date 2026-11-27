import type { MathTerm } from '../components/interactive/math-decoder'
import {
  UP_SECTION_01_CHAPTERS,
  UP_SECTION_02_CHAPTERS,
  UP_SECTION_03_CHAPTERS,
  UP_SECTION_04_CHAPTERS,
} from './microprocessor-content'

export interface ChapterDocumentData {
  id: string
  subjectId: string
  sectionId: string
  slug: string
  title: string
  summary: string
  readTime: string
  order: number
  level: 'Foundational' | 'Intermediate' | 'Advanced'
  source: string
  decoders: {
    [key: string]: {
      formula: string
      title?: string
      plainEnglish?: string
      terms: MathTerm[]
    }
  }
}

export const ALL_UP_CHAPTERS: ChapterDocumentData[] = [
  ...UP_SECTION_01_CHAPTERS,
  ...UP_SECTION_02_CHAPTERS,
  ...UP_SECTION_03_CHAPTERS,
  ...UP_SECTION_04_CHAPTERS,
]

export const ALL_CHAPTERS = ALL_UP_CHAPTERS

export async function fetchChapterFromDatabaseOrAPI(
  _subjectId: string,
  _sectionId: string,
  chapterId: string,
): Promise<ChapterDocumentData | null> {
  return ALL_UP_CHAPTERS.find((chapter) => chapter.id === chapterId || chapter.slug === chapterId) ?? null
}

export function getChapterDocument(chapterId: string): ChapterDocumentData {
  return ALL_UP_CHAPTERS.find((chapter) => chapter.id === chapterId || chapter.slug === chapterId)
    ?? ALL_UP_CHAPTERS[0]!
}
