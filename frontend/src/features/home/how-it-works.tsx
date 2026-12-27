import { images } from "@/assets/images";
import { CurvedDivider } from "@/components/media/curved-divider";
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
    <section className="relative bg-white pt-16 pb-28 sm:pt-20 sm:pb-40">
      <div className={container}>
        <h2 className="max-w-2xl text-3xl leading-tight font-bold sm:text-[2.5rem]">
          Từ tờ đơn trên bàn đến viên thuốc đúng giờ
        </h2>
        <ol className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className={cx(i % 2 === 1 && "lg:mt-12")}>
              <SafeImage
                src={s.img}
                alt={s.alt}
                className="aspect-[4/3] shadow-soft lg:aspect-[4/5]"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              />
              <div className="mt-5 flex gap-4">
                <span
                  aria-hidden
                  className="text-4xl leading-none font-bold text-brand-coral-dark tabular-nums"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-xl font-semibold">{s.title}</h3>
                  <p className="mt-2 text-brand-muted">{s.text}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <CurvedDivider flip className="text-brand-peach" />
    </section>
  );
}
