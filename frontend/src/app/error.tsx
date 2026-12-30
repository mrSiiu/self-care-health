"use client";

import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Nối dịch vụ theo dõi lỗi ở đây. Không gửi kèm đơn thuốc hay hồ sơ sức khỏe.
    console.error(error);
  }, [error]);

  return (
    <main id="noi-dung" className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-[28px] leading-[1.25] font-bold tracking-[-0.25px] text-pe-ink sm:text-[32px] sm:leading-[1.22] lg:text-[36px]">Trang này chưa mở được</h1>
      <p className="mt-3 text-pe-muted">
        Dữ liệu bạn đã lưu vẫn còn. Hãy thử mở lại, hoặc tải lại trang nếu vẫn lỗi.
      </p>
      {error.digest && <p className="mt-2 text-sm text-pe-muted">Mã lỗi: {error.digest}</p>}
      <button className="btn btn-teal mt-6" onClick={reset}>
        Thử mở lại
      </button>
    </main>
  );
}
