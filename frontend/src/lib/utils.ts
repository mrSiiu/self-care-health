import { DEMO_TODAY, MEDICINES, getMedicine } from "@/mocks";
import type { CabinetItem, Medicine } from "@/types";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export const money = (n: number) => n.toLocaleString("vi-VN") + " đ";

/** Convert 2026-12-27 to 27/12/2026 */
export const dmy = (iso: string) => iso.split("-").reverse().join("/");

export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / 86_400_000);

export const daysFromToday = (iso: string) => daysBetween(DEMO_TODAY, iso);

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

export const searchMedicines = (q: string, list: Medicine[] = MEDICINES) => {
  const k = plain(q);
  return k
    ? list.filter((m) => plain([m.name, m.group, m.regNo, ...m.ingredients].join(" ")).includes(k))
    : list;
};

/** Active ingredients appearing in two or more in-use medicines */
export function duplicateIngredients(items: Pick<CabinetItem, "slug" | "status">[]) {
  const map = new Map<string, string[]>();
  for (const it of items) {
    if (it.status !== "in_use") continue;
    const med = getMedicine(it.slug);
    // Sodium chloride appears in both oral rehydration salts and nasal saline; skip as duplicate
    med?.ingredients
      .filter((g) => g !== "Natri clorid")
      .forEach((g) => {
        const names = map.get(g) ?? [];
        if (!names.includes(med.name)) map.set(g, [...names, med.name]);
      });
  }
  return [...map]
    .filter(([, names]) => names.length > 1)
    .map(([ingredient, names]) => ({ ingredient, names }));
}

/**
 * Allergenic ingredients present in a medicine. Optionally pass the raw written name
 * to still catch off-catalog items such as "Amoxicillin 250 mg".
 */
export const allergyHits = (slug: string | undefined, allergies: string[], name = "") => {
  const ingredients = getMedicine(slug)?.ingredients ?? [];
  const written = plain(name);
  return allergies.filter((a) => ingredients.includes(a) || written.includes(plain(a)));
};

const compact = (s: string) => plain(s).replace(/\s+/g, "").replace(/\./g, ",");

/**
 * Matches a prescription line against the catalog. Both name and strength must match strictly
 * so "50 mg" never matches "500 mg"; missing strength is left for the pharmacist to review.
 */
export function matchMedicine(name: string, strength: string) {
  const written = compact(name);
  const dose = compact(strength);
  if (!written) return undefined;
  return MEDICINES.find((m) => {
    const label = m.name.replace(/\(.*?\)/g, "");
    const medDose = label.match(/\d[\d.,]*\s*(?:mg|mcg|g|ml|%)\s*$/i)?.[0] ?? "";
    const base = compact(label.slice(0, label.length - medDose.length));
    const names = m.ingredients.length === 1 ? [base, compact(m.ingredients[0])] : [base];
    const full = compact(medDose);
    return names.some(
      (n) => (written === n && dose === full) || (written === n + full && (!dose || dose === full)),
    );
  });
}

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
