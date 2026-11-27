export type DifficultyLevel = 'Foundational' | 'Intermediate' | 'Advanced' | 'Expert'

export interface CodeSnippet {
  language: string
  filename?: string
  code: string
}

export interface Callout {
  type: 'note' | 'tip' | 'warning' | 'key'
  title: string
  text: string
}

export interface DocumentSection {
  id: string
  heading: string
  body: string
  mathFormula?: string
  codeSnippet?: CodeSnippet
  callout?: Callout
}

export interface Chapter {
  id: string
  slug: string
  title: string
  summary: string
  readTime: string
  order: number
  level: DifficultyLevel
  content: {
    lead: string
    sections: DocumentSection[]
    keyTakeaways: string[]
  }
}

export interface Section {
  id: string
  slug: string
  title: string
  description: string
  order: number
  chapters: Chapter[]
}

export interface Subject {
  id: string
  slug: string
  title: string
  shortTitle: string
  tagline: string
  description: string
  icon: string
  totalChapters: number
  sections: Section[]
}

export interface UserProfile {
  name: string
  handle: string
  email: string
  role: string
  avatar: string
  level: number
  completedChapters: string[]
  bookmarkedChapters: string[]
}
