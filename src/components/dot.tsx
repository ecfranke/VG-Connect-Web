import clsx from "clsx"

/** Carrier identity dot. Always shown next to the carrier's name, never alone. */
export function Dot({ color, className }: { color: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={clsx("inline-block size-2 shrink-0 rounded-full ring-1 ring-black/10 dark:ring-white/20", className)}
      style={{ backgroundColor: color }}
    />
  )
}
