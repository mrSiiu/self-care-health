/** Khung chung cho các trang thao tác: nền phẳng để dễ đọc dữ liệu */
export default function WorkLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[70vh] bg-brand-surface print:bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 print:p-0">{children}</div>
    </div>
  );
}
