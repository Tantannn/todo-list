export const TagChips = ({ tags }: { readonly tags: readonly string[] }) =>
  tags.length === 0 ? null : (
    <span className="flex shrink-0 gap-1">
      {tags.map((tag) => (
        <span key={tag} className="rounded-full bg-surface-2 px-1.5 text-xs text-muted">
          #{tag}
        </span>
      ))}
    </span>
  )
