"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge, Card, Empty, Field, Notice } from "@/components/ui";
import { Check, Clock, MapPin, Plus, Store, Trash2 } from "@/components/ui/icons";
import { dispatchBranchChange } from "@/features/home/pharmacy-hub";
import { apiListBranches, type ApiBranch } from "@/lib/api-client";
import { newId } from "@/lib/id";
import { cx } from "@/lib/utils";
import { PHARMACIES } from "@/mocks";
import { useStore } from "@/store";
import type { AddressEntry, AddressLabel } from "@/types";
import {
  ADDRESS_LABEL_TEXT,
  formatFullAddress,
  removeAddress,
  setDefaultAddress,
  upsertAddress,
} from "./address-book";

const EMPTY_FORM = {
  id: "",
  recipient: "",
  phone: "",
  city: "Hà Nội",
  district: "",
  ward: "",
  street: "",
  label: "home" as AddressLabel,
  isDefault: false,
};

export function AddressBookPanel() {
  const { account, authMode, addresses, patch, notify } = useStore();
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [branches, setBranches] = useState<ApiBranch[]>([]);
  const [loadingBranches, setLoadingBranches] = useState(false);

  useEffect(() => {
    if (authMode !== "api") return;
    let active = true;
    const timer = setTimeout(() => {
      setLoadingBranches(true);
      apiListBranches()
        .then((list) => {
          if (active) setBranches(list);
        })
        .catch(() => {
          if (active) setBranches([]);
        })
        .finally(() => {
          if (active) setLoadingBranches(false);
        });
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [authMode]);

  if (!account) return null;

  function openAdd() {
    setForm({
      ...EMPTY_FORM,
      recipient: account?.name ?? "",
      isDefault: addresses.length === 0,
    });
    setFormOpen(true);
  }

  function openEdit(entry: AddressEntry) {
    setForm({
      id: entry.id,
      recipient: entry.recipient,
      phone: entry.phone,
      city: entry.city,
      district: entry.district,
      ward: entry.ward,
      street: entry.street,
      label: entry.label,
      isDefault: entry.isDefault,
    });
    setFormOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const entry: AddressEntry = {
      id: form.id || newId("dc"),
      recipient: form.recipient.trim(),
      phone: form.phone.trim(),
      city: form.city.trim(),
      district: form.district.trim(),
      ward: form.ward.trim(),
      street: form.street.trim(),
      label: form.label,
      isDefault: form.isDefault,
    };
    if (!entry.recipient || !entry.phone || !entry.street || !entry.city) {
      notify("Vui lòng điền đủ người nhận, số điện thoại, số nhà và tỉnh/thành.");
      return;
    }
    patch((s) => ({ addresses: upsertAddress(s.addresses, entry) }));
    notify(form.id ? "Đã cập nhật địa chỉ nhận hàng." : "Đã thêm địa chỉ nhận hàng mới.");
    setFormOpen(false);
  }

  function handleSetDefault(id: string) {
    patch((s) => ({ addresses: setDefaultAddress(s.addresses, id) }));
    notify("Đã đặt làm địa chỉ mặc định.");
  }

  function handleDelete(entry: AddressEntry) {
    patch((s) => ({ addresses: removeAddress(s.addresses, entry.id) }));
    notify(`Đã xóa địa chỉ tại ${entry.district || entry.city}.`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] leading-[1.25] font-bold tracking-[-0.25px] text-pe-ink sm:text-[32px] sm:leading-[1.22] lg:text-[36px]">Quản lý sổ địa chỉ</h1>
          <p className="mt-1 text-sm text-pe-muted">
            Lưu địa chỉ giao hàng thường dùng và xem chi nhánh nhận thuốc tại quầy.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="btn btn-primary min-h-10 rounded-full px-5 text-sm font-bold"
        >
          <Plus aria-hidden className="size-4" /> Thêm địa chỉ mới
        </button>
      </div>

      {/* Sổ địa chỉ nhận hàng */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-pe-ink">Địa chỉ nhận hàng ({addresses.length})</h2>
          <Badge tone="amber">{authMode === "api" ? "Lưu cục bộ" : "Dữ liệu minh họa"}</Badge>
        </div>

        {authMode === "api" && (
          <Notice>
            Backend hiện chưa có bảng sổ địa chỉ lưu trên máy chủ. Danh sách bên dưới được lưu cục bộ
            trên trình duyệt để tiện tham khảo; bạn vẫn xác nhận địa chỉ giao trực tiếp khi đặt đơn tại{" "}
            <Link href="/cart" className="link">
              Giỏ hàng &amp; Đặt thuốc
            </Link>
            .
          </Notice>
        )}

        {formOpen && (
          <Card className="border-pe-teal/40">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-pe-ink">
                  {form.id ? "Cập nhật địa chỉ" : "Thêm địa chỉ nhận hàng"}
                </h3>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="text-xs font-semibold text-pe-muted hover:text-pe-ink"
                >
                  Đóng
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Họ tên người nhận">
                  <input
                    required
                    className="field"
                    value={form.recipient}
                    onChange={(e) => setForm((f) => ({ ...f, recipient: e.target.value }))}
                  />
                </Field>
                <Field label="Số điện thoại">
                  <input
                    required
                    type="tel"
                    className="field"
                    placeholder="0900 000 000"
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  />
                </Field>
                <Field label="Tỉnh / Thành phố">
                  <input
                    required
                    className="field"
                    value={form.city}
                    onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                  />
                </Field>
                <Field label="Quận / Huyện">
                  <input
                    required
                    className="field"
                    value={form.district}
                    onChange={(e) => setForm((f) => ({ ...f, district: e.target.value }))}
                  />
                </Field>
                <Field label="Phường / Xã">
                  <input
                    className="field"
                    value={form.ward}
                    onChange={(e) => setForm((f) => ({ ...f, ward: e.target.value }))}
                  />
                </Field>
                <Field label="Địa chỉ cụ thể (số nhà, tên đường)">
                  <input
                    required
                    className="field"
                    value={form.street}
                    onChange={(e) => setForm((f) => ({ ...f, street: e.target.value }))}
                  />
                </Field>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-pe-border pt-4">
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Loại địa chỉ">
                  <span className="mr-1 text-sm font-medium text-pe-muted">Loại địa chỉ:</span>
                  {(["home", "office", "other"] as const).map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      aria-pressed={form.label === kind}
                      onClick={() => setForm((f) => ({ ...f, label: kind }))}
                      className={cx(
                        "rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors",
                        form.label === kind
                          ? "border-pe-teal bg-pe-teal text-white"
                          : "border-pe-border bg-white text-pe-ink hover:border-pe-teal",
                      )}
                    >
                      {ADDRESS_LABEL_TEXT[kind]}
                    </button>
                  ))}
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-pe-ink">
                  <input
                    type="checkbox"
                    checked={form.isDefault}
                    onChange={(e) => setForm((f) => ({ ...f, isDefault: e.target.checked }))}
                    className="size-4 rounded accent-pe-teal"
                  />
                  <span>Đặt làm địa chỉ mặc định</span>
                </label>
              </div>

              <div className="flex flex-wrap gap-3">
                <button type="submit" className="btn btn-primary rounded-full px-6 text-sm font-bold">
                  <Check aria-hidden className="size-4" /> Lưu địa chỉ
                </button>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="btn btn-outline rounded-full px-5 text-sm font-semibold"
                >
                  Hủy
                </button>
              </div>
            </form>
          </Card>
        )}

        {!addresses.length ? (
          <Empty title="Chưa có địa chỉ nào được lưu">
            <p className="text-sm text-pe-muted">
              Thêm địa chỉ nhận hàng để thuận tiện khi đặt thuốc giao tận nơi.
            </p>
            <button
              type="button"
              onClick={openAdd}
              className="btn btn-primary mt-4 rounded-full px-6 text-sm font-bold"
            >
              <Plus aria-hidden className="size-4" /> Thêm địa chỉ đầu tiên
            </button>
          </Empty>
        ) : (
          <div className="grid gap-4">
            {addresses.map((entry) => (
              <Card
                key={entry.id}
                className={cx("transition-colors", entry.isDefault && "border-pe-teal/50")}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-pe-ink">{entry.recipient}</span>
                      <span className="text-pe-border-strong">|</span>
                      <span className="text-sm text-pe-muted tabular-nums">{entry.phone}</span>
                      <Badge tone="tint">{ADDRESS_LABEL_TEXT[entry.label]}</Badge>
                      {entry.isDefault && <Badge tone="teal">Mặc định</Badge>}
                    </div>
                    <p className="flex items-start gap-1.5 text-sm text-pe-body">
                      <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-pe-teal" />
                      <span>{formatFullAddress(entry)}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!entry.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(entry.id)}
                        className="btn btn-outline min-h-9 rounded-full px-3.5 text-xs font-semibold"
                      >
                        Đặt mặc định
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(entry)}
                      className="btn btn-quiet min-h-9 rounded-full px-3 text-xs font-semibold"
                    >
                      Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(entry)}
                      aria-label={`Xóa địa chỉ của ${entry.recipient}`}
                      className="grid size-9 place-items-center rounded-full text-pe-muted transition-colors hover:bg-pe-danger-soft hover:text-pe-danger"
                    >
                      <Trash2 aria-hidden className="size-4" />
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Chi nhánh nhận thuốc tại quầy */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-pe-ink">Chi nhánh nhận thuốc tại quầy</h2>
          <Badge tone={authMode === "api" ? "teal" : "amber"}>
            {authMode === "api" ? "Kết nối API" : "Dữ liệu minh họa"}
          </Badge>
        </div>

        {authMode === "api" ? (
          loadingBranches ? (
            <Card className="py-8 text-center text-sm text-pe-muted">
              Đang tải danh sách chi nhánh từ máy chủ...
            </Card>
          ) : branches.length > 0 ? (
            <div className="grid gap-3 md:grid-cols-2">
              {branches.map((b) => (
                <Card key={b.id} className="space-y-1.5 p-4!">
                  <p className="flex items-center gap-2 font-bold text-pe-ink">
                    <Store aria-hidden className="size-4 text-pe-teal" />
                    <span>{b.name}</span>
                  </p>
                  {b.address && (
                    <p className="flex items-start gap-1.5 text-xs text-pe-muted">
                      <MapPin aria-hidden className="mt-0.5 size-3.5 shrink-0 text-pe-teal" />
                      <span>{b.address}</span>
                    </p>
                  )}
                  {b.hours && (
                    <p className="flex items-center gap-1.5 text-xs text-pe-muted">
                      <Clock aria-hidden className="size-3.5 text-pe-teal" />
                      <span>{b.hours}</span>
                    </p>
                  )}
                </Card>
              ))}
            </div>
          ) : (
            <Card className="py-6 text-center text-sm text-pe-muted">
              Chưa tải được danh sách chi nhánh từ máy chủ.
            </Card>
          )
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            {PHARMACIES.map((p) => (
              <Card key={p.id} className="flex flex-col gap-2 p-4!">
                <p className="flex items-center gap-2 font-bold text-pe-ink">
                  <Store aria-hidden className="size-4 text-pe-teal" />
                  <span>{p.name}</span>
                </p>
                <p className="flex items-start gap-1.5 text-xs text-pe-muted">
                  <MapPin aria-hidden className="mt-0.5 size-3.5 shrink-0 text-pe-teal" />
                  <span>
                    {p.address} ({p.distanceKm.toLocaleString("vi-VN")} km)
                  </span>
                </p>
                <p className="flex items-center gap-1.5 text-xs text-pe-muted">
                  <Clock aria-hidden className="size-3.5 text-pe-teal" />
                  <span>{p.hours}</span>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    dispatchBranchChange(p.id);
                    notify(`Đã chọn ${p.name} làm chi nhánh ưu tiên.`);
                  }}
                  className="btn btn-outline mt-auto min-h-9 w-full rounded-full text-xs font-semibold"
                >
                  Chọn làm chi nhánh ưu tiên
                </button>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
