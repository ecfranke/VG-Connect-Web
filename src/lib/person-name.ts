const CJK = /[\u3400-\u9fff\uf900-\ufaff]/

/**
 * One display name from first + last: Chinese names surname first with no
 * space (李明), others "First Last". Same rule as the admin.
 */
export function fullName(first: string, last: string) {
  const f = first.trim()
  const l = last.trim()
  if (CJK.test(f) || CJK.test(l)) return `${l}${f}`
  return [f, l].filter(Boolean).join(" ")
}
