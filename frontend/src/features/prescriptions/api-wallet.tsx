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
  apiReadMyPrescription,
  apiListMyPrescriptions,
  type ApiPrescriptionListEntry,
  type ApiPrescriptionView,
  type BackendRxStatus,
} from "@/lib/api-client";
import { ScheduleForm } from "@/features/reminders/reminders";
import { DraftDoseFields } from "./draft-fields";
import {
  dateInWords,
  dosageText,
  draftItems,
  emptyRow,
  isBlankRow,
  prescribedDateError,
  prescribedDateOf,
  rowErrors,
  rowFromLine,
  rowProblem,
  type DraftRow,
} from "./prescription-lines";
import { cx } from "@/lib/utils";

const rowsFromPrescription = (items: ApiPrescriptionView["items"]) =>
  items.length ? items.map(rowFromLine) : [emptyRow()];

const STATUS_META: Record<BackendRxStatus, { label: string; tone: "teal" | "amber" | "danger" | "gray" }> = {
  DANG_DOC: { label: "Đang đọc", tone: "amber" },
  CHO_XAC_NHAN: { label: "Chờ bạn xác nhận", tone: "amber" },
  CHO_DUYET: { label: "Chờ dược sĩ duyệt", tone: "amber" },
  DA_DUYET: { label: "Đã duyệt", tone: "teal" },
  TU_CHOI: { label: "Từ chối", tone: "danger" },
  KHUYEN_DI_KHAM: { label: "Khuyên đi khám", tone: "danger" },
};

const todayIso = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());

export function ApiWallet({ token }: { token: string }) {
  const [page, setPage] = useState(0);
  const [list, setList] = useState<ApiPrescriptionListEntry[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ApiPrescriptionView | null>(null);
  const [prescribedDate, setPrescribedDate] = useState("");
  const [rows, setRows] = useState<DraftRow[]>([]);
  const [dirty, setDirty] = useState(false);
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
        setPrescribedDate(prescribedDateOf(view));
        setRows(rowsFromPrescription(view.items));
        setDirty(false);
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

  async function saveDraft(): Promise<ApiPrescriptionView | null> {
    if (!detail) return null;
    const wrong = rows.findIndex((row) => !isBlankRow(row) && Object.keys(rowErrors(row)).length > 0);
    if (wrong >= 0 || rows.every(isBlankRow)) {
      setNotice("");
      setError(wrong < 0 ? "Cần ít nhất một dòng thuốc có tên và số lượng nguyên dương." : rowProblem(rows[wrong], wrong + 1));
      return null;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiEditMyPrescription(token, detail.id, {
        version: detail.version,
        prescribedDate: prescribedDate || null,
        items: draftItems(rows),
      });
      const updated = await apiGetMyPrescription(token, detail.id);
      setDetail(updated);
      setDirty(false);
      setRows(rowsFromPrescription(updated.items));
      setNotice("Đã lưu thay đổi đơn thuốc.");
      return updated;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chưa lưu được thay đổi.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function confirmRx() {
    if (!detail) return;
    if (detail.type === "DON_BAC_SI") {
      const dateError = prescribedDateError(prescribedDate, todayIso());
      if (dateError) {
        setNotice("");
        return setError(dateError);
      }
    }
    const current = detail.type === "DON_BAC_SI" && dirty ? await saveDraft() : detail;
    if (!current) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiConfirmMyPrescription(token, current.id, current.version);
      await fetchDetail(detail.id);
      await fetchList(page);
      setNotice("Đã xác nhận và gửi sang hàng chờ dược sĩ duyệt.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Chưa xác nhận được đơn.");
    } finally {
      setBusy(false);
    }
  }

  async function readImage() {
    if (!detail) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await apiReadMyPrescription(token, detail.id, detail.version);
      const view = response.prescription;
      setDetail(view);
      setPrescribedDate(prescribedDateOf(view));
      setRows(rowsFromPrescription(view.items));
      setDirty(false);
      setNotice(
        response.result === "DA_DOC"
          ? "Đã đọc ảnh đơn. Hãy so với đơn giấy và sửa dòng tô vàng nếu sai."
          : "Chưa đọc được ảnh. Bạn có thể nhập tay hoặc thử lại.",
      );
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : "Chưa đọc được ảnh đơn.");
    } finally {
      setBusy(false);
    }
  }

  function editRow(key: string, fields: Partial<DraftRow>) {
    setDirty(true);
    setRows((previous) => previous.map((row) => (row.key === key ? { ...row, ...fields } : row)));
  }

  return (
    <>
      <PageHeader
        title="Ví đơn thuốc"
        desc="Xem danh sách đơn bác sĩ và phiếu tư vấn, xác nhận đơn chờ và chuyển sang đặt thuốc khi đã duyệt."
      >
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
                    selectedId === entry.id
                      ? "border-pe-teal ring-1 ring-pe-teal"
                      : "border-pe-border hover:border-pe-teal/60",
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
                      Mã đơn: <code>{detail.id}</code> · Phiên bản v{detail.version}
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
                        onChange={(e) => {
                          setPrescribedDate(e.target.value);
                          setDirty(true);
                        }}
                      />
                      {prescribedDate && (
                        <span className="mt-1.5 block font-semibold text-pe-ink">{dateInWords(prescribedDate)}</span>
                      )}
                    </Field>
                    {detail.hasImage && !detail.items.length && (
                      <button
                        type="button"
                        className="btn btn-outline"
                        disabled={busy || dirty}
                        onClick={() => void readImage()}
                      >
                        Đọc ảnh đơn thuốc
                      </button>
                    )}
                    <p className="text-sm font-semibold text-pe-amber">
                      Hãy đếm lại số thuốc so với đơn giấy, AI có thể bỏ sót.
                    </p>
                    {rows.map((r, i) => (
                      <div
                        key={r.key}
                        className={cx(
                          "grid gap-3 rounded-field border border-pe-border p-3 sm:grid-cols-[1fr_100px_auto]",
                          r.needsReview ? "bg-pe-callout-bg" : "bg-pe-surface",
                        )}
                      >
                        <input
                          className="field"
                          placeholder={`Tên thuốc ${i + 1}`}
                          value={r.name}
                          onChange={(e) => editRow(r.key, { name: e.target.value })}
                        />
                        <input
                          type="number"
                          min={1}
                          className="field tabular-nums"
                          value={r.quantity}
                          onChange={(e) => editRow(r.key, { quantity: e.target.value })}
                        />
                        <button
                          type="button"
                          disabled={rows.length === 1}
                          onClick={() => {
                            setDirty(true);
                            setRows((prev) => prev.filter((x) => x.key !== r.key));
                          }}
                          className="btn btn-outline px-3"
                        >
                          <Trash2 aria-hidden className="size-4" />
                        </button>
                        <input
                          className="field sm:col-span-3"
                          placeholder="Cách dùng"
                          value={r.usage}
                          onChange={(e) => editRow(r.key, { usage: e.target.value })}
                        />
                        <DraftDoseFields row={r} change={(fields) => editRow(r.key, fields)} />
                      </div>
                    ))}
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setDirty(true);
                          setRows((prev) => [...prev, emptyRow()]);
                        }}
                        className="btn btn-outline text-sm"
                      >
                        <Plus aria-hidden className="size-4" /> Thêm dòng
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void saveDraft()}
                        className="btn btn-outline text-sm"
                      >
                        Lưu nháp
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void confirmRx()}
                        className="btn btn-primary text-sm"
                      >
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
                          <p className="font-semibold text-pe-ink">{line.name ?? "Chưa đọc được tên"}</p>
                          {dosageText(line) && <p className="mt-0.5 text-pe-ink">Liều dùng: {dosageText(line)}</p>}
                          <p className="mt-0.5 text-pe-muted">
                            {line.usage || "Chưa ghi cách dùng"} · Kê: {line.requestedQuantity ?? "—"} · Đã
                            duyệt: <strong className="text-pe-teal">{line.approvedQuantity}</strong>
                          </p>
                        </li>
                      ))}
                    </ul>

                    {detail.status === "CHO_XAC_NHAN" && detail.type === "PHIEU_DUOC_SI" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void confirmRx()}
                        className="btn btn-primary"
                      >
                        <Check aria-hidden className="size-4" /> Xác nhận phiếu để gửi duyệt
                      </button>
                    )}

                    {detail.status === "DA_DUYET" && (
                      <ScheduleForm key={detail.id} token={token} prescription={detail} />
                    )}
                    {detail.status === "DA_DUYET" && (
                      <Link
                        href={`/cart?prescription=${encodeURIComponent(detail.id)}`}
                        className="btn btn-primary"
                      >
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
