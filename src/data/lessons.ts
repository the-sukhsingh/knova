export type Lesson = {
  revisionId: string
  slug: string
  title: string
  subject: string
  level: string
  readMinutes: number
  summary: string
  helpfulPercent: number
  revisionCount: number
  contributor: string
  accent: 'citrus' | 'sky' | 'lilac'
  experiment?: string
  sections: Array<
    | { kind: 'paragraph'; text: string }
    | { kind: 'heading'; text: string }
    | { kind: 'callout'; text: string }
    | { kind: 'quiz'; prompt: string; answer: string }
  >
  sources: Array<{ label: string; href: string; type: string }>
}

export const lessons: Lesson[] = [
  {
    revisionId: '10000000-0000-4000-8000-000000000014',
    slug: 'cache-invalidation',
    title: 'Cache invalidation, without the folklore',
    subject: 'Web systems',
    level: 'Core concept',
    readMinutes: 8,
    summary: 'A cache is a copy with an expiry story. Here is how to choose one that fits the data.',
    helpfulPercent: 94,
    revisionCount: 12,
    contributor: 'Aarav Mehta',
    accent: 'citrus',
    experiment: 'Two explanations are being compared',
    sections: [
      { kind: 'paragraph', text: 'A cache stores a result somewhere cheaper to reach than its original source. It can be a browser, a CDN, an application process, or a database page cache. The speed comes from reusing a previous answer.' },
      { kind: 'heading', text: 'The hard part is knowing when the answer is stale' },
      { kind: 'paragraph', text: 'Imagine a campus map cached on your phone. If a lecture room changes, the map is useful only if it has a way to learn about the change. Every cache needs a freshness rule: a time limit, an explicit invalidation message, a version check, or a decision to tolerate stale data.' },
      { kind: 'callout', text: 'A cache does not remove work. It moves work to reads, writes, or invalidation. Pick where the complexity belongs.' },
      { kind: 'heading', text: 'Three common strategies' },
      { kind: 'paragraph', text: 'Time to live (TTL) is simple: keep the copy for a fixed window. Write-through updates the cache when the source changes. Versioned keys make old copies unreachable by including the source version in the cache key. Each strategy trades freshness, latency, and coordination differently.' },
      { kind: 'quiz', prompt: 'A timetable changes once a semester, and a few minutes of staleness is acceptable. Which strategy is a good starting point?', answer: 'A short TTL is a practical starting point: it keeps the rule simple while bounding how long an old timetable can remain visible.' },
    ],
    sources: [
      { label: 'Caching', href: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching', type: 'MDN · reference' },
      { label: 'HTTP caching', href: 'https://web.dev/articles/http-cache', type: 'web.dev · guide' },
    ],
  },
  {
    revisionId: '10000000-0000-4000-8000-000000000015',
    slug: 'database-indexes',
    title: 'Indexes: a shortcut with a maintenance cost',
    subject: 'Databases',
    level: 'Core concept',
    readMinutes: 10,
    summary: 'Why a lookup gets faster, why writes get a little slower, and how to read the trade-off.',
    helpfulPercent: 91,
    revisionCount: 8,
    contributor: 'Mira Shah',
    accent: 'sky',
    sections: [
      { kind: 'paragraph', text: 'A database index is an additional structure that helps the engine find rows without scanning every row in a table. Like the index at the back of a textbook, it maps a value to where the useful material lives.' },
      { kind: 'heading', text: 'Faster reads are not free' },
      { kind: 'paragraph', text: 'The database must update each relevant index when rows change. Indexes also use storage and can change which query plan the engine chooses. The right index follows a real query pattern; adding one to every column usually adds cost without a matching benefit.' },
      { kind: 'callout', text: 'Start from the slow query and its filter, join, and sort pattern. Then measure the plan before and after.' },
      { kind: 'quiz', prompt: 'Why can adding many indexes slow down writes?', answer: 'Each insert, update, or delete may need to maintain several index structures as well as the table row.' },
    ],
    sources: [
      { label: 'PostgreSQL indexes', href: 'https://www.postgresql.org/docs/current/indexes.html', type: 'PostgreSQL · docs' },
      { label: 'Use The Index, Luke', href: 'https://use-the-index-luke.com/', type: 'book · guide' },
    ],
  },
  {
    revisionId: '10000000-0000-4000-8000-000000000016',
    slug: 'distributed-consistency',
    title: 'Consistency: what does “up to date” mean?',
    subject: 'Distributed systems',
    level: 'Core concept',
    readMinutes: 12,
    summary: 'A clear path through replicas, delay, and the promises an application can make.',
    helpfulPercent: 88,
    revisionCount: 6,
    contributor: 'Kabir Rao',
    accent: 'lilac',
    sections: [
      { kind: 'paragraph', text: 'When data is copied across machines, updates take time to travel. During that interval, two readers can see different values even though both are talking to healthy systems.' },
      { kind: 'heading', text: 'Consistency is a promise about observations' },
      { kind: 'paragraph', text: 'Strong consistency can make a read behave as if it happened after the latest completed write. Eventual consistency allows a delay but promises that replicas converge if updates stop. Neither phrase says whether the product feels correct; that depends on what a user needs to see.' },
      { kind: 'callout', text: 'Ask: after this action, which screen must reflect the change immediately, and which can catch up later?' },
      { kind: 'quiz', prompt: 'A profile photo can take a few seconds to appear on every device. Which consistency model may be acceptable?', answer: 'Eventual consistency may be acceptable if the system converges quickly and the user can still see their own upload on the device they used.' },
    ],
    sources: [
      { label: 'Designing Data-Intensive Applications', href: 'https://dataintensive.net/', type: 'book · Kleppmann' },
      { label: 'Replication', href: 'https://www.postgresql.org/docs/current/high-availability.html', type: 'PostgreSQL · docs' },
    ],
  },
]

export function getLesson(slug: string) {
  return lessons.find((lesson) => lesson.slug === slug)
}
