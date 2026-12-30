"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ApiPrescriptionImage } from "@/components/media/api-prescription-image";
import { Badge, Card, Empty, Field, Notice, PageHeader } from "@/components/ui";
import { Check, ChevronLeft, ChevronRight, Plus, RotateCcw, ScanLine, Trash2 } from "@/components/ui/icons";
import {
  ApiError,
  apiConfirmMyPrescription,
  apiEditMyPrescription,
  apiGetMyPrescription,
  apiListMyPrescriptions,
  type ApiPrescriptionListEntry,
  type ApiPrescriptionView,
  type BackendRxStatus,
} from "@/lib/api-client";
import { newId } from "@/lib/id";
import { cx } from "@/lib/utils";

const STATUS_META: Record<BackendRxStatus, { label: string; tone: "teal" | "amber" | "danger" | "gray" }> = {
  DANG_DOC: { label: "Đang đọc", tone: "amber" },
  CHO_XAC_NHAN: { label: "Chờ bạn xác nhận", tone: "amber" },
  CHO_DUYET: { label: "Chờ dược sĩ duyệt", tone: "amber" },
  DA_DUYET: { label: "Đã duyệt", tone: "teal" },
  TU_CHOI: { label: "Từ chối", tone: "danger" },
  KHUYEN_DI_KHAM: { label: "Khuyên đi khám", tone: "danger" },
};

interface EditableRow {
  key: string;
  name: string;
  quantity: string;
  usage: string;
}

export function ApiWallet({ token }: { token: string }) {
  const [page, setPage] = useState(0);
  const [list, setList] = useState<ApiPrescriptionListEntry[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ApiPrescriptionView | null>(null);
  const [prescribedDate, setPrescribedDate] = useState("");
  const [rows, setRows] = useState<EditableRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fetchList = useCallback(
    async (targetPage: number) => {
      setLoading(true);
      setError("");
      try {
        const items = await apiListMyPrescriptions(token, targetPage);
        setList(items);
        if (!items.length) {
          setSelectedId(null);
          setDetail(null);
        }
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Không tải được danh sách đơn.");
      } finally {
        setLoading(false);
      }
    },
    [token],
  );

  const fetchDetail = useCallback(
    async (id: string) => {
      setBusy(true);
      setError("");
      setNotice("");
      try {
        const view = await apiGetMyPrescription(token, id);
        setSelectedId(id);
        setDetail(view);
        setPrescribedDate(view.prescribedDate ?? "");
        setRows(
          view.items.length
            ? view.items.map((l) => ({
                key: l.id,
                name: l.name,
                quantity: String(l.requestedQuantity ?? 1),
                usage: l.usage ?? "",
              }))
            : [{ key: newId("r"), name: "", quantity: "1", usage: "" }],
        );
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Không tải được chi tiết đơn.");
      } finally {
        setBusy(false);
      }
    },
    [token],
  );

  useEffect(() => {
    let active = true;
    apiListMyPrescriptions(token, page)
      .then((items) => {
        if (!active) return;
        setList(items);
        if (!items.length) {
          setSelectedId(null);
          setDetail(null);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : "Không tải được danh sách đơn.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, page]);

  async function saveDraft() {
    if (!detail) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiEditMyPrescription(token, detail.id, {
        version: detail.version,
        prescribedDate: prescribedDate || null,
        items: rows
          .filter((r) => r.name.trim())
          .map((r) => ({ name: r.name.trim(), quantity: Number(r.quantity), usage: r.usage.trim() })),
      });
      await fetchDetail(detail.id);
      setNotice("Đã lưu thay đổi đơn thuốc.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Chưa lưu được thay đổi.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmRx() {
    if (!detail) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiConfirmMyPrescription(token, detail.id, detail.version);
      await fetchDetail(detail.id);
      await fetchList(page);
      setNotice("Đã xác nhận và gửi sang hàng chờ dược sĩ duyệt.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Chưa xác nhận được đơn.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Ví đơn thuốc"
        desc="Xem danh sách đơn bác sĩ và phiếu tư vấn từ máy chủ, xác nhận đơn chờ và chuyển sang đặt thuốc khi đã duyệt."
      >
        <Badge tone="teal">Kết nối API</Badge>
        <Link href="/submit-prescription" className="btn btn-primary">
          <ScanLine aria-hidden className="size-5" /> Gửi đơn mới
        </Link>
      </PageHeader>

      {error && (
        <div className="mb-5">
          <Notice tone="danger" title="Có lỗi xảy ra">
            {error}
          </Notice>
        </div>
      )}
      {notice && (
        <div className="mb-5">
          <Notice tone="teal">{notice}</Notice>
        </div>
      )}

      {loading ? (
        <Card className="py-10 text-center text-pe-muted">Đang tải ví đơn thuốc...</Card>
      ) : !list.length ? (
        <Empty title="Chưa có đơn thuốc nào">
          <p>Tải ảnh đơn bác sĩ hoặc chờ dược sĩ lập phiếu tư vấn sau khi gửi tóm tắt.</p>
        </Empty>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[360px_1fr]">
          <div className="space-y-3">
            {list.map((entry) => {
              const meta = STATUS_META[entry.status];
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => void fetchDetail(entry.id)}
                  aria-pressed={selectedId === entry.id}
                  className={cx(
                    "w-full rounded-card border bg-white p-4 text-left shadow-card transition-colors",
                    selectedId === entry.id ? "border-pe-teal ring-1 ring-pe-teal" : "border-pe-border hover:border-pe-teal/60",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-pe-ink">
                      {entry.type === "PHIEU_DUOC_SI" ? "Phiếu dược sĩ" : "Đơn bác sĩ"}
                    </span>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-pe-muted">
                    Mã: {entry.id.slice(0, 8)} · v{entry.version}
                  </p>
                  <p className="mt-0.5 text-xs text-pe-muted">
                    {new Date(entry.createdAt).toLocaleString("vi-VN")}
                  </p>
                </button>
              );
            })}
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="btn btn-outline min-h-9 px-3 text-sm"
              >
                <ChevronLeft aria-hidden className="size-4" /> Trước
              </button>
              <span className="text-xs text-pe-muted tabular-nums">Trang {page + 1}</span>
              <button
                type="button"
                disabled={list.length < 24}
                onClick={() => setPage((p) => p + 1)}
                className="btn btn-outline min-h-9 px-3 text-sm"
              >
                Sau <ChevronRight aria-hidden className="size-4" />
              </button>
            </div>
          </div>

          <Card>
            {!detail ? (
              <p className="py-10 text-center text-pe-muted">Chọn một đơn ở cột bên trái để xem chi tiết.</p>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-pe-ink">
                      {detail.type === "PHIEU_DUOC_SI" ? "Phiếu tư vấn dược sĩ" : "Đơn bác sĩ"}
                    </h2>
                    <p className="mt-0.5 text-xs text-pe-muted">
                      ID: <code>{detail.id}</code> · Phiên bản v{detail.version}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={STATUS_META[detail.status].tone}>{STATUS_META[detail.status].label}</Badge>
                    <button
                      type="button"
                      onClick={() => void fetchDetail(detail.id)}
                      aria-label="Tải lại đơn"
                      className="grid size-9 place-items-center rounded-field border border-pe-border hover:bg-pe-teal-soft"
                    >
                      <RotateCcw aria-hidden className="size-4" />
                    </button>
                  </div>
                </div>

                {detail.reason && (
                  <Notice tone={detail.status === "DA_DUYET" ? "teal" : "danger"} title="Ghi chú / Lý do">
                    {detail.reason}
                  </Notice>
                )}

                {detail.hasImage && (
                  <ApiPrescriptionImage
                    token={token}
                    prescriptionId={detail.id}
                    scope="me"
                    alt="Ảnh đơn thuốc gốc"
                    className="max-h-72"
                  />
                )}

                {detail.status === "CHO_XAC_NHAN" && detail.type === "DON_BAC_SI" ? (
                  <div className="space-y-4 border-t border-pe-border pt-4">
                    <Field label="Ngày kê đơn">
                      <input
                        type="date"
                        className="field"
                        value={prescribedDate}
                        onChange={(e) => setPrescribedDate(e.target.value)}
                      />
                    </Field>
                    {rows.map((r, i) => (
                      <div key={r.key} className="grid gap-3 rounded-field border border-pe-border bg-pe-surface p-3 sm:grid-cols-[1fr_100px_auto]">
                        <input
                          className="field"
                          placeholder={`Tên thuốc ${i + 1}`}
                          value={r.name}
                          onChange={(e) =>
                            setRows((prev) => prev.map((x) => (x.key === r.key ? { ...x, name: e.target.value } : x)))
                          }
                        />
                        <input
                          type="number"
                          min={1}
                          className="field tabular-nums"
                          value={r.quantity}
                          onChange={(e) =>
                            setRows((prev) => prev.map((x) => (x.key === r.key ? { ...x, quantity: e.target.value } : x)))
                          }
                        />
                        <button
                          type="button"
                          disabled={rows.length === 1}
                          onClick={() => setRows((prev) => prev.filter((x) => x.key !== r.key))}
                          className="btn btn-outline px-3"
                        >
                          <Trash2 aria-hidden className="size-4" />
                        </button>
                        <input
                          className="field sm:col-span-3"
                          placeholder="Cách dùng"
                          value={r.usage}
                          onChange={(e) =>
                            setRows((prev) => prev.map((x) => (x.key === r.key ? { ...x, usage: e.target.value } : x)))
                          }
                        />
                      </div>
                    ))}
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => setRows((prev) => [...prev, { key: newId("r"), name: "", quantity: "1", usage: "" }])}
                        className="btn btn-outline text-sm"
                      >
                        <Plus aria-hidden className="size-4" /> Thêm dòng
                      </button>
                      <button type="button" disabled={busy} onClick={() => void saveDraft()} className="btn btn-outline text-sm">
                        Lưu nháp
                      </button>
                      <button type="button" disabled={busy} onClick={() => void confirmRx()} className="btn btn-primary text-sm">
                        <Check aria-hidden className="size-4" /> Xác nhận gửi duyệt
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4 border-t border-pe-border pt-4">
                    <p className="text-sm text-pe-muted">
                      Ngày kê: <strong className="text-pe-ink">{detail.prescribedDate ?? "Chưa ghi"}</strong>
                    </p>
                    <ul className="divide-y divide-pe-border rounded-field border border-pe-border">
                      {detail.items.map((line) => (
                        <li key={line.id} className="p-3.5 text-sm">
                          <p className="font-semibold text-pe-ink">{line.name}</p>
                          <p className="mt-0.5 text-pe-muted">
                            {line.usage || "Chưa ghi cách dùng"} · Kê: {line.requestedQuantity ?? "—"} · Đã duyệt:{" "}
                            <strong className="text-pe-teal">{line.approvedQuantity}</strong>
                          </p>
                        </li>
                      ))}
                    </ul>

                    {detail.status === "CHO_XAC_NHAN" && detail.type === "PHIEU_DUOC_SI" && (
                      <button type="button" disabled={busy} onClick={() => void confirmRx()} className="btn btn-primary">
                        <Check aria-hidden className="size-4" /> Xác nhận phiếu để gửi duyệt
                      </button>
                    )}

                    {detail.status === "DA_DUYET" && (
                      <Link href={`/cart?prescription=${encodeURIComponent(detail.id)}`} className="btn btn-primary">
                        Đặt thuốc từ đơn này
                      </Link>
                    )}
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
