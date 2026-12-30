import { images } from "@/assets/images";
import { SafeImage } from "@/components/media/safe-image";
import { cx } from "@/lib/utils";
import { container } from "./container";

const STEPS = [
  {
    img: images.step_upload,
    alt: "Đơn thuốc đặt ngay ngắn trên bàn, sẵn sàng để chụp",
    title: "Chụp đơn thuốc",
    text: "Đặt đơn trên mặt phẳng, đủ sáng. Máy đọc từng dòng, bạn so lại với ảnh gốc rồi xác nhận.",
  },
  {
    img: images.step_pharmacist,
    alt: "Dược sĩ kiểm tra đơn thuốc tại quầy",
    title: "Dược sĩ kiểm tra",
    text: "Dược sĩ đối chiếu đơn, dị ứng và thuốc bạn đang dùng. Thiếu gì họ nhắn bạn bổ sung.",
  },
  {
    img: images.step_pickup,
    alt: "Túi thuốc đóng gói gọn gàng, sẵn sàng giao",
    title: "Nhận thuốc",
    text: "Thuốc kê đơn được giữ tại nhà thuốc gần bạn. Thuốc không kê đơn đã duyệt có thể giao tận phòng.",
  },
  {
    img: images.step_reminder,
    alt: "Điện thoại hiện nhắc giờ uống thuốc bên cốc nước buổi sáng",
    title: "Uống đúng giờ",
    text: "Lịch nhắc lấy từ đơn đã duyệt. Bạn bấm đã uống, người thân được chia sẻ sẽ thấy.",
  },
];

export function HowItWorks() {
  return (
    <section className="bg-gradient-to-b from-transparent via-white/65 to-transparent py-14 sm:py-20">
      <div className={container}>
        <h2 className="max-w-2xl text-2xl leading-tight font-bold text-pe-ink sm:text-4xl">
          Từ tờ đơn trên bàn đến viên thuốc đúng giờ
        </h2>
        <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className={cx("rounded-card border border-pe-border bg-white p-4 shadow-card")}
            >
              <SafeImage
                src={s.img}
                alt={s.alt}
                className="aspect-[4/3] rounded-field"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              />
              <div className="mt-4 flex gap-3">
                <span
                  aria-hidden
                  className="grid size-8 shrink-0 place-items-center rounded-field bg-pe-teal-soft text-base font-bold text-pe-teal tabular-nums"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-pe-ink">{s.title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-pe-muted">{s.text}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
