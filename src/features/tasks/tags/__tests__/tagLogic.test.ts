import { describe, expect, it } from 'vitest'
import { parseTags, tagCounts } from '../tagLogic'
import type { Task } from '../../types'

describe('parseTags', () => {
  it('extracts and strips #tags, lowercased and deduped', () => {
    expect(parseTags('Buy milk #home #Errands #home')).toEqual({ title: 'Buy milk', tags: ['home', 'errands'] })
    expect(parseTags('#work call Bob')).toEqual({ title: 'call Bob', tags: ['work'] })
  })

  it('ignores # inside words and supports unicode', () => {
    expect(parseTags('issue a#1 #việc')).toEqual({ title: 'issue a#1', tags: ['việc'] })
    expect(parseTags('no tags')).toEqual({ title: 'no tags', tags: [] })
  })
})

describe('tagCounts', () => {
  it('counts open tasks per tag, most used first', () => {
    const t = (tags: string[], done = false) => ({ tags, status: done ? 'completed' : 'open', deletedAt: null }) as Task
    expect(tagCounts([t(['b', 'a']), t(['b']), t(['a'], true)])).toEqual([
      { tag: 'b', count: 2 },
      { tag: 'a', count: 1 },
    ])
  })
})
