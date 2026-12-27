import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-bold">Không tìm thấy trang này</h1>
      <p className="mt-3 text-brand-muted">
        Đường dẫn có thể đã đổi. Bạn có thể tra cứu thuốc hoặc quay về trang chủ.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/tra-cuu" className="btn btn-teal">
          Tra cứu thuốc
        </Link>
        <Link href="/" className="btn btn-outline">
          Về trang chủ
        </Link>
      </div>
    </div>
  );
}
