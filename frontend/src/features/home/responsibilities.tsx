import { ScanLine } from "@/components/ui/icons";
import Link from "next/link";
import { container } from "./container";

const DUTIES = [
  ["Đọc chữ trên ảnh đơn", "Phần mềm", "Bạn xác nhận từng dòng"],
  ["Duyệt đơn và bán thuốc", "Dược sĩ", "Không có đơn hợp lệ thì không bán thuốc kê đơn"],
  ["Đổi thuốc, đổi liều", "Bác sĩ", "Phần mềm không gợi ý thuốc và không sửa liều"],
  ["Nhắc giờ, đếm số viên còn lại", "Phần mềm", "Theo đúng cách dùng ghi trong đơn"],
];

export function Responsibilities() {
  return (
    <section className="bg-white py-14 sm:py-20">
      <div className={container}>
        <h2 className="max-w-2xl text-2xl leading-tight font-bold text-pe-ink sm:text-4xl">
          Phần mềm đọc chữ, người có chuyên môn quyết định
        </h2>
        <div className="mt-8 overflow-x-auto rounded-card border border-pe-border bg-white shadow-card">
          <table className="w-full min-w-[640px] text-left">
            <thead>
              <tr className="border-b border-pe-border bg-pe-surface">
                <th scope="col" className="px-5 py-3.5 font-semibold text-pe-ink">
                  Việc
                </th>
                <th scope="col" className="px-5 py-3.5 font-semibold text-pe-ink">
                  Ai làm
                </th>
                <th scope="col" className="px-5 py-3.5 font-semibold text-pe-ink">
                  Giới hạn
                </th>
              </tr>
            </thead>
            <tbody>
              {DUTIES.map(([a, b, c]) => (
                <tr key={a} className="border-b border-pe-border last:border-b-0 align-top">
                  <th scope="row" className="px-5 py-4 font-medium text-pe-ink">
                    {a}
                  </th>
                  <td className="px-5 py-4 font-bold text-pe-teal">{b}</td>
                  <td className="px-5 py-4 text-pe-muted">{c}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Link href="/submit-prescription" className="btn btn-primary mt-8">
          <ScanLine aria-hidden className="size-5" /> Gửi đơn thuốc
        </Link>
      </div>
    </section>
  );
}
