"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ROLES } from "@/config/nav";
import { useStore } from "@/store";
import type { Role } from "@/types";
import { Empty } from "@/components/ui";

/** Chỉ ẩn hiện giao diện. Khi có backend, quyền phải được kiểm tra ở máy chủ. */
export function RoleGate({ allow, children }: { allow: Role[]; children: React.ReactNode }) {
  const { account, ready } = useStore();
  const login = `/dang-nhap?tiep=${encodeURIComponent(usePathname())}`;
  // Chưa đọc xong phiên đăng nhập thì khoan báo thiếu quyền
  if (!ready) return null;
  if (!account)
    return (
      <Empty title="Đăng nhập để xem trang này">
        <p>Bản minh họa có sẵn tài khoản demo cho từng vai trò.</p>
        <Link href={login} className="btn btn-teal mt-5">
          Đăng nhập
        </Link>
      </Empty>
    );
  if (allow.includes(account.role)) return children;
  return (
    <Empty title={`Trang này dành cho ${allow.map((r) => ROLES[r].label).join(", ")}`}>
      <p>
        Bạn đang đăng nhập là {account.name}, vai trò {ROLES[account.role].label}.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <Link href={ROLES[account.role].home} className="btn btn-teal">
          Về trang của tôi
        </Link>
        <Link href={login} className="btn btn-outline">
          Đổi tài khoản
        </Link>
      </div>
    </Empty>
  );
}
