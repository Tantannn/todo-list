import { describe, expect, it } from 'vitest'
import { applyFormat } from '../notesFormat'

describe('applyFormat', () => {
  it('wraps the selection in bold and keeps it selected', () => {
    expect(applyFormat({ value: 'a word b', start: 2, end: 6 }, 'bold')).toEqual({ value: 'a **word** b', start: 4, end: 8 })
  })

  it('unwraps an already bold selection', () => {
    expect(applyFormat({ value: 'a **word** b', start: 4, end: 8 }, 'bold')).toEqual({ value: 'a word b', start: 2, end: 6 })
  })

  it('puts the caret between the marks when nothing is selected', () => {
    expect(applyFormat({ value: '', start: 0, end: 0 }, 'italic')).toEqual({ value: '__', start: 1, end: 1 })
  })

  it('prefixes every selected line, then toggles off', () => {
    const on = applyFormat({ value: 'one\ntwo\nthree', start: 1, end: 6 }, 'checklist')
    expect(on.value).toBe('- [ ] one\n- [ ] two\nthree')
    expect(applyFormat(on, 'checklist').value).toBe('one\ntwo\nthree')
  })

  it('only touches the caret line', () => {
    expect(applyFormat({ value: 'one\ntwo', start: 5, end: 5 }, 'heading').value).toBe('one\n## two')
  })
})
