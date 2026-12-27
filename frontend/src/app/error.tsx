"use client";

import { useEffect } from "react";

/** Lỗi khi hiển thị một trang. Header và footer vẫn dùng được. */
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
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-bold">Trang này chưa mở được</h1>
      <p className="mt-3 text-brand-muted">
        Dữ liệu bạn đã lưu vẫn còn. Hãy thử mở lại, hoặc tải lại trang nếu vẫn lỗi.
      </p>
      {error.digest && <p className="mt-2 text-sm text-brand-muted">Mã lỗi: {error.digest}</p>}
      <button className="btn btn-teal mt-6" onClick={reset}>
        Thử mở lại
      </button>
    </div>
  );
}
