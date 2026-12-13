// The public catalog has one entry per installment. A custom shelf record
// can lack editorial copy and a runtime, so it is not a catalog Episode.
type VibeTag =
  | '90s/00s Nostalgia'
  | 'Animated'
  | 'Cozy & Heartfelt'
  | 'Drama'
  | 'Family Friction'
  | 'Kid-Friendly'
  | 'Mystery'
  | 'Offbeat Comedy'
  | 'Sci-Fi'
  | 'Workplace Chaos'

interface Episode {
  id: string
  part: number
  runtime: number
  hook: string
  vibes: VibeTag[]
  tags?: string[]
}

interface SpecialEpisode extends Episode {
  showId: string
  title: string
  year: number
  s: number | null
  e: number | null
  format: string
  displayNote?: string
  plate: string
  prop: string | null
}

type Light = Readonly<Omit<Episode, 'vibes' | 'tags'> & {
  bit: number
  vibes: readonly VibeTag[]
  tags: readonly string[]
}>

interface ShelfRecord {
  id: string
  show: { custom?: boolean }
  parts: readonly object[]
}

interface Window {
  season: {
    lights: readonly Light[]
    additions: readonly Light[]
    vibeTags: readonly VibeTag[]
    decorate(ep: ShelfRecord): ShelfRecord
    encode(bits: Set<number>, count?: number): string
    decode(token: unknown): Set<number> | null
    unpack(token: unknown): { bits: Set<number>, count: number } | null
  }
}
