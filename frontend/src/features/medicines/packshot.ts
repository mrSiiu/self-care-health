import { images } from "@/assets/images";

/**
 * Ánh xạ tên thuốc/hoạt chất, nhóm thuốc và cờ kê đơn sang ảnh chụp thật (WebP)
 * từ Wikimedia Commons (CC BY-SA / CC0 / Public domain).
 */
export function packshotForMedicine(
  group: string | null | undefined,
  rx: boolean,
  name?: string | null,
) {
  const haystack = `${name ?? ""} ${group ?? ""}`.toLowerCase();

  if (
    /paracetamol|acetaminophen|hapacol|panadol|efferalgan|hạ sốt|giảm đau|\bđau\b/.test(
      haystack,
    )
  ) {
    return images.cat_pain_fever;
  }

  if (/ibuprofen|meloxicam|celecoxib|diclofenac|naproxen|kháng viêm/.test(haystack)) {
    return images.cat_otc;
  }

  if (
    /amoxicillin|amoxicilin|cefuroxim|cefixim|azithromycin|ciprofloxacin|augmentin|clarithromycin|doxycyclin|kháng sinh/.test(
      haystack,
    )
  ) {
    return images.cat_antibiotic;
  }

  if (
    /omeprazole|omeprazol|esomeprazole|esomeprazol|pantoprazole|pantoprazol|lansoprazole|domperidon|oresol|berberin|smecta|tiêu hóa|dạ dày|\bbụng\b/.test(
      haystack,
    )
  ) {
    return images.cat_digestive;
  }

  if (
    /cetirizine|cetirizin|fexofenadine|fexofenadin|desloratadine|chlorpheniramin|dị ứng/.test(
      haystack,
    )
  ) {
    return images.cat_allergy;
  }

  if (/loratadine|loratadin|tiffy|decolgen|cảm cúm|\bcảm\b|\bcúm\b|sổ mũi/.test(haystack)) {
    return images.cat_cold_flu;
  }

  if (
    /natri clorid|otrivin|nước muối|nhỏ mắt|xịt mũi|tobramycin|mắt|mũi|họng/.test(haystack)
  ) {
    return images.cat_eye_nose;
  }

  if (
    /salbutamol|budesonide|bromhexin|acetylcystein|montelukast|ambroxol|hô hấp|\bho\b/.test(
      haystack,
    )
  ) {
    return images.cat_respiratory;
  }

  if (/vitamin|canxi|calcium|\bsắt\b|iron|kẽm|zinc|acid folic|khoáng|\bbổ\b/.test(haystack)) {
    return images.cat_vitamin;
  }

  return rx ? images.cat_rx : images.product_placeholder;
}
