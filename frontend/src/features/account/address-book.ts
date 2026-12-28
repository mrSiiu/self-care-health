import type { AddressEntry, AddressLabel } from "@/types";

export const ADDRESS_LABEL_TEXT: Record<AddressLabel, string> = {
  home: "Nhà riêng",
  office: "Cơ quan",
  other: "Khác",
};

export function formatFullAddress(
  entry: Pick<AddressEntry, "street" | "ward" | "district" | "city">,
): string {
  return [entry.street, entry.ward, entry.district, entry.city]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");
}

function ensureSingleDefault(list: AddressEntry[], preferredId?: string): AddressEntry[] {
  if (!list.length) return [];
  const chosenId =
    preferredId && list.some((item) => item.id === preferredId)
      ? preferredId
      : (list.find((item) => item.isDefault)?.id ?? list[0].id);
  return list.map((item) => ({ ...item, isDefault: item.id === chosenId }));
}

export function upsertAddress(list: AddressEntry[], entry: AddressEntry): AddressEntry[] {
  const exists = list.some((item) => item.id === entry.id);
  const next = exists
    ? list.map((item) => (item.id === entry.id ? entry : item))
    : [...list, entry];

  if (entry.isDefault || list.length === 0) {
    return ensureSingleDefault(next, entry.id);
  }
  return ensureSingleDefault(next);
}

export function setDefaultAddress(list: AddressEntry[], id: string): AddressEntry[] {
  if (!list.some((item) => item.id === id)) return list;
  return ensureSingleDefault(list, id);
}

export function removeAddress(list: AddressEntry[], id: string): AddressEntry[] {
  const next = list.filter((item) => item.id !== id);
  return ensureSingleDefault(next);
}
