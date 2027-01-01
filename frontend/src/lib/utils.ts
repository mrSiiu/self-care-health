export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export const money = (n: number | null) => n === null ? "Chưa có giá" : n.toLocaleString("vi-VN") + " đ";

export function comparePrices(left: number | null, right: number | null, descending: boolean) {
  if (left === null) return right === null ? 0 : 1;
  if (right === null) return -1;
  return descending ? right - left : left - right;
}

/** Convert 2026-12-27 to 27/12/2026 */
export const dmy = (iso: string) => iso.split("-").reverse().join("/");

export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / 86_400_000);

export const addDays = (iso: string, n: number) =>
  new Date(Date.parse(iso + "T00:00:00Z") + n * 86_400_000).toISOString().slice(0, 10);

/** Strip Vietnamese diacritics so accentless searches still match */
export const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();

function offsetMinutes(tz: string, at: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
    })
      .formatToParts(at)
      .map((x) => [x.type, Number(x.value)]),
  );
  return Math.round(
    (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(at.getTime() / 60000) * 60000) /
      60000,
  );
}

/** Convert "HH:mm" from timezone `from` to `to`, including day shift */
export function convertTime(hhmm: string, from: string, to: string, at: Date) {
  const [h, m] = hhmm.split(":").map(Number);
  const total = h * 60 + m + offsetMinutes(to, at) - offsetMinutes(from, at);
  const mod = ((total % 1440) + 1440) % 1440;
  const pad = (n: number) => String(n).padStart(2, "0");
  return { time: `${pad(Math.floor(mod / 60))}:${pad(mod % 60)}`, dayShift: Math.floor(total / 1440) };
}

export const dayShiftLabel = (n: number) =>
  n === 0 ? "cùng ngày" : n > 0 ? "ngày hôm sau" : "ngày hôm trước";
