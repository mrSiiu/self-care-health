"use client";

import { Badge, Card, Empty, Notice, PageHeader } from "@/components/ui";
import { ROLES } from "@/config/nav";
import { AccountAvatar } from "@/features/auth/account-avatar";
import { useStore } from "@/store";
import type { Account } from "@/types";

export function AdminAccounts() {
  const { account, accounts, patch, notify } = useStore();
  const waiting = accounts.filter((a) => a.state === "pending_verification");
  const set = (a: Account, state: Account["state"], msg: string) => {
    patch((s) => ({ accounts: s.accounts.map((x) => (x.id === a.id ? { ...x, state } : x)) }));
    notify(msg);
  };
  return (
    <>
      <PageHeader
        title="Tài khoản và xác minh"
        desc="Dược sĩ và bác sĩ phải được xác minh chứng chỉ trước khi duyệt đơn hay trả lời người bệnh."
      />
      <section>
        <h2 className="mb-4 text-2xl font-semibold">Chờ xác minh ({waiting.length})</h2>
        {!waiting.length && <Empty title="Không còn hồ sơ nào chờ xác minh" />}
        <div className="grid gap-6 md:grid-cols-2">
          {waiting.map((a) => (
            <Card key={a.id}>
              <div className="flex items-center gap-4">
                <AccountAvatar a={a} />
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold">{a.name}</h3>
                  <p className="break-words text-pe-muted">
                    {ROLES[a.role].label}, {a.email}
                  </p>
                </div>
              </div>
              <p className="mt-4">
                Chứng chỉ hành nghề: <strong>{a.license}</strong>
              </p>
              <p className="text-pe-muted">Đối chiếu bản scan với cơ quan cấp trước khi xác minh.</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button className="btn btn-teal" onClick={() => set(a, "active", `Đã xác minh ${a.name}`)}>
                  Xác minh
                </button>
                <button className="btn btn-outline" onClick={() => set(a, "suspended", `Đã từ chối ${a.name}`)}>
                  Từ chối
                </button>
              </div>
            </Card>
          ))}
        </div>
      </section>
      <section className="mt-10">
        <h2 className="mb-4 text-2xl font-semibold">Tất cả tài khoản</h2>
        <Card className="overflow-x-auto p-0!">
          <table className="w-full min-w-[720px] text-left">
            <thead className="bg-pe-teal-soft">
              <tr>
                {["Tài khoản", "Vai trò", "Trạng thái", "Thao tác"].map((h) => (
                  <th key={h} scope="col" className="px-5 py-3 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {accounts.map((a) => (
                <tr key={a.id} className="border-t border-pe-border">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <AccountAvatar a={a} />
                      <div>
                        <p className="font-semibold">{a.name}</p>
                        <p className="text-pe-muted">{a.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3">{ROLES[a.role].label}</td>
                  <td className="px-5 py-3">
                    {a.state === "active" ? (
                      <Badge tone="teal">Hoạt động</Badge>
                    ) : a.state === "pending_verification" ? (
                      <Badge tone="amber">Chờ xác minh</Badge>
                    ) : (
                      <Badge tone="danger">Đã khóa</Badge>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    {a.id === account?.id ? (
                      <span className="text-pe-muted">Tài khoản của bạn</span>
                    ) : a.state === "active" ? (
                      <button
                        className="btn btn-quiet -ml-3"
                        onClick={() => set(a, "suspended", `Đã khóa ${a.name}`)}
                      >
                        Khóa
                      </button>
                    ) : a.state === "suspended" ? (
                      <button
                        className="btn btn-quiet -ml-3"
                        onClick={() =>
                          set(a, a.license ? "pending_verification" : "active", `Đã mở lại ${a.name}`)
                        }
                      >
                        {a.license ? "Xét lại hồ sơ" : "Mở khóa"}
                      </button>
                    ) : (
                      <span className="text-pe-muted">Xem ở trên</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <div className="mt-6">
          <Notice>Quản trị viên không xem được đơn thuốc, tủ thuốc hay tin nhắn của người dùng.</Notice>
        </div>
      </section>
    </>
  );
}
