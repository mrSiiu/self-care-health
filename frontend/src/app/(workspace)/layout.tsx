import { StorefrontFrame } from "@/components/layout/storefront-frame";

/** Shared flat container layout for operational workspace pages */
export default function WorkLayout({ children }: { children: React.ReactNode }) {
  return (
    <StorefrontFrame>
      <div className="min-h-[70vh] bg-transparent print:bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 print:p-0">{children}</div>
      </div>
    </StorefrontFrame>
  );
}
