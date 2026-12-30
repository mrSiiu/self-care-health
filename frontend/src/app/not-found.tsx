import Link from "next/link";

export default function NotFound() {
  return (
    <main id="noi-dung" className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-[28px] leading-[1.25] font-bold tracking-[-0.25px] text-pe-ink sm:text-[32px] sm:leading-[1.22] lg:text-[36px]">Không tìm thấy trang này</h1>
      <p className="mt-3 text-pe-muted">
        Đường dẫn có thể đã đổi. Bạn có thể tra cứu thuốc hoặc quay về trang chủ.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/medicines" className="btn btn-teal">
          Tra cứu thuốc
        </Link>
        <Link href="/" className="btn btn-outline">
          Về trang chủ
        </Link>
      </div>
    </main>
  );
}
