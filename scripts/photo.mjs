// Takes out of a jpg everything that isn't the picture: where it was taken, when, with which phone, and any other tag. The picture itself isn't touched.
// node scripts/photo.mjs content/travel public/share   cleans every jpg in those folders where it stands
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

/** photo.jpg has its phone size in photo-small.jpg */
export const smaller = (path) => path.replace(/(\.\w+)$/, '-small$1')
/** and a stamp for the map and the lists in photo-tiny.jpg */
export const tiniest = (path) => path.replace(/(\.\w+)$/, '-tiny$1')

/** The parts before the picture data: [marker, start, end] */
function parts(b) {
  if (b.length < 4 || b.readUInt16BE(0) !== 0xffd8) return undefined
  const out = []
  let i = 2
  while (i < b.length - 4 && b[i] === 0xff) {
    const marker = b[i + 1]
    if (marker === 0xff) { i++; continue }
    if (marker === 0xda) return { out, picture: i }
    const end = i + 2 + b.readUInt16BE(i + 2)
    out.push([marker, i, end]); i = end
  }
  return undefined
}
/* the basics, the color profile and the color mode have to stay, or the colors change */
const needed = (b, [marker, start]) => marker < 0xe0 || (marker > 0xef && marker !== 0xfe) || marker === 0xe0 || marker === 0xee || (marker === 0xe2 && b.toString('latin1', start + 4, start + 15) === 'ICC_PROFILE')
const isExif = (b, [marker, start]) => marker === 0xe1 && b.toString('latin1', start + 4, start + 8) === 'Exif'

/** The same picture with nothing about where, when or how it was taken. */
export function cleanJpeg(b) {
  const found = parts(b)
  if (!found) return undefined
  /* the picture ends at its last end mark: phones put a second picture or a video after it */
  let end = found.picture + 2 + b.readUInt16BE(found.picture + 2)
  for (; end < b.length - 1; end++) if (b[end] === 0xff && b[end + 1] !== 0 && !(b[end + 1] >= 0xd0 && b[end + 1] <= 0xd7) && b[end + 1] !== 0xff) {
    if (b[end + 1] === 0xd9) { end += 2; break }
    end += 1 + b.readUInt16BE(end + 2) /* a further scan or table of the same picture */
  }
  return Buffer.concat([b.subarray(0, 2), ...found.out.filter((part) => needed(b, part)).map(([, start, stop]) => b.subarray(start, stop)), b.subarray(found.picture, end)])
}
/** Does it still say anything about the phone or the place? */
export const phoneData = (b) => !!parts(b)?.out.some(([marker]) => marker === 0xe1 || marker === 0xed)
/** 1 is upright. Anything else has to be turned before its tags go. */
export function turned(b) {
  const exif = parts(b)?.out.find((part) => isExif(b, part))
  if (!exif) return 1
  const at = exif[1] + 10, little = b.toString('latin1', at, at + 2) === 'II', u16 = (i) => (little ? b.readUInt16LE(i) : b.readUInt16BE(i)), u32 = (i) => (little ? b.readUInt32LE(i) : b.readUInt32BE(i))
  const first = at + u32(at + 4)
  for (let i = 0; i < u16(first); i++) if (u16(first + 2 + i * 12) === 0x112) return u16(first + 2 + i * 12 + 8)
  return 1
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  let n = 0
  const walk = (path) => {
    if (statSync(path).isDirectory()) { for (const name of readdirSync(path)) walk(join(path, name)); return }
    if (!/^\.jpe?g$/i.test(extname(path))) return
    const was = readFileSync(path), now = cleanJpeg(was)
    if (now && !now.equals(was)) { writeFileSync(path, now); n++ }
  }
  process.argv.slice(2).forEach(walk)
  console.log(`${n} photos cleaned`)
}
