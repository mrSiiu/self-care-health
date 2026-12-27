"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Badge, Notice } from "@/components/ui";
import {
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  UserRound,
  X,
} from "@/components/ui/icons";
import { ROLES, landingPath } from "@/config/nav";
import { ApiError, apiCheckHealth, apiLogin, apiRegister } from "@/lib/api-client";
import { cx } from "@/lib/utils";
import { DEMO_LOGINS, DEMO_PASSWORD, PROFILE } from "@/mocks";
import { mapBackendRole, useStore } from "@/store";
import type { Account, Role } from "@/types";
import { AccountAvatar } from "./account-avatar";
import {
  evaluatePasswordStrength,
  validateLoginInput,
  validateRegisterInput,
  type LoginFieldErrors,
  type RegisterFieldErrors,
} from "./auth-validation";

export type AuthModeTab = "login" | "register";
type BackendStatus = "checking" | "online" | "offline";

/** Lý do tài khoản demo chưa vào được; `null` là vào được */
function blockedReason(a: Account) {
  if (a.state === "cho-xac-minh")
    return "Tài khoản đang chờ quản trị viên xác minh chứng chỉ hành nghề. Bạn sẽ đăng nhập được sau khi xác minh xong.";
  if (a.state === "da-khoa") return "Tài khoản đã bị khóa. Hãy liên hệ quản trị viên.";
  if (a.role === "nguoi-dung" && a.name !== PROFILE.name)
    return `Tài khoản này chưa có dữ liệu minh họa. Hãy dùng tài khoản của ${PROFILE.name}.`;
  return null;
}

function buildAuthHref(mode: AuthModeTab, nextPath: string | null) {
  const base = mode === "register" ? "/dang-ky" : "/dang-nhap";
  return nextPath ? `${base}?tiep=${encodeURIComponent(nextPath)}` : base;
}

/** Minh họa lọ thuốc, vỉ viên và viên nang tự thiết kế cho Trạm Thuốc Xa Nhà */
function AuthMedicineArt() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 120 96"
      fill="none"
      className="pointer-events-none absolute right-4 bottom-0 h-[92px] w-[114px] select-none"
    >
      {/* Vỉ thuốc phía sau */}
      <rect x="64" y="28" width="44" height="62" rx="6" fill="#d9f3ef" />
      <rect x="68" y="32" width="36" height="54" rx="4" fill="#c2ebe4" />
      <circle cx="77" cy="44" r="6" fill="#18a596" />
      <circle cx="95" cy="44" r="6" fill="#18a596" />
      <circle cx="77" cy="62" r="6" fill="#18a596" />
      <circle cx="95" cy="62" r="6" fill="#18a596" />
      <circle cx="75.5" cy="42.5" r="2" fill="#8ee0d4" />
      <circle cx="93.5" cy="42.5" r="2" fill="#8ee0d4" />
      <circle cx="75.5" cy="60.5" r="2" fill="#8ee0d4" />
      <circle cx="93.5" cy="60.5" r="2" fill="#8ee0d4" />

      {/* Lọ thuốc chính */}
      <rect x="20" y="14" width="42" height="14" rx="3" fill="#2c3e45" />
      <rect x="25" y="17" width="3" height="8" rx="1" fill="#465c64" />
      <rect x="31" y="17" width="3" height="8" rx="1" fill="#465c64" />
      <rect x="37" y="17" width="3" height="8" rx="1" fill="#465c64" />
      <rect x="43" y="17" width="3" height="8" rx="1" fill="#465c64" />
      <rect x="49" y="17" width="3" height="8" rx="1" fill="#465c64" />
      <rect x="55" y="17" width="3" height="8" rx="1" fill="#465c64" />
      <rect x="17" y="28" width="48" height="64" rx="8" fill="#10b58f" />
      <rect x="17" y="28" width="12" height="64" rx="6" fill="#22c7a0" opacity="0.55" />
      <rect x="17" y="42" width="22" height="28" rx="2" fill="#ffffff" />
      <rect x="22" y="49" width="11" height="3" rx="1.5" fill="#d9e8e5" />
      <rect x="22" y="55" width="9" height="3" rx="1.5" fill="#d9e8e5" />
      <rect x="22" y="61" width="12" height="3" rx="1.5" fill="#10847e" opacity="0.5" />

      {/* Viên nang trước mặt */}
      <g transform="translate(56 71) rotate(-32)">
        <rect x="0" y="0" width="26" height="11" rx="5.5" fill="#f7c948" />
        <path d="M13 0H20.5C23.54 0 26 2.46 26 5.5C26 8.54 23.54 11 20.5 11H13V0Z" fill="#ef5b6c" />
        <rect x="4" y="2.2" width="7" height="2.2" rx="1.1" fill="#fff5cc" opacity="0.8" />
      </g>
      <g transform="translate(65 81) rotate(-6)">
        <rect x="0" y="0" width="24" height="10" rx="5" fill="#ffffff" />
        <path d="M12 0H19C21.76 0 24 2.24 24 5C24 7.76 21.76 10 19 10H12V0Z" fill="#ef5b6c" />
        <rect x="3" y="2" width="6" height="2" rx="1" fill="#e6f4f3" />
      </g>
    </svg>
  );
}

interface AuthPanelProps {
  initialMode?: AuthModeTab;
  variant?: "drawer" | "page";
  onClose?: () => void;
  onSuccess?: (role: Role) => void;
}

export function AuthPanel({
  initialMode = "login",
  variant = "page",
  onClose,
  onSuccess,
}: AuthPanelProps) {
  const { accounts, account, authMode, signIn, signInApi, signOut } = useStore();
  const router = useRouter();

  const [drawerMode, setDrawerMode] = useState<AuthModeTab>(initialMode);
  const mode: AuthModeTab = variant === "page" ? initialMode : drawerMode;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loginErrors, setLoginErrors] = useState<LoginFieldErrors>({});
  const [registerErrors, setRegisterErrors] = useState<RegisterFieldErrors>({});
  const [nextPath, setNextPath] = useState<string | null>(null);
  const [backendStatus, setBackendStatus] = useState<BackendStatus>("checking");
  const [demoOpen, setDemoOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const tiep = params.get("tiep");

    Promise.resolve().then(() => {
      if (active) setNextPath(tiep);
    });

    apiCheckHealth().then((ok) => {
      if (active) {
        setBackendStatus(ok ? "online" : "offline");
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const strength = evaluatePasswordStrength(password);
  const confirmMatched = confirmPassword.length > 0 && confirmPassword === password;
  const demos = DEMO_LOGINS.flatMap(({ id, desc }) => {
    const a = accounts.find((x) => x.id === id);
    return a ? [{ a, desc }] : [];
  });

  function switchDrawerMode(next: AuthModeTab) {
    setDrawerMode(next);
    setError("");
    setInfo("");
    setLoginErrors({});
    setRegisterErrors({});
  }

  function finishAuth(role: Role) {
    if (onSuccess) {
      onSuccess(role);
      return;
    }
    router.push(landingPath(role, new URLSearchParams(window.location.search).get("tiep")));
  }

  function enterDemo(a: Account) {
    const reason = blockedReason(a);
    if (reason) return setError(reason);
    signIn(a);
    finishAuth(a.role);
  }

  async function submitAuth(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");

    if (mode === "login") {
      const fieldErrors = validateLoginInput({ email, password });
      setLoginErrors(fieldErrors);
      if (Object.keys(fieldErrors).length > 0) return;
    } else {
      const fieldErrors = validateRegisterInput({ name, email, password, confirmPassword });
      setRegisterErrors(fieldErrors);
      if (Object.keys(fieldErrors).length > 0) return;
    }

    setBusy(true);
    const normalizedEmail = email.trim().toLowerCase();
    try {
      if (mode === "register") {
        await apiRegister({ email: normalizedEmail, password, name: name.trim() });
        setInfo("Đăng ký thành công, đang đăng nhập...");
      }
      const session = await apiLogin({ email: normalizedEmail, password });
      const mappedRole = mapBackendRole(session.user.role);
      const displayName = name.trim() || normalizedEmail.split("@")[0] || ROLES[mappedRole].label;
      signInApi({
        token: session.token,
        expiresAt: Date.now() + session.expiresIn * 1000,
        user: {
          id: session.user.id,
          email: normalizedEmail,
          name: displayName,
          role: mappedRole,
          backendRole: session.user.role,
          verified: session.user.verified,
        },
      });
      finishAuth(mappedRole);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Chưa kết nối được máy chủ backend.");
      setInfo("");
      if (err instanceof ApiError && err.status >= 502) {
        setBackendStatus("offline");
      }
    } finally {
      setBusy(false);
    }
  }

  const strengthColor =
    strength.tooLong || strength.score === 1
      ? "bg-pe-danger"
      : strength.score === 2
        ? "bg-pe-amber"
        : strength.score === 3
          ? "bg-pe-success"
          : "bg-pe-border";

  const strengthTextColor =
    strength.tooLong || strength.score === 1
      ? "text-pe-danger"
      : strength.score === 2
        ? "text-pe-amber"
        : "text-pe-success";

  const tabClass = (active: boolean) =>
    cx(
      "rounded-md px-3.5 py-1.5 text-sm font-semibold transition-colors",
      active ? "bg-white text-pe-teal shadow-card" : "text-pe-muted hover:text-pe-ink",
    );

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Header chuyển sắc mint-teal giống PharmEasy */}
      <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#19c39e] via-[#129b88] to-[#0e7c76] px-6 pt-11 pb-8 text-white">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng khung đăng nhập"
            className="absolute top-3.5 right-3.5 grid size-9 place-items-center rounded-full bg-black/15 text-white transition-colors hover:bg-black/25"
          >
            <X aria-hidden className="size-5" />
          </button>
        )}

        <h2 className="relative z-10 max-w-[215px] text-[22px] font-bold leading-snug tracking-tight text-white">
          Đăng nhập / Đăng ký
          <br />
          để tiếp tục
        </h2>

        <AuthMedicineArt />
      </div>

      {/* Thân biểu mẫu bo tròn chồng lên đáy header */}
      <div className="relative z-10 -mt-3.5 flex-1 overflow-y-auto rounded-t-2xl bg-white px-6 pt-6 pb-8">
        {account && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-field border border-pe-border bg-pe-surface p-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <AccountAvatar a={account} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-pe-ink">{account.name}</p>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                  <span className="truncate text-xs text-pe-muted">{ROLES[account.role].label}</span>
                  <Badge tone={authMode === "api" ? "teal" : "amber"}>
                    {authMode === "api" ? "API" : "Demo"}
                  </Badge>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => signOut()}
              className="inline-flex shrink-0 items-center gap-1 rounded-field border border-pe-border bg-white px-2.5 py-1.5 text-xs font-semibold text-pe-ink hover:border-pe-teal hover:text-pe-teal"
            >
              <LogOut aria-hidden className="size-3.5" /> Đăng xuất
            </button>
          </div>
        )}

        {/* Chuyển đổi Đăng nhập / Đăng ký + chấm trạng thái API */}
        <div className="mb-5 flex items-center justify-between gap-2">
          <div className="inline-flex rounded-field border border-pe-border bg-pe-surface p-1">
            {variant === "drawer" ? (
              <>
                <button
                  type="button"
                  aria-pressed={mode === "login"}
                  onClick={() => switchDrawerMode("login")}
                  className={tabClass(mode === "login")}
                >
                  Đăng nhập
                </button>
                <button
                  type="button"
                  aria-pressed={mode === "register"}
                  onClick={() => switchDrawerMode("register")}
                  className={tabClass(mode === "register")}
                >
                  Đăng ký
                </button>
              </>
            ) : (
              <>
                <Link
                  href={buildAuthHref("login", nextPath)}
                  aria-current={mode === "login" ? "page" : undefined}
                  className={tabClass(mode === "login")}
                >
                  Đăng nhập
                </Link>
                <Link
                  href={buildAuthHref("register", nextPath)}
                  aria-current={mode === "register" ? "page" : undefined}
                  className={tabClass(mode === "register")}
                >
                  Đăng ký
                </Link>
              </>
            )}
          </div>

          <span
            className={cx(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
              backendStatus === "online"
                ? "bg-pe-success-soft text-pe-success"
                : backendStatus === "offline"
                  ? "bg-pe-amber-soft text-pe-amber"
                  : "bg-pe-surface text-pe-muted",
            )}
          >
            <span
              aria-hidden
              className={cx(
                "size-1.5 rounded-full",
                backendStatus === "online"
                  ? "bg-pe-success"
                  : backendStatus === "offline"
                    ? "bg-pe-amber"
                    : "bg-pe-muted",
              )}
            />
            {backendStatus === "online"
              ? "API sẵn sàng"
              : backendStatus === "offline"
                ? "Offline"
                : "Đang kiểm tra"}
          </span>
        </div>

        <form noValidate onSubmit={submitAuth} className="grid gap-4">
          {error && (
            <Notice tone="danger" title={mode === "login" ? "Chưa đăng nhập được" : "Chưa đăng ký được"}>
              {error}
            </Notice>
          )}
          {info && <Notice tone="teal">{info}</Notice>}

          {mode === "register" && (
            <div>
              <label htmlFor={`auth-name-${variant}`} className="mb-1.5 block text-sm font-semibold text-pe-ink">
                Họ và tên
              </label>
              <div className="relative">
                <UserRound
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-pe-muted"
                />
                <input
                  id={`auth-name-${variant}`}
                  type="text"
                  name="name"
                  maxLength={100}
                  autoComplete="name"
                  placeholder="Nguyễn Văn A"
                  aria-invalid={Boolean(registerErrors.name)}
                  className={cx("field !pl-10", registerErrors.name && "!border-pe-danger")}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (registerErrors.name) setRegisterErrors((p) => ({ ...p, name: undefined }));
                  }}
                />
              </div>
              {registerErrors.name && (
                <p className="mt-1 text-xs font-medium text-pe-danger">{registerErrors.name}</p>
              )}
            </div>
          )}

          <div>
            <label htmlFor={`auth-email-${variant}`} className="mb-1.5 block text-sm font-semibold text-pe-ink">
              {mode === "login" ? "Nhập địa chỉ email của bạn" : "Email"}
            </label>
            <div className="relative">
              <Mail
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-pe-muted"
              />
              <input
                id={`auth-email-${variant}`}
                type="email"
                name="email"
                maxLength={255}
                autoComplete={mode === "login" ? "username" : "email"}
                placeholder="ban@example.com"
                aria-invalid={Boolean(mode === "login" ? loginErrors.email : registerErrors.email)}
                className={cx(
                  "field !pl-10",
                  (mode === "login" ? loginErrors.email : registerErrors.email) && "!border-pe-danger",
                )}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (loginErrors.email) setLoginErrors((p) => ({ ...p, email: undefined }));
                  if (registerErrors.email) setRegisterErrors((p) => ({ ...p, email: undefined }));
                }}
              />
            </div>
            {(mode === "login" ? loginErrors.email : registerErrors.email) && (
              <p className="mt-1 text-xs font-medium text-pe-danger">
                {mode === "login" ? loginErrors.email : registerErrors.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={`auth-password-${variant}`}
              className="mb-1.5 block text-sm font-semibold text-pe-ink"
            >
              Mật khẩu
            </label>
            <div className="relative">
              <Lock
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-pe-muted"
              />
              <input
                id={`auth-password-${variant}`}
                type={showPassword ? "text" : "password"}
                name="password"
                maxLength={72}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                placeholder={mode === "register" ? "Tối thiểu 8 ký tự" : "Nhập mật khẩu"}
                aria-invalid={Boolean(mode === "login" ? loginErrors.password : registerErrors.password)}
                className={cx(
                  "field !pr-11 !pl-10",
                  (mode === "login" ? loginErrors.password : registerErrors.password) && "!border-pe-danger",
                )}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (loginErrors.password) setLoginErrors((p) => ({ ...p, password: undefined }));
                  if (registerErrors.password) setRegisterErrors((p) => ({ ...p, password: undefined }));
                }}
              />
              <button
                type="button"
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                className="absolute inset-y-0 right-0 grid w-10 place-items-center rounded-field text-pe-muted hover:text-pe-teal"
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? <EyeOff aria-hidden className="size-4.5" /> : <Eye aria-hidden className="size-4.5" />}
              </button>
            </div>
            {(mode === "login" ? loginErrors.password : registerErrors.password) && (
              <p className="mt-1 text-xs font-medium text-pe-danger">
                {mode === "login" ? loginErrors.password : registerErrors.password}
              </p>
            )}

            {mode === "register" && (
              <div className="mt-2 space-y-1">
                <div className="grid grid-cols-3 gap-1.5" aria-hidden>
                  {[1, 2, 3].map((step) => (
                    <span
                      key={step}
                      className={cx(
                        "h-1.5 rounded-full transition-colors",
                        strength.score >= step ? strengthColor : "bg-pe-border",
                      )}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-pe-muted">
                  <span>8+ ký tự ({strength.bytes}/72 byte UTF-8)</span>
                  {strength.label && (
                    <span className={cx("font-semibold", strengthTextColor)}>{strength.label}</span>
                  )}
                </div>
              </div>
            )}
          </div>

          {mode === "register" && (
            <div>
              <label
                htmlFor={`auth-confirm-${variant}`}
                className="mb-1.5 block text-sm font-semibold text-pe-ink"
              >
                Xác nhận mật khẩu
              </label>
              <div className="relative">
                <KeyRound
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-pe-muted"
                />
                <input
                  id={`auth-confirm-${variant}`}
                  type={showConfirm ? "text" : "password"}
                  name="confirmPassword"
                  maxLength={72}
                  autoComplete="new-password"
                  placeholder="Nhập lại mật khẩu"
                  aria-invalid={Boolean(registerErrors.confirmPassword)}
                  className={cx(
                    "field !pr-11 !pl-10",
                    registerErrors.confirmPassword && "!border-pe-danger",
                  )}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (registerErrors.confirmPassword)
                      setRegisterErrors((p) => ({ ...p, confirmPassword: undefined }));
                  }}
                />
                <button
                  type="button"
                  aria-label={showConfirm ? "Ẩn mật khẩu xác nhận" : "Hiện mật khẩu xác nhận"}
                  className="absolute inset-y-0 right-0 grid w-10 place-items-center rounded-field text-pe-muted hover:text-pe-teal"
                  onClick={() => setShowConfirm((v) => !v)}
                >
                  {showConfirm ? (
                    <EyeOff aria-hidden className="size-4.5" />
                  ) : (
                    <Eye aria-hidden className="size-4.5" />
                  )}
                </button>
              </div>
              {registerErrors.confirmPassword ? (
                <p className="mt-1 text-xs font-medium text-pe-danger">{registerErrors.confirmPassword}</p>
              ) : (
                confirmMatched && (
                  <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-pe-success">
                    <CheckCircle2 aria-hidden className="size-3.5" /> Mật khẩu đã khớp.
                  </p>
                )
              )}
            </div>
          )}

          {mode === "register" && (
            <p className="text-[11px] leading-4.5 text-pe-muted">
              Tài khoản mới nhận vai trò <strong className="text-pe-ink">Khách hàng</strong>. Tài khoản{" "}
              <strong className="text-pe-ink">Dược sĩ</strong> do quản trị viên xác minh trong CSDL.
            </p>
          )}

          <button type="submit" disabled={busy} className="btn btn-primary mt-1 h-12 w-full justify-center text-[15px]">
            {mode === "login"
              ? busy
                ? "Đang đăng nhập..."
                : "Đăng nhập"
              : busy
                ? "Đang tạo tài khoản..."
                : "Tạo tài khoản"}
          </button>

          <p className="pt-1 text-xs leading-5 text-pe-muted">
            Khi tiếp tục, bạn đồng ý với{" "}
            <span className="font-medium text-pe-ink underline underline-offset-2">Chính sách bảo mật</span>{" "}
            và{" "}
            <span className="font-medium text-pe-ink underline underline-offset-2">Điều khoản sử dụng</span>{" "}
            của Trạm Thuốc Xa Nhà.
          </p>
        </form>

        {/* Mục tài khoản demo gọn phía dưới */}
        <div className="mt-6 border-t border-pe-border pt-4">
          <button
            type="button"
            onClick={() => setDemoOpen((v) => !v)}
            aria-expanded={demoOpen}
            className="flex w-full items-center justify-between gap-2 text-left text-xs font-semibold text-pe-muted hover:text-pe-teal"
          >
            <span className="inline-flex items-center gap-2">
              Hoặc dùng nhanh tài khoản demo
              <Badge tone="amber">Dữ liệu minh họa</Badge>
            </span>
            <ChevronDown
              aria-hidden
              className={cx("size-4 shrink-0 transition-transform", demoOpen && "rotate-180")}
            />
          </button>

          {demoOpen && (
            <div className="mt-3 space-y-2.5">
              <p className="text-[11px] text-pe-muted">
                Chế độ minh họa cục bộ trên trình duyệt. Mật khẩu chung:{" "}
                <strong className="text-pe-ink">{DEMO_PASSWORD}</strong>.
              </p>
              <ul className="grid gap-2">
                {demos.map(({ a, desc }) => (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => enterDemo(a)}
                      className="flex w-full items-center gap-3 rounded-field border border-pe-border p-2.5 text-left transition-colors hover:border-pe-teal hover:bg-pe-teal-soft"
                    >
                      <AccountAvatar a={a} />
                      <span className="min-w-0 flex-1">
                        <strong className="block truncate text-xs font-semibold text-pe-ink">
                          {ROLES[a.role].label}: {a.name}
                        </strong>
                        <span className="block truncate text-[11px] text-pe-muted">{desc}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
