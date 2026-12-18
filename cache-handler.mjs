/**
 * Next.js cache shared by every worker (WORKERS in .env).
 *
 * Next.js keeps its page and data cache partly in each process's memory, and
 * `revalidateTag("catalog")` only clears the process that received it. With
 * several workers the others would keep showing the old catalog. Here every
 * entry and every tag's "revalidated at" time is a file under
 * .next/cache/shared, so all workers see the same cache and the same
 * invalidations. next.config.mjs turns the in-memory copy off.
 */
import { createHash, randomBytes } from "node:crypto"
import fs from "node:fs/promises"
import path from "node:path"
import v8 from "node:v8"

const ROOT = path.join(process.cwd(), ".next", "cache", "shared")
const ENTRIES = path.join(ROOT, "entries")
const TAGS = path.join(ROOT, "tags")
const DAY = 24 * 60 * 60 * 1000
/** Entries not written for this long are removed (active ones refresh often) */
const KEEP_ENTRIES = 7 * DAY

const hash = (s) => createHash("sha256").update(s).digest("hex")
const entryFile = (key) => path.join(ENTRIES, `${hash(key)}.bin`)
const tagFile = (tag) => path.join(TAGS, hash(tag))

/** Write to a temp file, then rename: a reader never sees half a file */
async function writeAtomic(file, data) {
  await fs.mkdir(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.${randomBytes(4).toString("hex")}.tmp`
  await fs.writeFile(tmp, data)
  await fs.rename(tmp, file)
}

/** Tags an entry belongs to: a page's from its header, a fetch's from ctx */
function tagsOf(value, ctx) {
  const tags = new Set()
  const header = value?.headers?.["x-next-cache-tags"]
  if (typeof header === "string")
    for (const t of header.split(",")) if (t) tags.add(t)
  for (const t of ctx?.tags ?? []) tags.add(t)
  return [...tags]
}

async function revalidatedAt(tag) {
  try {
    return Number(await fs.readFile(tagFile(tag), "utf8")) || 0
  } catch {
    return 0
  }
}

/** Once per process: drop entries nobody has written for a week */
let cleaned = false
async function cleanUp() {
  if (cleaned) return
  cleaned = true
  const now = Date.now()
  for (const [dir, keep] of [
    [ENTRIES, KEEP_ENTRIES],
    [TAGS, KEEP_ENTRIES + DAY],
  ]) {
    let names = []
    try {
      names = await fs.readdir(dir)
    } catch {
      continue
    }
    for (const name of names) {
      const file = path.join(dir, name)
      try {
        const st = await fs.stat(file)
        if (now - st.mtimeMs > keep) await fs.rm(file, { force: true })
      } catch {
        // another worker removed it first
      }
    }
  }
}

export default class SharedFileCache {
  constructor(ctx) {
    this.ctx = ctx
    cleanUp().catch(() => {})
  }

  async get(key, ctx) {
    let entry
    try {
      // v8 keeps Buffer and Map values (page RSC data, segments) intact
      entry = v8.deserialize(await fs.readFile(entryFile(key)))
    } catch {
      return null
    }
    const tags = new Set(entry.tags)
    for (const t of ctx?.tags ?? []) tags.add(t)
    for (const t of ctx?.softTags ?? []) tags.add(t)
    for (const tag of tags) {
      // Invalidated after this entry was made: a miss, so it's rebuilt now
      if ((await revalidatedAt(tag)) >= entry.lastModified) return null
    }
    return { value: entry.value, lastModified: entry.lastModified }
  }

  async set(key, data, ctx) {
    try {
      if (!data) {
        await fs.rm(entryFile(key), { force: true })
        return
      }
      await writeAtomic(
        entryFile(key),
        v8.serialize({
          value: data,
          lastModified: Date.now(),
          tags: tagsOf(data, ctx),
        })
      )
    } catch (err) {
      // A cache that can't be written just means rendering again next time
      console.error("cache set failed:", err?.message ?? err)
    }
  }

  async revalidateTag(tags) {
    const list = [tags ?? []].flat()
    const now = String(Date.now())
    await Promise.all(list.map((tag) => writeAtomic(tagFile(tag), now)))
  }

  resetRequestCache() {}
}
