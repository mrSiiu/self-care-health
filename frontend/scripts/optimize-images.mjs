/**
 * Nén ảnh gốc (JPG, PNG, WebP, AVIF) thành WebP và ghi vào src/assets/images.
 *
 *   npm run images -- <thư mục ảnh gốc>
 *
 * Ảnh gốc để ngoài repo. Tên file được giữ nguyên, chỉ đổi đuôi thành .webp.
 */
import { mkdir, readdir, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const SOURCE = process.argv[2];
const OUTPUT = path.resolve(import.meta.dirname, "../src/assets/images");
const QUALITY = 82;
/** Cạnh dài tối đa. Ảnh nền tràn màn hình cần lớn hơn ảnh trong thẻ. */
const MAX_WIDTH = {
  hero_room: 2000,
  bg_night_city: 2000,
  landing_mega_festival: 2400,
  landing_mega_delivery: 2400,
  landing_mega_rx: 2400,
  landing_flashsale_header: 2000,
  pharmacist_avatar: 640,
  doctor_avatar: 640,
};
const DEFAULT_WIDTH = 1400;

if (!SOURCE) {
  console.error("Thiếu thư mục ảnh gốc. Ví dụ: npm run images -- ../anh-goc");
  process.exit(1);
}

await mkdir(OUTPUT, { recursive: true });
const files = (await readdir(SOURCE)).filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f));
if (!files.length) {
  console.error(`Không có ảnh nào trong ${SOURCE}`);
  process.exit(1);
}

const kb = (bytes) => `${Math.round(bytes / 1024)} KB`;
let before = 0;
let after = 0;

for (const file of files) {
  const name = path.parse(file).name;
  const input = path.join(SOURCE, file);
  // rotate() áp hướng xoay EXIF. sharp không chép metadata, nên vị trí GPS trong ảnh chụp cũng bị bỏ.
  const { size } = await sharp(input)
    .rotate()
    .resize({ width: MAX_WIDTH[name] ?? DEFAULT_WIDTH, withoutEnlargement: true })
    .webp({ quality: QUALITY, effort: 6, smartSubsample: true })
    .toFile(path.join(OUTPUT, `${name}.webp`));
  const original = (await stat(input)).size;
  before += original;
  after += size;
  console.log(`${name.padEnd(22)} ${kb(original).padStart(8)} -> ${kb(size)}`);
}
console.log(`\n${files.length} ảnh, ${kb(before)} -> ${kb(after)}`);
