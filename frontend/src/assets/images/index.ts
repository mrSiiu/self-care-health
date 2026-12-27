/**
 * Danh mục ảnh của giao diện. Import tĩnh để:
 * - tên file có mã băm theo nội dung, trình duyệt lưu đệm lâu dài mà vẫn nhận ảnh mới;
 * - Next.js biết sẵn kích thước và tạo ảnh mờ chờ tải;
 * - thiếu file thì build báo lỗi ngay.
 */
import bg_night_city from "./bg_night_city.webp";
import cabinet_organizer from "./cabinet_organizer.webp";
import doctor_avatar from "./doctor_avatar.webp";
import hero_room from "./hero_room.webp";
import pharmacist_avatar from "./pharmacist_avatar.webp";
import pharmacy_storefront from "./pharmacy_storefront.webp";
import product_placeholder from "./product_placeholder.webp";
import step_pharmacist from "./step_pharmacist.webp";
import step_pickup from "./step_pickup.webp";
import step_reminder from "./step_reminder.webp";
import step_upload from "./step_upload.webp";
import travel_meds_pack from "./travel_meds_pack.webp";

export const images = {
  bg_night_city,
  cabinet_organizer,
  doctor_avatar,
  hero_room,
  pharmacist_avatar,
  pharmacy_storefront,
  product_placeholder,
  step_pharmacist,
  step_pickup,
  step_reminder,
  step_upload,
  travel_meds_pack,
};
