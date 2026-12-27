"use client";

import { Eye, EyeOff, LogIn } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card, Field, Notice, PageHeader } from "@/components/ui";
import { ROLES, landingPath } from "@/config/nav";
import { DEMO_LOGINS, DEMO_PASSWORD, PROFILE } from "@/mocks";
import { useStore } from "@/store";
import type { Account } from "@/types";
import { AccountAvatar } from "./account-avatar";

/** Lý do tài khoản chưa vào được; `null` là vào được */
function blockedReason(a: Account) {
  if (a.state === "cho-xac-minh")
    return "Tài khoản đang chờ quản trị viên xác minh chứng chỉ hành nghề. Bạn sẽ đăng nhập được sau khi xác minh xong.";
  if (a.state === "da-khoa") return "Tài khoản đã bị khóa. Hãy liên hệ quản trị viên.";
  if (a.role === "nguoi-dung" && a.name !== PROFILE.name)
    return `Tài khoản này chưa có dữ liệu minh họa. Hãy dùng tài khoản của ${PROFILE.name}.`;
  return null;
}

/**
 * Đăng nhập của bản minh họa: so email và mật khẩu chung ngay trên trình duyệt, không có tính bảo mật.
 * Khi có backend, gửi email và mật khẩu lên máy chủ rồi nhận phiên qua cookie HttpOnly.
 */
export function Login() {
  const { accounts, account, signIn } = useStore();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const demos = DEMO_LOGINS.flatMap(({ id, desc }) => {
    const a = accounts.find((x) => x.id === id);
    return a ? [{ a, desc }] : [];
  });

  function enter(a: Account) {
    const reason = blockedReason(a);
    if (reason) return setError(reason);
    signIn(a);
    router.push(landingPath(a.role, new URLSearchParams(window.location.search).get("tiep")));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const a = accounts.find((x) => x.email === email.trim().toLowerCase());
    if (!a || password !== DEMO_PASSWORD) return setError("Email hoặc mật khẩu chưa đúng.");
    enter(a);
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Đăng nhập" desc="Vào tài khoản để gửi đơn, xem tủ thuốc và lịch nhắc của bạn." />
      {account && (
        <div className="mb-6">
          <Notice title={`Bạn đang đăng nhập là ${account.name}`}>
            Đăng nhập tài khoản khác bên dưới để đổi.
          </Notice>
        </div>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card>
          {/* method="post": nếu bấm trước khi trang sẵn sàng, mật khẩu không lọt vào đường dẫn */}
          <form method="post" onSubmit={submit} className="grid gap-4">
            <h2 className="text-xl font-semibold">Email và mật khẩu</h2>
            {error && (
              <Notice tone="coral" title="Chưa đăng nhập được">
                {error}
              </Notice>
            )}
            <Field label="Email">
              <input
                required
                type="email"
                name="email"
                autoComplete="username"
                className="field"
                placeholder="minhan@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <div>
              <label htmlFor="mat-khau" className="mb-1.5 block font-medium">
                Mật khẩu
              </label>
              <div className="relative">
                <input
                  id="mat-khau"
                  required
                  type={show ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  className="field !pr-12"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-field text-brand-muted hover:text-brand-teal"
                  onClick={() => setShow((v) => !v)}
                >
                  {show ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
                </button>
              </div>
            </div>
            <button className="btn btn-primary">
              <LogIn aria-hidden className="size-5" /> Đăng nhập
            </button>
          </form>
        </Card>

        <Card>
          <h2 className="text-xl font-semibold">Tài khoản demo</h2>
          <p className="mt-1 text-brand-muted">
            Chọn một tài khoản để vào ngay, hoặc nhập email với mật khẩu chung{" "}
            <strong className="text-brand-ink">{DEMO_PASSWORD}</strong>.
          </p>
          <ul className="mt-4 grid gap-3">
            {demos.map(({ a, desc }) => (
              <li key={a.id}>
                <button
                  onClick={() => enter(a)}
                  className="flex w-full items-center gap-4 rounded-field border border-brand-line p-3 text-left hover:border-brand-teal hover:bg-brand-mist"
                >
                  <AccountAvatar a={a} />
                  <span className="min-w-0 flex-1">
                    <strong className="block">
                      {ROLES[a.role].label}: {a.name}
                    </strong>
                    <span className="block break-words text-brand-muted">{a.email}</span>
                    <span className="block text-sm text-brand-muted">{desc}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
