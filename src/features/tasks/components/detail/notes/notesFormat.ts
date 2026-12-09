export const FORMATS = ['heading', 'bold', 'italic', 'bullet', 'checklist'] as const
export type Format = (typeof FORMATS)[number]

export type Edit = { readonly value: string; readonly start: number; readonly end: number }

const WRAP = { bold: '**', italic: '_' } as const
const PREFIX = { heading: '## ', bullet: '- ', checklist: '- [ ] ' } as const

const wrap = ({ value, start, end }: Edit, mark: string): Edit => {
  const before = value.slice(0, start)
  const after = value.slice(end)
  // Already wrapped: unwrap.
  if (before.endsWith(mark) && after.startsWith(mark)) {
    return {
      value: before.slice(0, -mark.length) + value.slice(start, end) + after.slice(mark.length),
      start: start - mark.length,
      end: end - mark.length,
    }
  }
  return { value: before + mark + value.slice(start, end) + mark + after, start: start + mark.length, end: end + mark.length }
}

/** Toggles `prefix` on every line touched by the selection (off only if all lines have it). */
const prefixLines = ({ value, start, end }: Edit, prefix: string): Edit => {
  const lineStart = value.lastIndexOf('\n', start - 1) + 1
  const nl = value.indexOf('\n', end)
  const lineEnd = nl === -1 ? value.length : nl
  const lines = value.slice(lineStart, lineEnd).split('\n')
  const remove = lines.every((l) => l.startsWith(prefix))
  const next = lines.map((l) => (remove ? l.slice(prefix.length) : prefix + l))
  const delta = remove ? -prefix.length : prefix.length
  return {
    value: value.slice(0, lineStart) + next.join('\n') + value.slice(lineEnd),
    start: Math.max(lineStart, start + delta),
    end: end + delta * lines.length,
  }
}

/** Markdown toolbar action on a textarea's value + selection. */
export const applyFormat = (edit: Edit, format: Format): Edit => {
  switch (format) {
    case 'bold':
    case 'italic':
      return wrap(edit, WRAP[format])
    case 'heading':
    case 'bullet':
    case 'checklist':
      return prefixLines(edit, PREFIX[format])
  }
}
