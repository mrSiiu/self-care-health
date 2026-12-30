import { MEDICINES, PHARMACIES } from "@/mocks";
import type { Medicine } from "@/types";
import { MedicineOrderView, type OrderMedicineModel } from "./medicine-order-view";

export function MedicineDetail({ med }: { med: Medicine }) {
  const shops = PHARMACIES.filter((p) => p.stock.includes(med.slug));
  const related = MEDICINES.filter(
    (m) =>
      m.slug !== med.slug &&
      (m.group === med.group || m.ingredients.some((ing) => med.ingredients.includes(ing))),
  ).slice(0, 6);

  const model: OrderMedicineModel = {
    source: "demo",
    slug: med.slug,
    name: med.name,
    rx: med.rx,
    price: med.price,
    pack: med.pack,
    dosageForm: med.form,
    registrationNumber: med.regNo,
    maker: med.maker,
    group: med.group,
    summary: med.uses,
    ingredients: med.ingredients.map((name) => ({ name })),
    cautions: med.cautions,
    storage: med.storage,
    branches: shops.map((p) => ({
      id: p.id,
      name: p.name,
      address: p.address,
      hours: p.hours,
      phone: p.phone,
      distanceKm: p.distanceKm,
    })),
    related: related.map((r) => ({
      slug: r.slug,
      name: r.name,
      pack: r.pack,
      price: r.price,
      rx: r.rx,
    })),
    demoMedicine: med,
  };

  return <MedicineOrderView item={model} />;
}
