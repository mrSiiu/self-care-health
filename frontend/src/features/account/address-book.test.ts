import { describe, expect, it } from "vitest";
import type { AddressEntry } from "@/types";
import { formatFullAddress, removeAddress, setDefaultAddress, upsertAddress } from "./address-book";

const make = (id: string, overrides: Partial<AddressEntry> = {}): AddressEntry => ({
  id,
  recipient: "Nguyễn Minh An",
  phone: "0900 000 000",
  city: "Hà Nội",
  district: "Hai Bà Trưng",
  ward: "Bách Khoa",
  street: `Số ${id}`,
  label: "home",
  isDefault: false,
  ...overrides,
});

describe("address-book helpers", () => {
  it("automatically sets the first address as default", () => {
    const result = upsertAddress([], make("1", { isDefault: false }));
    expect(result).toHaveLength(1);
    expect(result[0].isDefault).toBe(true);
  });

  it("clears previous default when adding a new default address", () => {
    const start = [make("1", { isDefault: true }), make("2", { isDefault: false })];
    const result = upsertAddress(start, make("3", { isDefault: true }));
    expect(result.map((x) => [x.id, x.isDefault])).toEqual([
      ["1", false],
      ["2", false],
      ["3", true],
    ]);
  });

  it("updates an existing address and keeps at least one default", () => {
    const start = [make("1", { isDefault: true }), make("2", { isDefault: false })];
    const edited = upsertAddress(start, make("1", { street: "Số mới", isDefault: false }));
    expect(edited[0].street).toBe("Số mới");
    expect(edited.filter((x) => x.isDefault)).toHaveLength(1);
    expect(edited[0].isDefault).toBe(true);
  });

  it("switches default via setDefaultAddress and ignores unknown ids", () => {
    const start = [make("1", { isDefault: true }), make("2", { isDefault: false })];
    const next = setDefaultAddress(start, "2");
    expect(next.map((x) => [x.id, x.isDefault])).toEqual([
      ["1", false],
      ["2", true],
    ]);
    expect(setDefaultAddress(start, "does-not-exist")).toEqual(start);
  });

  it("promotes the next remaining address when deleting the default", () => {
    const start = [make("1", { isDefault: true }), make("2", { isDefault: false })];
    const next = removeAddress(start, "1");
    expect(next).toHaveLength(1);
    expect(next[0].id).toBe("2");
    expect(next[0].isDefault).toBe(true);
    expect(removeAddress(next, "2")).toEqual([]);
  });

  it("formats full address while skipping empty parts", () => {
    expect(
      formatFullAddress({ street: "Phòng 302", ward: " ", district: "Hai Bà Trưng", city: "Hà Nội" }),
    ).toBe("Phòng 302, Hai Bà Trưng, Hà Nội");
  });
});
