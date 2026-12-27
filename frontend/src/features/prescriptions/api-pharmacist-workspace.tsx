"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiPrescriptionImage } from "@/components/media/api-prescription-image";
import { Badge, Card, Empty, Field, Notice, PageHeader, RxBadge } from "@/components/ui";
import { Check, MessageSquareWarning, Plus, RotateCcw, Search, Trash2 } from "@/components/ui/icons";
import {
  ApiError,
  apiClaimPharmacistConsultation,
  apiClaimPharmacistPrescription,
  apiDecidePharmacistPrescription,
  apiIssueConsultationPrescription,
  apiListMedicines,
  apiListPharmacistConsultations,
  apiListPharmacistQueue,
  type ApiConsultation,
  type ApiConsultationView,
  type ApiMedicine,
  type ApiPharmacistQueueEntry,
  type ApiPrescriptionView,
  type BackendDecisionStatus,
} from "@/lib/api-client";
import { cx, money } from "@/lib/utils";

interface ReviewLineState {
  lineId: string;
  medicineId: string;
  medicineLabel: string;
  quantity: string;
}

interface OtcLineState {
  medicineId: string;
  medicineName: string;
  quantity: string;
  usage: string;
}

export function ApiPharmacistWorkspace({ token }: { token: string }) {
  const [tab, setTab] = useState<"rx" | "consultations">("rx");
  const [queue, setQueue] = useState<ApiPharmacistQueueEntry[]>([]);
  const [claimed, setClaimed] = useState<ApiPrescriptionView | null>(null);
  const [reviewLines, setReviewLines] = useState<Record<string, ReviewLineState>>({});
  const [reason, setReason] = useState("");
  const [medSearch, setMedSearch] = useState("");
  const [medResults, setMedResults] = useState<ApiMedicine[]>([]);
  const [activeLineId, setActiveLineId] = useState<string | null>(null);

  const [consultations, setConsultations] = useState<ApiConsultation[]>([]);
  const [claimedConsult, setClaimedConsult] = useState<ApiConsultationView | null>(null);
  const [otcQuery, setOtcQuery] = useState("");
  const [otcResults, setOtcResults] = useState<ApiMedicine[]>([]);
  const [otcLines, setOtcLines] = useState<OtcLineState[]>([]);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refreshQueue = useCallback(async () => {
    setError("");
    try {
      const [rxItems, consultItems] = await Promise.all([
        apiListPharmacistQueue(token),
        apiListPharmacistConsultations(token),
      ]);
      setQueue(rxItems);
      setConsultations(consultItems);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không tải được hàng chờ dược sĩ.");
    }
  }, [token]);

  useEffect(() => {
    let active = true;
    Promise.all([apiListPharmacistQueue(token), apiListPharmacistConsultations(token)])
      .then(([rxItems, consultItems]) => {
        if (!active) return;
        setQueue(rxItems);
        setConsultations(consultItems);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : "Không tải được hàng chờ dược sĩ.");
      });
    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    if (!medSearch.trim() || !activeLineId) return;
    const t = setTimeout(() => {
      apiListMedicines({ q: medSearch.trim() })
        .then((page) => setMedResults(page.items))
        .catch(() => setMedResults([]));
    }, 200);
    return () => clearTimeout(t);
  }, [medSearch, activeLineId]);

  useEffect(() => {
    if (!otcQuery.trim()) return;
    const t = setTimeout(() => {
      apiListMedicines({ q: otcQuery.trim(), prescription: false })
        .then((page) => setOtcResults(page.items))
        .catch(() => setOtcResults([]));
    }, 200);
    return () => clearTimeout(t);
  }, [otcQuery]);

  async function claimRx(id: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const view = await apiClaimPharmacistPrescription(token, id);
      setClaimed(view);
      setReason("");
      const init: Record<string, ReviewLineState> = {};
      for (const l of view.items) {
        init[l.id] = {
          lineId: l.id,
          medicineId: l.medicineId ?? "",
          medicineLabel: l.medicineId ? l.name : "",
          quantity: String(l.requestedQuantity ?? 0),
        };
      }
      setReviewLines(init);
      setActiveLineId(view.items[0]?.id ?? null);
      setNotice("Đã nhận duyệt đơn (khóa giữ 15 phút).");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không nhận được đơn.");
    } finally {
      setBusy(false);
    }
  }

  async function decide(status: BackendDecisionStatus) {
    if (!claimed) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (status === "DA_DUYET") {
        const items = Object.values(reviewLines).map((l) => ({
          lineId: l.lineId,
          medicineId: l.medicineId || null,
          quantity: Number(l.quantity),
        }));
        await apiDecidePharmacistPrescription(token, claimed.id, {
          version: claimed.version,
          status,
          items,
        });
      } else {
        if (!reason.trim()) {
          setBusy(false);
          return setError("Cần nhập lý do khi từ chối hoặc khuyên đi khám.");
        }
        await apiDecidePharmacistPrescription(token, claimed.id, {
          version: claimed.version,
          status,
          reason: reason.trim(),
        });
      }
      setClaimed(null);
      setReviewLines({});
      setReason("");
      setNotice(
        status === "DA_DUYET"
          ? "Đã duyệt đơn thành công."
          : status === "TU_CHOI"
            ? "Đã từ chối đơn."
            : "Đã gửi lời khuyên đi khám.",
      );
      await refreshQueue();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không lưu được quyết định.");
    } finally {
      setBusy(false);
    }
  }

  async function claimConsult(id: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const view = await apiClaimPharmacistConsultation(token, id);
      setClaimedConsult(view);
      setOtcLines([]);
      setNotice("Đã nhận phiên tư vấn.");
      await refreshQueue();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không nhận được phiên tư vấn.");
    } finally {
      setBusy(false);
    }
  }

  async function issueOtcPrescription() {
    if (!claimedConsult || !otcLines.length) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const created = await apiIssueConsultationPrescription(token, claimedConsult.consultation.id, {
        items: otcLines.map((l) => ({
          medicineId: l.medicineId,
          quantity: Number(l.quantity),
          usage: l.usage.trim(),
        })),
      });
      setNotice(`Đã lập phiếu OTC mã ${created.id.slice(0, 8)}. Khách cần xác nhận trước khi vào hàng chờ duyệt.`);
      setClaimedConsult((prev) =>
        prev
          ? {
              ...prev,
              consultation: { ...prev.consultation, prescriptionId: created.id },
            }
          : null,
      );
      await refreshQueue();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Chưa lập được phiếu OTC.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Bàn làm việc dược sĩ"
        desc="Nhận duyệt đơn thuốc (khóa 15 phút) và xử lý yêu cầu tư vấn có tóm tắt đã được khách đồng ý chia sẻ."
      >
        <Badge tone="teal">Kết nối API</Badge>
        <button type="button" onClick={() => void refreshQueue()} className="btn btn-outline min-h-10 text-sm">
          <RotateCcw aria-hidden className="size-4" /> Làm mới
        </button>
      </PageHeader>

      <div className="mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={tab === "rx"}
          onClick={() => setTab("rx")}
          className={cx("btn min-h-10 px-4 text-sm", tab === "rx" ? "btn-teal" : "btn-outline")}
        >
          Hàng chờ duyệt đơn ({queue.length})
        </button>
        <button
          type="button"
          aria-pressed={tab === "consultations"}
          onClick={() => setTab("consultations")}
          className={cx("btn min-h-10 px-4 text-sm", tab === "consultations" ? "btn-teal" : "btn-outline")}
        >
          Hàng chờ tư vấn ({consultations.length})
        </button>
      </div>

      {error && (
        <div className="mb-5">
          <Notice tone="danger" title="Không thể thực hiện">
            {error}
          </Notice>
        </div>
      )}
      {notice && (
        <div className="mb-5">
          <Notice tone="teal">{notice}</Notice>
        </div>
      )}

      {tab === "rx" ? (
        <div className="grid items-start gap-6 lg:grid-cols-[320px_1fr]">
          <div className="space-y-3">
            {!queue.length && <Empty title="Không còn đơn chờ duyệt" />}
            {queue.map((entry) => (
              <Card key={entry.id} className="!p-4">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-sm text-pe-ink">
                    {entry.type === "PHIEU_DUOC_SI" ? "Phiếu dược sĩ" : "Đơn bác sĩ"}
                  </strong>
                  <Badge tone="amber">v{entry.version}</Badge>
                </div>
                <p className="mt-1 text-xs text-pe-muted">
                  Mã: {entry.id.slice(0, 8)} · {new Date(entry.createdAt).toLocaleString("vi-VN")}
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void claimRx(entry.id)}
                  className="btn btn-teal mt-3 min-h-9 w-full text-sm"
                >
                  Nhận duyệt (15 phút)
                </button>
              </Card>
            ))}
          </div>

          <Card>
            {!claimed ? (
              <p className="py-10 text-center text-pe-muted">
                Chọn một đơn bên trái và bấm <strong>Nhận duyệt</strong> để xem ảnh và ra quyết định.
              </p>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-xl font-bold text-pe-ink">
                      {claimed.type === "PHIEU_DUOC_SI" ? "Phiếu dược sĩ" : "Đơn bác sĩ"} · {claimed.id.slice(0, 8)}
                    </h2>
                    <p className="text-sm text-pe-muted">
                      Ngày kê: {claimed.prescribedDate ?? "Chưa có"} · Phiên bản v{claimed.version}
                    </p>
                  </div>
                  <Badge tone="amber">Đang giữ duyệt</Badge>
                </div>

                {claimed.hasImage && (
                  <ApiPrescriptionImage
                    token={token}
                    prescriptionId={claimed.id}
                    scope="pharmacist"
                    alt="Ảnh đơn thuốc gốc"
                    className="max-h-80"
                  />
                )}

                <div className="space-y-3">
                  <h3 className="font-semibold text-pe-ink">Đối chiếu dòng thuốc với danh mục máy chủ</h3>
                  {claimed.items.map((line) => {
                    const state = reviewLines[line.id] ?? {
                      lineId: line.id,
                      medicineId: line.medicineId ?? "",
                      medicineLabel: "",
                      quantity: String(line.requestedQuantity ?? 0),
                    };
                    return (
                      <div
                        key={line.id}
                        className={cx(
                          "space-y-2 rounded-field border p-3.5 text-sm",
                          activeLineId === line.id ? "border-pe-teal bg-pe-teal-soft/30" : "border-pe-border bg-pe-surface",
                        )}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-semibold text-pe-ink">{line.name}</p>
                            <p className="text-xs text-pe-muted">
                              Cách dùng: {line.usage || "—"} · SL kê: {line.requestedQuantity ?? "—"}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveLineId(line.id);
                              setMedSearch(line.name);
                            }}
                            className="btn btn-outline min-h-8 px-3 text-xs"
                          >
                            <Search aria-hidden className="size-3.5" /> Khớp danh mục
                          </button>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
                          <p className="self-center text-xs text-pe-muted">
                            Thuốc đã khớp:{" "}
                            <strong className="text-pe-ink">
                              {state.medicineLabel || (state.medicineId ? state.medicineId.slice(0, 8) : "Chưa chọn")}
                            </strong>
                          </p>
                          <Field label="Số lượng duyệt">
                            <input
                              type="number"
                              min={0}
                              max={line.requestedQuantity ?? undefined}
                              className="field min-h-9 text-sm tabular-nums"
                              value={state.quantity}
                              onChange={(e) =>
                                setReviewLines((prev) => ({
                                  ...prev,
                                  [line.id]: { ...state, quantity: e.target.value },
                                }))
                              }
                            />
                          </Field>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {activeLineId && (
                  <div className="rounded-field border border-pe-border bg-white p-3.5">
                    <Field label="Tìm thuốc trong danh mục backend để gắn cho dòng đang chọn">
                      <input
                        className="field text-sm"
                        placeholder="Gõ tên thuốc hoặc hoạt chất..."
                        value={medSearch}
                        onChange={(e) => setMedSearch(e.target.value)}
                      />
                    </Field>
                    {medResults.length > 0 && (
                      <ul className="mt-2 max-h-48 divide-y divide-pe-border overflow-y-auto rounded-field border border-pe-border">
                        {medResults.map((m) => (
                          <li key={m.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setReviewLines((prev) => ({
                                  ...prev,
                                  [activeLineId]: {
                                    ...prev[activeLineId],
                                    medicineId: m.id,
                                    medicineLabel: `${m.name} (${money(Number(m.price))})`,
                                  },
                                }));
                                setMedResults([]);
                              }}
                              className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-pe-teal-soft"
                            >
                              <span>
                                <strong className="text-pe-ink">{m.name}</strong>{" "}
                                <span className="text-xs text-pe-muted">{m.packageSize}</span>
                              </span>
                              <RxBadge rx={m.prescription} />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                <Field label="Lý do (bắt buộc khi Từ chối hoặc Khuyên đi khám)">
                  <textarea
                    rows={2}
                    maxLength={500}
                    className="field"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                </Field>

                <div className="flex flex-wrap gap-3 border-t border-pe-border pt-4">
                  <button type="button" disabled={busy} onClick={() => void decide("DA_DUYET")} className="btn btn-teal">
                    <Check aria-hidden className="size-4" /> Duyệt đơn
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void decide("TU_CHOI")}
                    className="btn btn-outline"
                  >
                    <MessageSquareWarning aria-hidden className="size-4" /> Từ chối
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void decide("KHUYEN_DI_KHAM")}
                    className="btn btn-outline"
                  >
                    Khuyên đi khám
                  </button>
                </div>
              </div>
            )}
          </Card>
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[320px_1fr]">
          <div className="space-y-3">
            {!consultations.length && <Empty title="Chưa có phiên tư vấn nào" />}
            {consultations.map((c) => (
              <Card key={c.id} className="!p-4">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-sm text-pe-ink">Phiên {c.id.slice(0, 8)}</strong>
                  <Badge tone={c.status === "CHO" ? "amber" : "teal"}>{c.status}</Badge>
                </div>
                <p className="mt-1 text-xs text-pe-muted">
                  {new Date(c.createdAt).toLocaleString("vi-VN")}
                </p>
                {c.prescriptionId && (
                  <p className="mt-1 text-xs text-pe-teal">Đã lập phiếu: {c.prescriptionId.slice(0, 8)}</p>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void claimConsult(c.id)}
                  className="btn btn-teal mt-3 min-h-9 w-full text-sm"
                >
                  {c.status === "CHO" ? "Nhận tư vấn" : "Mở phiên"}
                </button>
              </Card>
            ))}
          </div>

          <Card>
            {!claimedConsult ? (
              <p className="py-10 text-center text-pe-muted">
                Chọn một phiên tư vấn bên trái để xem tóm tắt đã được khách đồng ý chia sẻ.
              </p>
            ) : (
              <div className="space-y-5">
                <div>
                  <h2 className="text-xl font-bold text-pe-ink">
                    Phiên tư vấn {claimedConsult.consultation.id.slice(0, 8)}
                  </h2>
                  <p className="text-sm text-pe-muted">Trạng thái: {claimedConsult.consultation.status}</p>
                </div>

                <div className="space-y-2">
                  <h3 className="font-semibold text-pe-ink">Tóm tắt do khách đồng ý chia sẻ</h3>
                  {claimedConsult.messages.map((m, idx) => (
                    <div key={idx} className="rounded-field border border-pe-border bg-pe-surface p-3.5 text-sm whitespace-pre-wrap text-pe-ink">
                      {m.content}
                    </div>
                  ))}
                </div>

                {claimedConsult.consultation.prescriptionId ? (
                  <Notice tone="teal" title="Đã lập phiếu tư vấn OTC">
                    Mã phiếu: <code>{claimedConsult.consultation.prescriptionId}</code>. Khách hàng cần xác nhận
                    trước khi phiếu chuyển sang hàng chờ duyệt.
                  </Notice>
                ) : (
                  <div className="space-y-4 border-t border-pe-border pt-4">
                    <h3 className="font-semibold text-pe-ink">Lập phiếu thuốc không kê đơn (OTC)</h3>
                    <p className="text-xs text-pe-muted">
                      Backend chỉ cho phép thêm thuốc không kê đơn (<code>prescription=false</code>) vào phiếu dược sĩ.
                    </p>
                    <Field label="Tìm thuốc OTC">
                      <input
                        className="field text-sm"
                        placeholder="Ví dụ: paracetamol, oresol..."
                        value={otcQuery}
                        onChange={(e) => setOtcQuery(e.target.value)}
                      />
                    </Field>
                    {otcResults.length > 0 && (
                      <ul className="max-h-44 divide-y divide-pe-border overflow-y-auto rounded-field border border-pe-border">
                        {otcResults.map((m) => (
                          <li key={m.id}>
                            <button
                              type="button"
                              onClick={() => {
                                if (otcLines.some((l) => l.medicineId === m.id)) return;
                                setOtcLines((prev) => [
                                  ...prev,
                                  { medicineId: m.id, medicineName: m.name, quantity: "1", usage: "" },
                                ]);
                                setOtcQuery("");
                                setOtcResults([]);
                              }}
                              className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-pe-teal-soft"
                            >
                              <span className="font-medium text-pe-ink">{m.name}</span>
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-pe-teal">
                                <Plus aria-hidden className="size-3.5" /> Thêm
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    {otcLines.map((line) => (
                      <div key={line.medicineId} className="grid gap-3 rounded-field border border-pe-border bg-pe-surface p-3 sm:grid-cols-[1fr_100px_auto]">
                        <p className="self-center text-sm font-semibold text-pe-ink">{line.medicineName}</p>
                        <input
                          type="number"
                          min={1}
                          className="field min-h-9 text-sm tabular-nums"
                          value={line.quantity}
                          onChange={(e) =>
                            setOtcLines((prev) =>
                              prev.map((x) => (x.medicineId === line.medicineId ? { ...x, quantity: e.target.value } : x)),
                            )
                          }
                        />
                        <button
                          type="button"
                          onClick={() => setOtcLines((prev) => prev.filter((x) => x.medicineId !== line.medicineId))}
                          className="btn btn-outline min-h-9 px-3"
                        >
                          <Trash2 aria-hidden className="size-4" />
                        </button>
                        <input
                          className="field min-h-9 text-sm sm:col-span-3"
                          placeholder="Cách dùng"
                          value={line.usage}
                          onChange={(e) =>
                            setOtcLines((prev) =>
                              prev.map((x) => (x.medicineId === line.medicineId ? { ...x, usage: e.target.value } : x)),
                            )
                          }
                        />
                      </div>
                    ))}
                    <button
                      type="button"
                      disabled={busy || !otcLines.length}
                      onClick={() => void issueOtcPrescription()}
                      className="btn btn-primary"
                    >
                      Lập phiếu tư vấn OTC
                    </button>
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
