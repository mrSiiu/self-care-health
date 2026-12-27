import { ScanLine } from "lucide-react";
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
    <section className="bg-white pt-14 pb-20 sm:pt-20 sm:pb-28">
      <div className={container}>
        <h2 className="max-w-2xl text-3xl leading-tight font-bold sm:text-[2.5rem]">
          Phần mềm đọc chữ, người có chuyên môn quyết định
        </h2>
        <div className="mt-10 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-lg">
            <thead>
              <tr className="border-b-2 border-brand-teal">
                <th scope="col" className="py-3 pr-4 font-semibold">
                  Việc
                </th>
                <th scope="col" className="py-3 pr-4 font-semibold">
                  Ai làm
                </th>
                <th scope="col" className="py-3 font-semibold">
                  Giới hạn
                </th>
              </tr>
            </thead>
            <tbody>
              {DUTIES.map(([a, b, c]) => (
                <tr key={a} className="border-b border-brand-line align-top">
                  <th scope="row" className="py-4 pr-4 font-medium">
                    {a}
                  </th>
                  <td className="py-4 pr-4 font-bold text-brand-teal">{b}</td>
                  <td className="py-4 text-brand-muted">{c}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Link href="/gui-don" className="btn btn-primary mt-10">
          <ScanLine aria-hidden className="size-5" /> Gửi đơn thuốc
        </Link>
      </div>
    </section>
  );
}
