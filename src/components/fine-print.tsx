/** Numbered fine print in Apple's 12px footnote style. */
export function FinePrint({ items }: { items: string[] }) {
  if (!items.length) return null
  return (
    <ol className="mt-12 grid list-decimal gap-1.5 ps-4 text-[12px] leading-[1.34] text-[var(--text-2)]">
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ol>
  )
}
