"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, Card, Field, Notice } from "@/components/ui";
import {
  CalendarClock,
  CalendarPlus,
  Check,
  FileText,
  IdCard,
  MapPin,
  Package,
  Pill,
  ShieldCheck,
  Users,
} from "@/components/ui/icons";
import { ROLES } from "@/config/nav";
import { requestOpenAuth } from "@/features/auth/auth-drawer";
import { dmy } from "@/lib/utils";
import { useStore } from "@/store";
import type { PersonalProfile } from "@/types";

const GENDER_LABEL: Record<PersonalProfile["gender"], string> = {
  male: "Nam",
  female: "Nữ",
  other: "Khác / Không nêu rõ",
};

interface EditFormState {
  name: string;
  phone: string;
  gender: PersonalProfile["gender"];
  birth: string;
  blood: string;
  allergiesText: string;
  note: string;
}

export function PersonalInfoPanel() {
  const {
    account,
    authMode,
    apiUser,
    personalProfile,
    orders,
    prescriptions,
    addresses,
    reminders,
    patch,
    notify,
  } = useStore();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<EditFormState>({
    name: "",
    phone: "",
    gender: "male",
    birth: "",
    blood: "",
    allergiesText: "",
    note: "",
  });

  if (!account) return null;

  const isUser = account.role === "customer";
  const activeOrders = orders.filter(
    (o) => o.status === "preparing" || o.status === "ready",
  ).length;
  const myRxCount = prescriptions.filter((p) => p.mine).length;
  const pendingReminders = reminders.filter((r) => r.on && r.today === "pending").length;

  function openEdit() {
    if (!account) return;
    setForm({
      name: account.name,
      phone: personalProfile.phone,
      gender: personalProfile.gender,
      birth: personalProfile.birth,
      blood: personalProfile.blood,
      allergiesText: personalProfile.allergies.join(", "),
      note: personalProfile.note,
    });
    setEditing(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!account) return;
    const cleanName = form.name.trim();
    const cleanPhone = form.phone.trim();
    if (!cleanName) {
      notify("Họ và tên không được để trống.");
      return;
    }
    const allergies = form.allergiesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    patch((s) => ({
      accounts: s.accounts.map((a) => (a.id === account.id ? { ...a, name: cleanName } : a)),
      personalProfile: {
        ...s.personalProfile,
        phone: cleanPhone,
        gender: form.gender,
        birth: form.birth,
        blood: form.blood.trim(),
        allergies,
        note: form.note.trim(),
      },
    }));
    setEditing(false);
    notify("Đã cập nhật thông tin cá nhân (lưu cục bộ demo).");
  }

  const kpiCards = [
    {
      href: "/account/orders",
      label: "Đơn đang xử lý",
      value: authMode === "demo" ? String(activeOrders) : "API",
      sub: "Theo dõi giao & giữ quầy",
      icon: Package,
    },
    {
      href: "/account/prescriptions",
      label: "Đơn thuốc của tôi",
      value: authMode === "demo" ? String(myRxCount) : "API",
      sub: "Đơn bác sĩ & phiếu dược sĩ",
      icon: FileText,
    },
    {
      href: "/account/addresses",
      label: "Địa chỉ đã lưu",
      value: String(addresses.length),
      sub: "Quản lý nơi nhận hàng",
      icon: MapPin,
    },
    {
      href: "/account/reminders",
      label: "Cữ nhắc hôm nay",
      value: authMode === "demo" ? String(pendingReminders) : "—",
      sub: "Lịch uống thuốc đang bật",
      icon: CalendarClock,
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[28px] leading-[1.25] font-bold tracking-[-0.25px] text-pe-ink sm:text-[32px] sm:leading-[1.22] lg:text-[36px]">Thông tin cá nhân</h1>
        <p className="mt-1 text-sm text-pe-muted">
          Quản lý hồ sơ thành viên và các nhánh chăm sóc sức khỏe tại Trạm Thuốc Xa Nhà.
        </p>
      </div>

      {/* 4 ô tóm tắt nhanh */}
      {isUser && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {kpiCards.map(({ href, label, value, sub, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="group rounded-card border border-pe-border bg-white p-4 shadow-card transition-all hover:-translate-y-0.5 hover:border-pe-teal hover:shadow-elevated"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="grid size-10 place-items-center rounded-xl bg-pe-teal-soft text-pe-teal transition-colors group-hover:bg-pe-teal group-hover:text-white">
                  <Icon aria-hidden className="size-5" />
                </span>
                <span className="text-2xl font-bold text-pe-ink tabular-nums">{value}</span>
              </div>
              <p className="mt-3 text-sm font-bold text-pe-ink group-hover:text-pe-teal">{label}</p>
              <p className="mt-0.5 text-xs text-pe-muted">{sub}</p>
            </Link>
          ))}
        </div>
      )}

      {/* Thẻ thông tin cá nhân chính */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg font-bold text-pe-ink">Hồ sơ tài khoản</h2>
            <Badge tone={authMode === "api" ? "teal" : "amber"}>
              {authMode === "api" ? "Kết nối API" : "Dữ liệu minh họa"}
            </Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            {authMode === "demo" && !editing && (
              <button
                type="button"
                onClick={openEdit}
                className="btn btn-primary min-h-9 rounded-full px-4 text-xs font-bold"
              >
                Chỉnh sửa thông tin
              </button>
            )}
            <button
              type="button"
              onClick={() => requestOpenAuth("login")}
              className="btn btn-outline min-h-9 rounded-full px-4 text-xs font-semibold"
            >
              <Users aria-hidden className="size-3.5" /> Đổi tài khoản
            </button>
          </div>
        </div>

        {authMode === "api" && (
          <div className="mt-4">
            <Notice>
              Backend hiện quản lý đăng nhập, phân quyền và phiên Bearer. Chưa có API cập nhật hồ sơ
              cá nhân trực tiếp nên thông tin bên dưới ở chế độ chỉ đọc.
            </Notice>
          </div>
        )}

        {editing && authMode === "demo" ? (
          <form onSubmit={handleSave} className="mt-5 grid gap-4 border-t border-pe-border pt-5 sm:grid-cols-2">
            <Field label="Họ và tên">
              <input
                required
                className="field"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </Field>
            <Field label="Số điện thoại">
              <input
                type="tel"
                className="field"
                placeholder="0900 000 000"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </Field>
            <Field label="Giới tính">
              <select
                className="field"
                value={form.gender}
                onChange={(e) =>
                  setForm((f) => ({ ...f, gender: e.target.value as PersonalProfile["gender"] }))
                }
              >
                <option value="male">Nam</option>
                <option value="female">Nữ</option>
                <option value="other">Khác / Không nêu rõ</option>
              </select>
            </Field>
            <Field label="Ngày sinh">
              <input
                type="date"
                className="field"
                value={form.birth}
                onChange={(e) => setForm((f) => ({ ...f, birth: e.target.value }))}
              />
            </Field>
            <Field label="Nhóm máu">
              <select
                className="field"
                value={form.blood}
                onChange={(e) => setForm((f) => ({ ...f, blood: e.target.value }))}
              >
                <option value="">Chưa rõ</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
              </select>
            </Field>
            <Field label="Dị ứng thuốc" hint="Phân cách nhiều chất bằng dấu phẩy.">
              <input
                className="field"
                placeholder="Ví dụ: Amoxicillin, Aspirin"
                value={form.allergiesText}
                onChange={(e) => setForm((f) => ({ ...f, allergiesText: e.target.value }))}
              />
            </Field>
            <Field label="Ghi chú cá nhân" className="sm:col-span-2">
              <input
                className="field"
                value={form.note}
                onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              />
            </Field>
            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <button type="submit" className="btn btn-primary rounded-full px-6 text-sm font-bold">
                <Check aria-hidden className="size-4" /> Lưu thay đổi
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="btn btn-outline rounded-full px-5 text-sm font-semibold"
              >
                Hủy
              </button>
            </div>
          </form>
        ) : (
          <dl className="mt-4 divide-y divide-pe-border border-y border-pe-border text-sm">
            <div className="grid grid-cols-[135px_1fr] gap-4 py-3 sm:grid-cols-[170px_1fr]">
              <dt className="text-pe-muted">Họ và tên</dt>
              <dd className="font-semibold text-pe-ink">{account.name}</dd>
            </div>
            <div className="grid grid-cols-[135px_1fr] gap-4 py-3 sm:grid-cols-[170px_1fr]">
              <dt className="text-pe-muted">Email</dt>
              <dd className="font-medium break-words text-pe-ink">{account.email}</dd>
            </div>
            {authMode === "demo" && (
              <>
                <div className="grid grid-cols-[135px_1fr] gap-4 py-3 sm:grid-cols-[170px_1fr]">
                  <dt className="text-pe-muted">Số điện thoại</dt>
                  <dd className="font-medium text-pe-ink tabular-nums">
                    {personalProfile.phone || "Chưa cập nhật"}
                  </dd>
                </div>
                <div className="grid grid-cols-[135px_1fr] gap-4 py-3 sm:grid-cols-[170px_1fr]">
                  <dt className="text-pe-muted">Giới tính</dt>
                  <dd className="font-medium text-pe-ink">{GENDER_LABEL[personalProfile.gender]}</dd>
                </div>
                <div className="grid grid-cols-[135px_1fr] gap-4 py-3 sm:grid-cols-[170px_1fr]">
                  <dt className="text-pe-muted">Ngày sinh</dt>
                  <dd className="font-medium text-pe-ink tabular-nums">
                    {personalProfile.birth ? dmy(personalProfile.birth) : "Chưa cập nhật"}
                  </dd>
                </div>
                <div className="grid grid-cols-[135px_1fr] gap-4 py-3 sm:grid-cols-[170px_1fr]">
                  <dt className="text-pe-muted">Nhóm máu</dt>
                  <dd className="font-medium text-pe-ink">
                    {personalProfile.blood || "Chưa cập nhật"}
                  </dd>
                </div>
                <div className="grid grid-cols-[135px_1fr] gap-4 py-3 sm:grid-cols-[170px_1fr]">
                  <dt className="text-pe-muted">Dị ứng thuốc</dt>
                  <dd className="flex flex-wrap gap-1.5">
                    {personalProfile.allergies.length ? (
                      personalProfile.allergies.map((a) => (
                        <Badge key={a} tone="danger">
                          {a}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-pe-muted">Chưa ghi nhận</span>
                    )}
                  </dd>
                </div>
                {personalProfile.note && (
                  <div className="grid grid-cols-[135px_1fr] gap-4 py-3 sm:grid-cols-[170px_1fr]">
                    <dt className="text-pe-muted">Ghi chú</dt>
                    <dd className="text-pe-body">{personalProfile.note}</dd>
                  </div>
                )}
              </>
            )}
            <div className="grid grid-cols-[135px_1fr] gap-4 py-3 sm:grid-cols-[170px_1fr]">
              <dt className="text-pe-muted">Vai trò</dt>
              <dd className="font-medium text-pe-ink">{ROLES[account.role].label}</dd>
            </div>
            <div className="grid grid-cols-[135px_1fr] gap-4 py-3 sm:grid-cols-[170px_1fr]">
              <dt className="text-pe-muted">Trạng thái</dt>
              <dd className="inline-flex items-center gap-1.5 font-medium text-pe-ink">
                <ShieldCheck aria-hidden className="size-4 text-pe-teal" />
                {authMode === "api"
                  ? apiUser?.verified
                    ? "Đã xác minh"
                    : "Đang hoạt động (khách hàng)"
                  : "Đang hoạt động (demo cục bộ)"}
              </dd>
            </div>
          </dl>
        )}
      </Card>

      {/* Lối tắt các nhánh còn lại */}
      {isUser && (
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            {
              href: "/account/addresses",
              title: "Quản lý sổ địa chỉ",
              desc: "Thêm, sửa, xóa và đặt mặc định nơi nhận hàng hoặc chọn chi nhánh nhận tại quầy.",
              icon: MapPin,
            },
            {
              href: "/account/health-profile",
              title: "Hồ sơ sức khỏe & Chia sẻ",
              desc: "Xem thẻ sức khỏe khẩn cấp để in, chia sẻ lịch uống với người thân & phản ánh thuốc.",
              icon: IdCard,
            },
            {
              href: "/account/refills",
              title: "Lịch tái khám & sắp hết",
              desc: "Theo dõi số ngày còn lại của thuốc đang dùng và nhắc lịch tái khám.",
              icon: CalendarPlus,
            },
            {
              href: "/account/cabinet",
              title: "Tủ thuốc của tôi",
              desc: "Kiểm tra thuốc đang dùng, dự trữ, hạn dùng và cảnh báo trùng hoạt chất.",
              icon: Pill,
            },
          ].map(({ href, title, desc, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="group flex items-start gap-3.5 rounded-card border border-pe-border bg-white p-4 shadow-card transition-colors hover:border-pe-teal hover:bg-pe-teal-soft/35"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-pe-teal-soft text-pe-teal transition-colors group-hover:bg-pe-teal group-hover:text-white">
                <Icon aria-hidden className="size-5" />
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-pe-ink group-hover:text-pe-teal">{title}</h3>
                <p className="mt-1 text-xs leading-5 text-pe-muted">{desc}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
