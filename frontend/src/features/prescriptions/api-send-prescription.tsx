"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ApiPrescriptionImage } from "@/components/media/api-prescription-image";
import { Badge, Card, Field, Notice, PageHeader } from "@/components/ui";
import { Camera, Check, FileCheck2, FileUp, Plus, RotateCcw, Trash2 } from "@/components/ui/icons";
import { cx } from "@/lib/utils";
import {
  ApiError,
  apiConfirmMyPrescription,
  apiEditMyPrescription,
  apiGetMyPrescription,
  apiReadMyPrescription,
  apiUploadPrescription,
  type ApiPrescriptionView,
} from "@/lib/api-client";
import {
  DraftDoseFields,
  draftItems,
  emptyDraftRow,
  rowsFromPrescription,
  type DraftRow,
} from "./draft-fields";

const MAX_API_UPLOAD_MB = 5;
const API_ACCEPTED_TYPES = ["image/jpeg", "image/png"];

const todayIso = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

export function ApiSendPrescription({ token }: { token: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [rx, setRx] = useState<ApiPrescriptionView | null>(null);
  const [prescribedDate, setPrescribedDate] = useState("");
  const [rows, setRows] = useState<DraftRow[]>([emptyDraftRow()]);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const activeStep = rx?.status === "CHO_DUYET" ? 3 : rx ? 2 : 1;
  const stepper = (
    <ol className="mb-6 grid gap-2 rounded-card border border-pe-border bg-white p-3 shadow-card sm:grid-cols-3">
      {[
        { step: 1, label: "Tải ảnh đơn thuốc" },
        { step: 2, label: "Nhập & đối chiếu dòng thuốc" },
        { step: 3, label: "Chờ dược sĩ duyệt" },
      ].map((item) => {
        const done = activeStep > item.step;
        const current = activeStep === item.step;
        return (
          <li
            key={item.step}
            className={cx(
              "flex items-center gap-2.5 rounded-field px-3 py-2 text-xs font-semibold sm:text-sm",
              current ? "bg-pe-teal-soft text-pe-teal" : done ? "text-pe-success" : "text-pe-muted",
            )}
          >
            <span
              className={cx(
                "grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold",
                current
                  ? "bg-pe-teal text-white"
                  : done
                    ? "bg-pe-success text-white"
                    : "bg-pe-surface text-pe-muted",
              )}
            >
              {done ? <Check aria-hidden className="size-3.5" /> : item.step}
            </span>
            <span>{item.label}</span>
          </li>
        );
      })}
    </ol>
  );

  function applyView(view: ApiPrescriptionView) {
    setRx(view);
    setPrescribedDate(view.prescribedDate ?? "");
    setRows(rowsFromPrescription(view.items));
    setDirty(false);
  }

  async function loadView(id: string) {
    const view = await apiGetMyPrescription(token, id);
    applyView(view);
    return view;
  }

  async function readImage() {
    if (!rx) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await apiReadMyPrescription(token, rx.id, rx.version);
      applyView(result.prescription);
      setNotice(
        result.result === "DA_DOC"
          ? "Đã đọc ảnh. Đối chiếu từng dòng với đơn gốc trước khi gửi."
          : "Chưa đọc được ảnh. Bạn có thể nhập tay hoặc thử lại.",
      );
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : "Chưa đọc được ảnh đơn.");
    } finally {
      setBusy(false);
    }
  }

  async function handleFileChange(file?: File) {
    if (!file) return;
    setError("");
    setNotice("");
    if (!API_ACCEPTED_TYPES.includes(file.type)) {
      return setError("Backend chỉ nhận ảnh JPEG hoặc PNG.");
    }
    if (file.size > MAX_API_UPLOAD_MB * 1024 * 1024) {
      return setError(`Ảnh vượt quá ${MAX_API_UPLOAD_MB} MB.`);
    }
    setBusy(true);
    try {
      const created = await apiUploadPrescription(token, file);
      await loadView(created.id);
      setNotice("Đã tải ảnh. Bạn có thể đọc ảnh hoặc nhập các dòng thuốc theo đơn.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Chưa tải được ảnh đơn thuốc.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function updateRow(key: string, patch: Partial<DraftRow>) {
    if (Object.keys(patch).some((key) => key !== "acknowledged")) setDirty(true);
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  async function handleSaveDraft(): Promise<ApiPrescriptionView | null> {
    if (!rx) return null;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiEditMyPrescription(token, rx.id, {
        version: rx.version,
        prescribedDate: prescribedDate || null,
        items: draftItems(rows),
      });
      const fresh = await loadView(rx.id);
      setNotice("Đã lưu bản nháp đơn thuốc.");
      return fresh;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chưa lưu được bản nháp.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirm() {
    if (!rx) return;
    if (rows.some((row) => row.needsReview && !row.acknowledged)) {
      setError("Đối chiếu các dòng được đánh dấu với đơn gốc trước khi xác nhận.");
      return;
    }
    let current = rx;
    if (dirty || current.items.length === 0) {
      const saved = await handleSaveDraft();
      if (!saved) return;
      current = saved;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiConfirmMyPrescription(token, current.id, current.version);
      await loadView(current.id);
      setNotice("Đã xác nhận và chuyển đơn sang hàng chờ dược sĩ duyệt.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Chưa xác nhận được đơn.");
    } finally {
      setBusy(false);
    }
  }

  if (rx && rx.status === "CHO_DUYET") {
    return (
      <Card className="mx-auto max-w-2xl py-12 text-center">
        <FileCheck2 aria-hidden className="mx-auto size-14 text-pe-teal" />
        <h1 className="mt-4 text-[28px] leading-[1.25] font-bold tracking-[-0.25px] text-pe-ink sm:text-[32px] sm:leading-[1.22] lg:text-[36px]">
          Đã gửi đơn cho dược sĩ
        </h1>
        <p className="mx-auto mt-3 max-w-md text-pe-muted">
          Mã đơn: <strong className="text-pe-ink">{rx.id.slice(0, 8)}</strong> · Trạng thái:{" "}
          <strong>Chờ duyệt</strong>. Thuốc kê đơn chỉ đặt được sau khi dược sĩ duyệt.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/prescriptions" className="btn btn-teal">
            Xem ví đơn thuốc
          </Link>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => {
              setRx(null);
              setRows([emptyDraftRow()]);
              setNotice("");
              setError("");
            }}
          >
            Gửi đơn khác
          </button>
        </div>
      </Card>
    );
  }

  return (
    <>
      <PageHeader
        title="Gửi đơn thuốc"
        desc="Tải ảnh JPEG hoặc PNG tối đa 5 MB, kiểm tra các dòng thuốc rồi xác nhận gửi dược sĩ."
      >
        <Badge tone="teal">Kết nối API</Badge>
      </PageHeader>
      {stepper}

      {error && (
        <div className="mb-5">
          <Notice tone="danger" title="Không thể thực hiện">
            <p className="text-sm">{error}</p>
            {rx && (
              <button
                type="button"
                className="btn btn-outline mt-3 min-h-9 text-sm"
                onClick={() => void loadView(rx.id)}
              >
                <RotateCcw aria-hidden className="size-4" /> Tải lại phiên bản mới nhất
              </button>
            )}
          </Notice>
        </div>
      )}
      {notice && (
        <div className="mb-5">
          <Notice tone="teal">{notice}</Notice>
        </div>
      )}

      {!rx ? (
        <div className="grid items-start gap-6 lg:grid-cols-[1.25fr_1fr]">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void handleFileChange(e.dataTransfer.files?.[0]);
            }}
            className={cx(
              "rounded-card border-2 border-dashed p-8 text-center transition-colors sm:p-10",
              dragging ? "border-pe-teal bg-pe-teal-soft/70" : "border-pe-teal/45 bg-pe-teal-soft/25",
            )}
          >
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-white text-pe-teal shadow-card">
              <FileUp aria-hidden className="size-7" />
            </span>
            <h2 className="mt-4 text-xl font-bold text-pe-ink">Kéo thả hoặc chọn ảnh đơn thuốc</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-pe-muted">
              Hỗ trợ ảnh <strong>JPEG</strong> hoặc <strong>PNG</strong> tối đa {MAX_API_UPLOAD_MB} MB. Ảnh
              lưu riêng tư — chỉ chủ đơn và dược sĩ phụ trách mới xem được.
            </p>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png"
              className="sr-only"
              onChange={(e) => void handleFileChange(e.target.files?.[0])}
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              className="btn btn-primary mt-6 h-11 rounded-full px-6"
            >
              <Camera aria-hidden className="size-5" />
              {busy ? "Đang tải ảnh lên..." : "Chọn ảnh từ thiết bị"}
            </button>
          </div>

          <Card className="space-y-4">
            <h2 className="text-lg font-bold text-pe-ink">Hướng dẫn chụp đơn rõ nét</h2>
            <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-pe-muted">
              <li>Đặt đơn trên mặt phẳng đủ sáng, tránh bóng tay hoặc chói đèn.</li>
              <li>Chụp trọn tên bác sĩ, cơ sở khám, ngày kê và toàn bộ dòng thuốc.</li>
              <li>Hiện chưa chạy OCR tự động — sau khi tải ảnh, bạn nhập tay các dòng thuốc.</li>
              <li>Thuốc kê đơn cần đơn bác sĩ còn hạn 5 ngày và nhận tại nhà thuốc.</li>
            </ul>
            <div className="border-t border-pe-border pt-3">
              <Link href="/prescriptions" className="text-sm font-semibold text-pe-teal hover:underline">
                Xem lại đơn đã gửi trong Ví đơn thuốc &rarr;
              </Link>
            </div>
          </Card>
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.3fr]">
          <Card>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-pe-ink">Ảnh đơn gốc</h2>
              <Badge tone="amber">v{rx.version}</Badge>
            </div>
            {rx.hasImage ? (
              <ApiPrescriptionImage
                token={token}
                prescriptionId={rx.id}
                scope="me"
                alt="Ảnh đơn thuốc đã tải lên"
                className="aspect-[4/3]"
              />
            ) : (
              <p className="text-sm text-pe-muted">Đơn này không có ảnh đính kèm.</p>
            )}
            <p className="mt-3 text-xs text-pe-muted">
              Mã đơn: <code>{rx.id}</code>
            </p>
          </Card>

          <Card className="space-y-5">
            {rx.hasImage && !rx.items.length && (
              <button
                type="button"
                className="btn btn-outline"
                disabled={busy || dirty}
                onClick={() => void readImage()}
              >
                Đọc ảnh đơn thuốc
              </button>
            )}
            <Field
              label="Ngày kê trên đơn"
              hint="Bắt buộc trước khi dược sĩ duyệt đơn bác sĩ (không quá hôm nay)."
            >
              <input
                type="date"
                max={todayIso()}
                className="field"
                value={prescribedDate}
                onChange={(e) => {
                  setPrescribedDate(e.target.value);
                  setDirty(true);
                }}
              />
            </Field>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-pe-ink">Các dòng thuốc trên đơn</h2>
                <button
                  type="button"
                  onClick={() => {
                    setDirty(true);
                    setRows((prev) => [...prev, emptyDraftRow()]);
                  }}
                  className="btn btn-outline min-h-9 px-3 text-sm"
                >
                  <Plus aria-hidden className="size-4" /> Thêm dòng
                </button>
              </div>

              {rows.map((row, idx) => (
                <div
                  key={row.key}
                  className="grid gap-3 rounded-field border border-pe-border bg-pe-surface p-3.5 sm:grid-cols-[1fr_110px_auto]"
                >
                  <Field label={`Tên thuốc (dòng ${idx + 1})`}>
                    <input
                      type="text"
                      maxLength={255}
                      className="field"
                      placeholder="Ví dụ: Paracetamol 500 mg"
                      value={row.name}
                      onChange={(e) => updateRow(row.key, { name: e.target.value })}
                    />
                  </Field>
                  <Field label="Số lượng">
                    <input
                      type="number"
                      min={1}
                      step={1}
                      className="field tabular-nums"
                      value={row.quantity}
                      onChange={(e) => updateRow(row.key, { quantity: e.target.value })}
                    />
                  </Field>
                  <div className="flex items-end">
                    <button
                      type="button"
                      disabled={rows.length === 1}
                      aria-label={`Xóa dòng ${idx + 1}`}
                      onClick={() => {
                        setDirty(true);
                        setRows((prev) => prev.filter((r) => r.key !== row.key));
                      }}
                      className="btn btn-outline min-h-11 px-3"
                    >
                      <Trash2 aria-hidden className="size-4" />
                    </button>
                  </div>
                  <Field label="Cách dùng ghi trên đơn" className="sm:col-span-3">
                    <input
                      type="text"
                      maxLength={500}
                      className="field"
                      placeholder="Chép nguyên văn theo đơn của bác sĩ"
                      value={row.usage}
                      onChange={(e) => updateRow(row.key, { usage: e.target.value })}
                    />
                  </Field>
                  <DraftDoseFields row={row} change={(fields) => updateRow(row.key, fields)} />
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 border-t border-pe-border pt-4">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSaveDraft()}
                className="btn btn-outline"
              >
                Lưu bản nháp
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleConfirm()}
                className="btn btn-primary"
              >
                <Check aria-hidden className="size-5" />
                {busy ? "Đang gửi..." : "Xác nhận gửi dược sĩ"}
              </button>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
