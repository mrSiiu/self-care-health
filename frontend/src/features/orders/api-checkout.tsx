"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { SafeImage } from "@/components/media/safe-image";
import { Badge, Card, Empty, Field, Notice } from "@/components/ui";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileCheck2,
  MapPin,
  Minus,
  Package,
  Plus,
  RotateCcw,
  ShieldCheck,
  Store,
} from "@/components/ui/icons";
import { packshotForMedicine } from "@/features/medicines/packshot";
import {
  ApiError,
  apiCreateOrder,
  apiGetMyPrescription,
  apiListBranches,
  apiListMyPrescriptions,
  type ApiBranch,
  type ApiOrderView,
  type ApiPrescriptionListEntry,
  type ApiPrescriptionView,
  type BackendPayment,
  type BackendReceipt,
} from "@/lib/api-client";
import { cx, money } from "@/lib/utils";

function makeUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function ApiCheckoutSteps({ stage }: { stage: 1 | 2 | 3 }) {
  const steps: { id: 1 | 2 | 3; label: string }[] = [
    { id: 1, label: "Chọn đơn đã duyệt" },
    { id: 2, label: "Chi nhánh & thanh toán" },
    { id: 3, label: "Hoàn tất" },
  ];
  return (
    <ol className="grid gap-2 rounded-card border border-pe-border bg-white p-3 shadow-card sm:grid-cols-3">
      {steps.map((s) => {
        const done = stage > s.id;
        const active = stage === s.id;
        return (
          <li
            key={s.id}
            className={cx(
              "flex items-center gap-2.5 rounded-field px-3 py-2 text-xs font-semibold sm:text-sm",
              active
                ? "bg-pe-teal-soft text-pe-teal"
                : done
                  ? "bg-pe-surface text-pe-teal-dark"
                  : "text-pe-muted",
            )}
          >
            <span
              className={cx(
                "grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold",
                active || done
                  ? "bg-pe-teal text-white"
                  : "border border-pe-border bg-pe-surface text-pe-muted",
              )}
            >
              {done ? <Check aria-hidden className="size-3.5" /> : s.id}
            </span>
            <span>{s.label}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function ApiCheckout({
  token,
  initialPrescriptionId = "",
}: {
  token: string;
  initialPrescriptionId?: string;
}) {
  const [approvedList, setApprovedList] = useState<ApiPrescriptionListEntry[]>([]);
  const [branches, setBranches] = useState<ApiBranch[]>([]);
  const [selectedRxId, setSelectedRxId] = useState(initialPrescriptionId);
  const [rxDetail, setRxDetail] = useState<ApiPrescriptionView | null>(null);
  const [branchId, setBranchId] = useState("");
  const [receipt, setReceipt] = useState<BackendReceipt>("TAI_QUAY");
  const [payment, setPayment] = useState<BackendPayment>("TAI_QUAY");
  const [address, setAddress] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [orderResult, setOrderResult] = useState<ApiOrderView | null>(null);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Khóa chống đặt trùng giữ nguyên nếu cùng một payload được gửi lại
  const idemRef = useRef<{ signature: string; key: string } | null>(null);

  const loadMeta = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [rxList, brList] = await Promise.all([apiListMyPrescriptions(token, 0), apiListBranches()]);
      const approved = rxList.filter((r) => r.status === "DA_DUYET");
      setApprovedList(approved);
      setBranches(brList);
      setBranchId((prev) => prev || brList[0]?.id || "");
      setSelectedRxId((prev) => {
        if (prev && approved.some((x) => x.id === prev)) return prev;
        return approved[0]?.id ?? "";
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không tải được dữ liệu đặt thuốc.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    let active = true;
    Promise.all([apiListMyPrescriptions(token, 0), apiListBranches()])
      .then(([rxList, brList]) => {
        if (!active) return;
        const approved = rxList.filter((r) => r.status === "DA_DUYET");
        setApprovedList(approved);
        setBranches(brList);
        setBranchId((prev) => prev || brList[0]?.id || "");
        setSelectedRxId((prev) => {
          if (prev && approved.some((x) => x.id === prev)) return prev;
          return approved[0]?.id ?? "";
        });
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : "Không tải được dữ liệu đặt thuốc.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    if (!selectedRxId) return;
    let active = true;
    apiGetMyPrescription(token, selectedRxId)
      .then((view) => {
        if (!active) return;
        setRxDetail(view);
        const initQty: Record<string, number> = {};
        for (const line of view.items) {
          if (line.approvedQuantity > 0 && line.medicineId) {
            initQty[line.id] = line.approvedQuantity;
          }
        }
        setQuantities(initQty);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setRxDetail(null);
        setError(err instanceof Error ? err.message : "Không tải được chi tiết đơn đã duyệt.");
      });
    return () => {
      active = false;
    };
  }, [token, selectedRxId]);

  const totalSelectedUnits = Object.values(quantities).reduce((sum, q) => sum + (q > 0 ? q : 0), 0);
  const lineNameById = new Map((rxDetail?.items ?? []).map((l) => [l.id, l.name]));

  async function submitOrder() {
    if (!rxDetail || !branchId) return;
    const items = Object.entries(quantities)
      .filter(([, qty]) => qty > 0)
      .map(([lineId, quantity]) => ({ lineId, quantity }));
    if (!items.length) {
      return setError("Chọn ít nhất một dòng thuốc có số lượng lớn hơn 0.");
    }
    if (receipt === "GIAO_HANG" && !address.trim()) {
      return setError("Vui lòng nhập địa chỉ giao hàng.");
    }

    const payload = {
      prescriptionId: rxDetail.id,
      branchId,
      receipt,
      payment,
      ...(receipt === "GIAO_HANG" ? { address: address.trim() } : {}),
      items,
    };
    const signature = JSON.stringify(payload);
    if (!idemRef.current || idemRef.current.signature !== signature) {
      idemRef.current = { signature, key: makeUuid() };
    }

    setBusy(true);
    setError("");
    try {
      const created = await apiCreateOrder(token, idemRef.current.key, payload);
      setOrderResult(created);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Chưa đặt được đơn thuốc.");
    } finally {
      setBusy(false);
    }
  }

  if (orderResult) {
    const steps =
      orderResult.receipt === "GIAO_HANG"
        ? ["Mới", "Đang chuẩn bị", "Đang giao", "Hoàn tất"]
        : ["Mới", "Đang chuẩn bị", "Sẵn sàng", "Hoàn tất"];
    const stepIdx =
      orderResult.status === "HOAN_TAT"
        ? 3
        : orderResult.status === "SAN_SANG" || orderResult.status === "DANG_GIAO"
          ? 2
          : orderResult.status === "DANG_CHUAN_BI"
            ? 1
            : 0;
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-pe-ink sm:text-3xl">Xác nhận đặt thuốc</h1>
          <Badge tone="teal">Kết nối API</Badge>
        </div>

        <ApiCheckoutSteps stage={3} />

        <Card className="mx-auto max-w-3xl space-y-6 p-6 sm:p-8">
          <div className="flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-full bg-pe-teal-soft text-pe-teal">
              <CheckCircle2 aria-hidden className="size-8" />
            </span>
            <div>
              <h2 className="text-2xl font-bold text-pe-ink">Đã ghi nhận đơn đặt thuốc</h2>
              <p className="text-sm text-pe-muted">
                Mã đơn: <code>{orderResult.id}</code> · Trạng thái:{" "}
                <strong>{orderResult.status}</strong>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 rounded-xl border border-pe-border bg-pe-surface/60 px-4 py-3 text-center text-[11px]">
            {steps.map((label, idx) => (
              <div key={label} className="flex flex-col items-center gap-1">
                <span
                  className={cx(
                    "grid size-5 place-items-center rounded-full font-bold",
                    idx <= stepIdx
                      ? "bg-pe-teal text-white"
                      : "border border-pe-border bg-white text-pe-muted",
                  )}
                >
                  {idx <= stepIdx ? <Check aria-hidden className="size-3" /> : idx + 1}
                </span>
                <span className={idx <= stepIdx ? "font-semibold text-pe-teal-dark" : "text-pe-muted"}>
                  {label}
                </span>
              </div>
            ))}
          </div>

          <div className="overflow-hidden rounded-xl border border-pe-border">
            <div className="bg-pe-surface px-4 py-2.5 text-xs font-bold tracking-wider text-pe-muted uppercase">
              Chi tiết dòng thuốc
            </div>
            <ul className="divide-y divide-pe-border px-4 text-sm">
              {orderResult.items.map((line) => (
                <li key={line.lineId} className="flex items-center justify-between gap-4 py-3">
                  <div>
                    <p className="font-semibold text-pe-ink">
                      {lineNameById.get(line.lineId) ?? `Dòng ${line.lineId.slice(0, 8)}`}
                    </p>
                    <p className="text-xs text-pe-muted tabular-nums">
                      {line.quantity} × {money(Number(line.unitPrice))}
                    </p>
                  </div>
                  <strong className="text-pe-ink tabular-nums">
                    {money(line.quantity * Number(line.unitPrice))}
                  </strong>
                </li>
              ))}
            </ul>
          </div>

          <dl className="divide-y divide-pe-border rounded-xl border border-pe-border text-sm">
            <div className="flex justify-between gap-4 px-4 py-3">
              <dt className="text-pe-muted">Hình thức nhận</dt>
              <dd className="font-semibold text-pe-ink">
                {orderResult.receipt === "TAI_QUAY" ? "Nhận tại quầy" : "Giao hàng"}
              </dd>
            </div>
            <div className="flex justify-between gap-4 px-4 py-3">
              <dt className="text-pe-muted">Phương thức thanh toán</dt>
              <dd className="font-semibold text-pe-ink">
                {orderResult.payment === "TAI_QUAY"
                  ? "Thanh toán tại quầy"
                  : "ONLINE (chưa có cổng thu tiền)"}
              </dd>
            </div>
            {orderResult.address && (
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-pe-muted">Địa chỉ giao</dt>
                <dd className="text-right font-medium text-pe-ink">{orderResult.address}</dd>
              </div>
            )}
            <div className="flex items-baseline justify-between gap-4 bg-pe-teal-soft/60 px-4 py-3.5">
              <dt className="font-bold text-pe-teal-dark">Tổng tiền (backend tính)</dt>
              <dd className="text-2xl font-extrabold text-pe-teal tabular-nums">
                {money(Number(orderResult.total))}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/don-cua-toi"
              className="btn btn-primary h-11 rounded-full px-6 text-sm font-bold"
            >
              Xem đơn của tôi <ArrowRight aria-hidden className="size-4" />
            </Link>
            <button
              type="button"
              className="btn btn-outline h-11 rounded-full px-5 text-sm font-bold"
              onClick={() => {
                setOrderResult(null);
                idemRef.current = null;
              }}
            >
              Đặt thêm đơn khác
            </button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <nav aria-label="Đường dẫn trang" className="mb-1.5 flex items-center gap-1.5 text-sm text-pe-muted">
            <Link href="/" className="hover:text-pe-teal">
              Trang chủ
            </Link>
            <ChevronRight aria-hidden className="size-3.5 text-pe-subtle" />
            <span className="font-semibold text-pe-teal">Giỏ hàng &amp; Đặt thuốc</span>
          </nav>
          <h1 className="text-2xl font-bold text-pe-ink sm:text-3xl">Đặt thuốc từ đơn đã duyệt</h1>
        </div>
        <Badge tone="teal">Kết nối API</Badge>
      </div>

      <ApiCheckoutSteps stage={approvedList.length > 0 ? 2 : 1} />

      {error && (
        <Notice tone="danger" title="Chưa đặt được đơn">
          {error}
        </Notice>
      )}

      {loading ? (
        <Card className="py-10 text-center text-pe-muted">Đang tải đơn đã duyệt và chi nhánh...</Card>
      ) : !approvedList.length ? (
        <Empty title="Chưa có đơn nào đã được dược sĩ duyệt">
          <p>Mọi lượt đặt thuốc đều phải trỏ về một đơn bác sĩ hoặc phiếu tư vấn đã duyệt (luật L1).</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Link href="/gui-don" className="btn btn-primary rounded-full px-6">
              Gửi đơn thuốc
            </Link>
            <Link href="/vi-don" className="btn btn-outline rounded-full px-5">
              Xem ví đơn thuốc
            </Link>
          </div>
        </Empty>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-5 min-w-0">
            {/* 1. Chọn đơn đã duyệt dạng thẻ */}
            <Card className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-pe-ink">1. Chọn đơn thuốc đã duyệt</h2>
                  <p className="text-xs text-pe-muted">
                    Mỗi đơn đặt hàng trỏ về đúng một đơn bác sĩ hoặc phiếu dược sĩ đã duyệt.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Tải lại danh sách"
                  onClick={() => void loadMeta()}
                  className="grid size-9 shrink-0 place-items-center rounded-full border border-pe-border hover:bg-pe-teal-soft"
                >
                  <RotateCcw aria-hidden className="size-4" />
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {approvedList.map((r) => {
                  const active = selectedRxId === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedRxId(r.id)}
                      className={cx(
                        "relative flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all",
                        active
                          ? "border-2 border-pe-teal bg-pe-teal-soft/45"
                          : "border-pe-border bg-white hover:border-pe-teal/50",
                      )}
                    >
                      {active && (
                        <span
                          aria-hidden
                          className="absolute top-0 right-0 grid size-5 place-items-center rounded-tr-[10px] rounded-bl-lg bg-pe-teal text-white"
                        >
                          <Check className="size-3" />
                        </span>
                      )}
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-pe-teal-soft text-pe-teal">
                        <FileCheck2 aria-hidden className="size-4.5" />
                      </span>
                      <span className="min-w-0 pr-5">
                        <span className="block text-sm font-bold text-pe-ink">
                          {r.type === "PHIEU_DUOC_SI" ? "Phiếu dược sĩ" : "Đơn bác sĩ"} ·{" "}
                          {r.id.slice(0, 8)}
                        </span>
                        <span className="mt-0.5 block text-xs text-pe-muted">
                          Phiên bản v{r.version} · {new Date(r.createdAt).toLocaleDateString("vi-VN")}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </Card>

            {/* 2. Danh sách dòng thuốc kèm ảnh thật */}
            {rxDetail && (
              <Card className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-pe-ink">2. Dòng thuốc được phép đặt</h2>
                  <span className="text-xs text-pe-muted">
                    Ngày kê: <strong>{rxDetail.prescribedDate ?? "Không ghi"}</strong>
                  </span>
                </div>
                <ul className="divide-y divide-pe-border overflow-hidden rounded-xl border border-pe-border">
                  {rxDetail.items.map((line) => {
                    const eligible = line.approvedQuantity > 0 && !!line.medicineId;
                    const currentQty = quantities[line.id] ?? 0;
                    return (
                      <li key={line.id} className="flex flex-wrap items-center gap-4 p-4 text-sm">
                        <div className="size-16 shrink-0 overflow-hidden rounded-xl border border-pe-border/70 bg-pe-surface">
                          <SafeImage
                            src={packshotForMedicine(
                              rxDetail.type === "DON_BAC_SI" ? "Thuốc kê đơn" : null,
                              rxDetail.type === "DON_BAC_SI",
                              line.name,
                            )}
                            alt={line.name}
                            bleed
                            className="h-full w-full"
                            imgClassName="object-cover"
                            sizes="64px"
                          />
                        </div>
                        <div className="min-w-0 flex-1 basis-44">
                          <p className="font-bold text-pe-ink">{line.name}</p>
                          <p className="mt-0.5 text-xs text-pe-muted">
                            {line.usage || "Dùng theo đơn bác sĩ"}
                          </p>
                          <span className="mt-1.5 inline-block rounded bg-pe-teal-soft px-2 py-0.5 text-[11px] font-semibold text-pe-teal">
                            Duyệt tối đa: {line.approvedQuantity}
                          </span>
                        </div>
                        {eligible ? (
                          <div className="inline-flex items-center rounded-full border border-pe-border-strong bg-white">
                            <button
                              type="button"
                              aria-label={`Bớt ${line.name}`}
                              disabled={currentQty <= 0}
                              onClick={() =>
                                setQuantities((prev) => ({
                                  ...prev,
                                  [line.id]: Math.max(0, currentQty - 1),
                                }))
                              }
                              className="grid size-9 place-items-center rounded-l-full text-pe-ink hover:bg-pe-teal-soft disabled:opacity-35"
                            >
                              <Minus aria-hidden className="size-3.5" />
                            </button>
                            <span className="w-9 text-center text-sm font-bold text-pe-ink tabular-nums">
                              {currentQty}
                            </span>
                            <button
                              type="button"
                              aria-label={`Thêm ${line.name}`}
                              disabled={currentQty >= line.approvedQuantity}
                              onClick={() =>
                                setQuantities((prev) => ({
                                  ...prev,
                                  [line.id]: Math.min(line.approvedQuantity, currentQty + 1),
                                }))
                              }
                              className="grid size-9 place-items-center rounded-r-full text-pe-ink hover:bg-pe-teal-soft disabled:opacity-35"
                            >
                              <Plus aria-hidden className="size-3.5" />
                            </button>
                          </div>
                        ) : (
                          <Badge tone="gray">Không khả dụng</Badge>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </Card>
            )}

            {/* 3. Chọn chi nhánh dạng thẻ */}
            <Card className="space-y-4">
              <h2 className="text-base font-bold text-pe-ink">3. Chọn chi nhánh giữ / xuất kho</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {branches.map((b) => {
                  const active = branchId === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setBranchId(b.id)}
                      className={cx(
                        "relative flex flex-col gap-1 rounded-xl border p-3.5 text-left transition-all",
                        active
                          ? "border-2 border-pe-teal bg-pe-teal-soft/45"
                          : "border-pe-border bg-white hover:border-pe-teal/50",
                      )}
                    >
                      {active && (
                        <span
                          aria-hidden
                          className="absolute top-0 right-0 grid size-5 place-items-center rounded-tr-[10px] rounded-bl-lg bg-pe-teal text-white"
                        >
                          <Check className="size-3" />
                        </span>
                      )}
                      <span className="pr-5 text-sm font-bold text-pe-ink">{b.name}</span>
                      {b.address && (
                        <span className="flex items-start gap-1.5 text-xs text-pe-muted">
                          <MapPin aria-hidden className="mt-0.5 size-3.5 shrink-0 text-pe-teal" />
                          <span>{b.address}</span>
                        </span>
                      )}
                      {b.hours && (
                        <span className="flex items-center gap-1.5 text-xs text-pe-muted">
                          <Clock aria-hidden className="size-3.5 shrink-0 text-pe-teal" />
                          <span>{b.hours}</span>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </Card>
          </div>

          <aside className="space-y-4 rounded-card border border-pe-border bg-white p-5 shadow-elevated lg:sticky lg:top-32">
            <h2 className="border-b border-pe-border pb-3 text-base font-bold text-pe-ink">
              Hình thức nhận &amp; thanh toán
            </h2>

            {/* Nút chọn cách nhận dạng thẻ */}
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["TAI_QUAY", "Nhận tại quầy", Store],
                  ["GIAO_HANG", "Giao tận nơi", Package],
                ] as const
              ).map(([val, label, Icon]) => {
                const active = receipt === val;
                return (
                  <button
                    key={val}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setReceipt(val)}
                    className={cx(
                      "flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-bold transition-colors",
                      active
                        ? "border-2 border-pe-teal bg-pe-teal-soft/50 text-pe-teal"
                        : "border-pe-border bg-white text-pe-ink hover:border-pe-teal/50",
                    )}
                  >
                    <Icon aria-hidden className="size-4.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {receipt === "GIAO_HANG" && (
              <Field label="Địa chỉ giao hàng">
                <input
                  className="field"
                  maxLength={255}
                  placeholder="Số nhà, đường, phường/xã..."
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </Field>
            )}

            {/* Chọn thanh toán dạng thẻ radio */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-pe-ink">Phương thức thanh toán</p>
              {(
                [
                  {
                    val: "TAI_QUAY" as const,
                    title: "Thanh toán tại quầy (TAI_QUAY)",
                    desc: "Nhận và trả tiền trực tiếp tại nhà thuốc.",
                  },
                  {
                    val: "ONLINE" as const,
                    title: "ONLINE (bản ghi yêu cầu)",
                    desc: "Chưa có cổng thu tiền trong backend hiện tại.",
                  },
                ]
              ).map((opt) => {
                const active = payment === opt.val;
                return (
                  <button
                    key={opt.val}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPayment(opt.val)}
                    className={cx(
                      "flex w-full items-start gap-2.5 rounded-xl border p-3 text-left transition-colors",
                      active
                        ? "border-2 border-pe-teal bg-pe-teal-soft/45"
                        : "border-pe-border bg-white hover:border-pe-teal/50",
                    )}
                  >
                    <span
                      className={cx(
                        "mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border",
                        active
                          ? "border-pe-teal bg-pe-teal text-white"
                          : "border-pe-border-strong bg-white",
                      )}
                    >
                      {active && <Check aria-hidden className="size-2.5" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-bold text-pe-ink">{opt.title}</span>
                      <span className="block text-[11px] text-pe-muted">{opt.desc}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2 border-t border-pe-border pt-3 text-sm">
              <div className="flex justify-between text-pe-muted">
                <span>Tổng số lượng chọn</span>
                <strong className="text-pe-ink tabular-nums">{totalSelectedUnits}</strong>
              </div>
              <div className="flex justify-between text-pe-muted">
                <span>Giá &amp; tổng tiền</span>
                <span className="text-xs font-semibold text-pe-teal">Backend tính khi xác nhận</span>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl bg-pe-amber-soft/70 p-3 text-xs text-pe-amber">
              <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>
                Thuốc kê đơn cần đơn bác sĩ còn hạn 5 ngày và chỉ nhận &amp; trả tại quầy (luật L2).
              </span>
            </div>

            <button
              type="button"
              disabled={busy || !rxDetail || !branchId}
              onClick={() => void submitOrder()}
              className="btn btn-primary h-12 w-full justify-center rounded-full text-[15px] font-bold"
            >
              {busy ? "Đang xác nhận đơn..." : "Xác nhận đặt thuốc"}
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
