"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiPrescriptionImage } from "@/components/media/api-prescription-image";
import { Badge, Card, Empty, Field, Notice, PageHeader, RxBadge } from "@/components/ui";
import {
  Check,
  ClipboardCheck,
  Clock,
  MessageCircle,
  MessageSquareWarning,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "@/components/ui/icons";
import { PrescriptionImageCanvas } from "@/features/prescriptions/prescription-image-canvas";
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
  const [medActiveIdx, setMedActiveIdx] = useState(-1);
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
        .then((page) => {
          setMedResults(page.items);
          setMedActiveIdx(page.items.length ? 0 : -1);
        })
        .catch(() => {
          setMedResults([]);
          setMedActiveIdx(-1);
        });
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

  const decide = useCallback(
    async (status: BackendDecisionStatus) => {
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
        setNotice(`Đã ghi nhận quyết định: ${status}`);
        setClaimed(null);
        setReviewLines({});
        setReason("");
        setMedResults([]);
        setMedActiveIdx(-1);
        await refreshQueue();
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Chưa gửi được quyết định.");
      } finally {
        setBusy(false);
      }
    },
    [claimed, reason, refreshQueue, reviewLines, token],
  );

  // Ctrl+Enter approves claimed prescription when idle
  useEffect(() => {
    if (!claimed || busy || tab !== "rx") return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        void decide("DA_DUYET");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, claimed, decide, tab]);

  async function claimConsult(id: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const view = await apiClaimPharmacistConsultation(token, id);
      setClaimedConsult(view);
      setOtcLines([]);
      setNotice("Đã nhận phiên tư vấn.");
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
      setNotice(`Đã lập phiếu tư vấn mã ${created.id.slice(0, 8)}. Khách cần xác nhận trước khi vào hàng chờ duyệt.`);
      setOtcLines([]);
      const refreshed = await apiClaimPharmacistConsultation(token, claimedConsult.consultation.id);
      setClaimedConsult(refreshed);
      await refreshQueue();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Chưa lập được phiếu tư vấn.");
    } finally {
      setBusy(false);
    }
  }

  function applyDrugSelection(m: ApiMedicine) {
    if (!activeLineId) return;
    setReviewLines((prev) => ({
      ...prev,
      [activeLineId]: {
        ...prev[activeLineId],
        medicineId: m.id,
        medicineLabel: `${m.name} (${money(Number(m.price))})`,
      },
    }));
    setMedResults([]);
    setMedActiveIdx(-1);
  }

  function onOmniKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!medResults.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setMedActiveIdx((i) => (i + 1) % medResults.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setMedActiveIdx((i) => (i - 1 + medResults.length) % medResults.length);
    } else if (e.key === "Enter" && medActiveIdx >= 0) {
      e.preventDefault();
      applyDrugSelection(medResults[medActiveIdx]);
    } else if (e.key === "Escape") {
      setMedResults([]);
      setMedActiveIdx(-1);
    }
  }

  return (
    <div className="-mx-4 rounded-card border border-staff-border bg-staff-canvas p-3 sm:mx-0 sm:p-4">
      <PageHeader
        title="Bàn làm việc dược sĩ"
        desc="Nhận duyệt đơn thuốc (khóa 15 phút), đối chiếu 45/55 và xử lý yêu cầu tư vấn từ máy chủ."
      >
        <Badge tone="teal">Kết nối API</Badge>
        <button type="button" onClick={() => void refreshQueue()} className="btn btn-outline min-h-10 text-sm">
          <RotateCcw aria-hidden className="size-4" /> Làm mới
        </button>
      </PageHeader>

      {/* Mobile Filter Tabs */}
      <div
        role="tablist"
        aria-label="Chọn hàng chờ dược sĩ"
        className="mb-3 flex flex-wrap gap-2 rounded-card border border-staff-border bg-staff-surface p-2 lg:hidden"
      >
        {(
          [
            ["rx", "Hàng chờ duyệt đơn", queue.length],
            ["consultations", "Hàng chờ tư vấn", consultations.length],
          ] as const
        ).map(([id, label, count]) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(id)}
              className={cx(
                "inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold transition-colors",
                active ? "bg-pe-teal text-white" : "text-pe-muted hover:bg-staff-canvas hover:text-pe-ink",
              )}
            >
              <span>{label}</span>
              <span
                className={cx(
                  "grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-xs font-bold tabular-nums",
                  active ? "bg-white/20 text-white" : "bg-staff-canvas text-pe-ink",
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Staff Portal Layout: 60px Icon Rail + Main Workspace */}
      <div className="flex items-start gap-3">
        <nav
          aria-label="Điều hướng nghiệp vụ dược sĩ"
          className="hidden w-16 shrink-0 flex-col items-center gap-1.5 rounded-card border border-staff-border bg-staff-surface p-2 lg:flex"
        >
          {(
            [
              ["rx", "Duyệt", "Hàng chờ duyệt đơn", queue.length, ClipboardCheck],
              ["consultations", "Tư vấn", "Hàng chờ tư vấn", consultations.length, MessageCircle],
            ] as const
          ).map(([id, short, label, count, Icon]) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                aria-label={`${label} (${count})`}
                aria-current={active ? "page" : undefined}
                title={`${label} (${count})`}
                onClick={() => setTab(id)}
                className={cx(
                  "relative flex w-full flex-col items-center gap-1 rounded-xl px-1 py-2.5 text-center transition-colors",
                  active ? "bg-pe-teal text-white" : "text-pe-muted hover:bg-staff-canvas hover:text-pe-ink",
                )}
              >
                <Icon aria-hidden className="size-4.5" />
                <span className="text-xs leading-none font-semibold">{short}</span>
                <span
                  className={cx(
                    "absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full px-1 text-xs font-bold tabular-nums ring-2 ring-white",
                    active ? "bg-pe-cyan text-pe-ink" : "bg-pe-surface text-pe-ink",
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="min-w-0 flex-1 space-y-3">
          {error && (
            <Notice tone="danger" title="Không thể thực hiện">
              {error}
            </Notice>
          )}
          {notice && <Notice tone="teal">{notice}</Notice>}

          {tab === "rx" ? (
            <>
              {/* Compact Queue Strip */}
              <div className="flex gap-2 overflow-x-auto pb-1">
                {!queue.length && (
                  <div className="w-full">
                    <Empty title="Không còn đơn chờ duyệt" />
                  </div>
                )}
                {queue.map((entry) => {
                  const isCurrent = claimed?.id === entry.id;
                  return (
                    <div
                      key={entry.id}
                      className={cx(
                        "flex min-w-[230px] shrink-0 items-center justify-between gap-3 rounded-field border bg-staff-surface px-3 py-2",
                        isCurrent ? "border-2! border-pe-teal! bg-pe-teal-soft/30" : "border-staff-border",
                      )}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <strong className="truncate text-[13px] font-bold text-pe-ink">
                            {entry.type === "PHIEU_DUOC_SI" ? "Phiếu dược sĩ" : "Đơn bác sĩ"}
                          </strong>
                          <Badge tone="amber">v{entry.version}</Badge>
                        </div>
                        <p className="mt-0.5 text-xs text-pe-muted tabular-nums">
                          {entry.id.slice(0, 8)} · {new Date(entry.createdAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void claimRx(entry.id)}
                        className="btn btn-primary min-h-9 shrink-0 px-3 py-1.5 text-xs"
                      >
                        Nhận
                      </button>
                    </div>
                  );
                })}
              </div>

              {!claimed ? (
                <Card className="border-staff-border py-12 text-center shadow-none">
                  <Clock aria-hidden className="mx-auto size-8 text-pe-muted" />
                  <p className="mt-3 text-sm text-pe-muted">
                    Chọn một đơn phía trên và bấm <strong>Nhận</strong> để mở màn hình đối chiếu 45/55.
                  </p>
                </Card>
              ) : (
                /* 45% / 55% Split Verification Screen */
                <div className="grid items-start gap-3 lg:grid-cols-[45fr_55fr]">
                  {/* Left 45%: CustomerContextCard + PrescriptionImageCanvas */}
                  <div className="min-w-0 space-y-3 lg:max-h-[78vh] lg:overflow-y-auto lg:pr-1">
                    <div className="rounded-card border border-staff-border bg-staff-surface p-3.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold tracking-wide text-pe-muted uppercase">
                            {claimed.type === "PHIEU_DUOC_SI" ? "Phiếu dược sĩ" : "Đơn bác sĩ"} · v{claimed.version}
                          </p>
                          <h2 className="mt-0.5 text-lg font-bold text-pe-ink tabular-nums">
                            Mã đơn {claimed.id.slice(0, 8)}
                          </h2>
                          <p className="mt-0.5 text-xs text-pe-muted tabular-nums">
                            Ngày kê: {claimed.prescribedDate ?? "Chưa có"}
                          </p>
                        </div>
                        <Badge tone="amber">Giữ duyệt 15 phút</Badge>
                      </div>
                    </div>

                    {claimed.hasImage ? (
                      <PrescriptionImageCanvas caption="Ảnh đơn gốc qua API xác thực · Thao tác chỉ ảnh hưởng bản xem.">
                        <ApiPrescriptionImage
                          token={token}
                          prescriptionId={claimed.id}
                          scope="pharmacist"
                          alt="Ảnh đơn thuốc gốc"
                          className="max-h-96"
                        />
                      </PrescriptionImageCanvas>
                    ) : (
                      <div className="rounded-card border border-staff-border bg-staff-surface p-8 text-center text-sm text-pe-muted">
                        Hồ sơ không có ảnh đính kèm.
                      </div>
                    )}
                  </div>

                  {/* Right 55%: OmniDrugSearchInput + Compact Table + ActionFooterBar */}
                  <div className="flex min-w-0 flex-col overflow-hidden rounded-card border border-staff-border bg-staff-surface lg:max-h-[78vh]">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-staff-border bg-staff-canvas/60 px-3.5 py-2.5">
                      <strong className="text-sm font-bold text-pe-ink">Đối chiếu dòng thuốc (DAV)</strong>
                      <span className="text-xs font-medium text-pe-muted tabular-nums">
                        {claimed.items.length} dòng thuốc
                      </span>
                    </div>

                    <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
                      {/* OmniDrugSearchInput */}
                      {activeLineId && (
                        <div className="rounded-field border border-staff-border bg-staff-canvas/60 p-3">
                          <Field label="Tìm nhanh thuốc để gán cho dòng đang chọn (↑/↓/Enter)">
                            <input
                              className="field min-h-10 py-2 text-sm"
                              placeholder="Gõ tên biệt dược hoặc hoạt chất..."
                              value={medSearch}
                              onChange={(e) => setMedSearch(e.target.value)}
                              onKeyDown={onOmniKeyDown}
                            />
                          </Field>
                          {medResults.length > 0 && (
                            <div className="mt-2 max-h-48 overflow-y-auto rounded-field border border-staff-border bg-white">
                              <table className="w-full border-collapse text-left text-xs">
                                <thead className="sticky top-0 bg-staff-canvas text-pe-muted">
                                  <tr className="border-b border-staff-border">
                                    <th className="px-2.5 py-1.5 font-semibold">Tên thuốc</th>
                                    <th className="px-2.5 py-1.5 font-semibold">Quy cách</th>
                                    <th className="px-2.5 py-1.5 font-semibold">Loại</th>
                                    <th className="px-2.5 py-1.5 text-right font-semibold">Giá</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-staff-border">
                                  {medResults.map((m, idx) => (
                                    <tr
                                      key={m.id}
                                      onClick={() => applyDrugSelection(m)}
                                      className={cx(
                                        "cursor-pointer transition-colors",
                                        idx === medActiveIdx ? "bg-pe-teal-soft" : "hover:bg-staff-canvas",
                                      )}
                                    >
                                      <td className="px-2.5 py-2 font-semibold text-pe-ink">{m.name}</td>
                                      <td className="px-2.5 py-2 text-pe-muted">{m.packageSize || "—"}</td>
                                      <td className="px-2.5 py-2">
                                        <RxBadge rx={m.prescription} />
                                      </td>
                                      <td className="px-2.5 py-2 text-right font-semibold text-pe-ink tabular-nums">
                                        {money(Number(m.price))}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Compact PrescriptionLineItemsTable */}
                      <div className="overflow-x-auto rounded-field border border-staff-border">
                        <table className="w-full min-w-[460px] border-collapse text-left text-[13px]">
                          <thead className="sticky top-0 bg-staff-canvas">
                            <tr className="border-b border-staff-border text-xs font-semibold tracking-wide text-pe-muted uppercase">
                              <th scope="col" className="px-2.5 py-2">Trên đơn</th>
                              <th scope="col" className="px-2.5 py-2">Khớp danh mục</th>
                              <th scope="col" className="px-2.5 py-2 text-right">SL kê</th>
                              <th scope="col" className="px-2.5 py-2 text-right">SL duyệt</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-staff-border">
                            {claimed.items.map((line) => {
                              const state = reviewLines[line.id] ?? {
                                lineId: line.id,
                                medicineId: line.medicineId ?? "",
                                medicineLabel: "",
                                quantity: String(line.requestedQuantity ?? 0),
                              };
                              const isSelected = activeLineId === line.id;
                              return (
                                <tr
                                  key={line.id}
                                  className={cx("align-top", isSelected && "bg-pe-teal-soft/35")}
                                >
                                  <td className="px-2.5 py-2">
                                    <p className="font-semibold text-pe-ink">{line.name}</p>
                                    <p className="text-xs text-pe-muted">{line.usage || "—"}</p>
                                  </td>
                                  <td className="px-2.5 py-2">
                                    <p className="text-xs font-medium text-pe-ink">
                                      {state.medicineLabel ||
                                        (state.medicineId ? state.medicineId.slice(0, 8) : "Chưa khớp")}
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActiveLineId(line.id);
                                        setMedSearch(line.name);
                                      }}
                                      className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-pe-teal hover:underline"
                                    >
                                      <Search aria-hidden className="size-3" /> Tìm &amp; khớp
                                    </button>
                                  </td>
                                  <td className="px-2.5 py-2 text-right font-medium text-pe-muted tabular-nums">
                                    {line.requestedQuantity ?? "—"}
                                  </td>
                                  <td className="px-2.5 py-2 text-right">
                                    <input
                                      type="number"
                                      min={0}
                                      max={line.requestedQuantity ?? undefined}
                                      aria-label={`Số lượng duyệt cho ${line.name}`}
                                      className="field min-h-8 w-20 px-2 py-1 text-right text-sm tabular-nums"
                                      value={state.quantity}
                                      onChange={(e) =>
                                        setReviewLines((prev) => ({
                                          ...prev,
                                          [line.id]: { ...state, quantity: e.target.value },
                                        }))
                                      }
                                    />
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      <Field label="Lý do (bắt buộc khi Từ chối hoặc Khuyên đi khám)">
                        <textarea
                          rows={2}
                          maxLength={500}
                          className="field min-h-12 text-sm"
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                        />
                      </Field>
                    </div>

                    {/* Pinned ActionFooterBar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-staff-border bg-staff-canvas/85 px-3.5 py-2.5">
                      <span className="text-xs text-pe-muted">
                        <kbd className="rounded border border-staff-border bg-white px-1.5 py-0.5 font-semibold text-pe-ink">Ctrl+Enter</kbd> duyệt
                      </span>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void decide("KHUYEN_DI_KHAM")}
                          className="btn btn-outline min-h-10 px-3.5 py-2 text-sm"
                        >
                          Khuyên đi khám
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void decide("TU_CHOI")}
                          className="btn btn-outline min-h-10 px-3.5 py-2 text-sm"
                        >
                          <MessageSquareWarning aria-hidden className="size-4" /> Từ chối
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void decide("DA_DUYET")}
                          className="btn btn-approve text-sm"
                        >
                          <Check aria-hidden className="size-4" /> Duyệt đơn
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="grid items-start gap-3 lg:grid-cols-[300px_1fr]">
              <div className="space-y-2">
                {!consultations.length && <Empty title="Chưa có phiên tư vấn nào" />}
                {consultations.map((c) => (
                  <Card key={c.id} className="border-staff-border p-3! shadow-none">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-sm text-pe-ink tabular-nums">Phiên {c.id.slice(0, 8)}</strong>
                      <Badge tone={c.status === "CHO" ? "amber" : "teal"}>{c.status}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-pe-muted tabular-nums">
                      {new Date(c.createdAt).toLocaleString("vi-VN")}
                    </p>
                    {c.prescriptionId && (
                      <p className="mt-1 text-xs text-pe-teal tabular-nums">
                        Đã lập phiếu: {c.prescriptionId.slice(0, 8)}
                      </p>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void claimConsult(c.id)}
                      className="btn btn-primary mt-2.5 min-h-10 w-full py-2 text-sm"
                    >
                      {c.status === "CHO" ? "Nhận tư vấn" : "Mở phiên"}
                    </button>
                  </Card>
                ))}
              </div>

              <Card className="border-staff-border shadow-none">
                {!claimedConsult ? (
                  <p className="py-10 text-center text-sm text-pe-muted">
                    Chọn một phiên tư vấn bên trái để xem tóm tắt đã được khách đồng ý chia sẻ.
                  </p>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <h2 className="text-lg font-bold text-pe-ink tabular-nums">
                        Phiên tư vấn {claimedConsult.consultation.id.slice(0, 8)}
                      </h2>
                      <p className="text-xs text-pe-muted">Trạng thái: {claimedConsult.consultation.status}</p>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold text-pe-ink">Tóm tắt do khách đồng ý chia sẻ</h3>
                      {claimedConsult.messages.map((m, idx) => (
                        <div
                          key={idx}
                          className="rounded-field border border-staff-border bg-staff-canvas p-3 text-sm whitespace-pre-wrap text-pe-ink"
                        >
                          {m.content}
                        </div>
                      ))}
                    </div>

                    {claimedConsult.consultation.prescriptionId ? (
                      <Notice tone="teal" title="Đã lập phiếu tư vấn">
                        Mã phiếu: <code>{claimedConsult.consultation.prescriptionId}</code>. Khách hàng cần
                        xác nhận trước khi phiếu chuyển sang hàng chờ duyệt.
                      </Notice>
                    ) : (
                      <div className="space-y-3 border-t border-staff-border pt-4">
                        <h3 className="text-sm font-semibold text-pe-ink">Lập phiếu thuốc không kê đơn</h3>
                        <p className="text-xs text-pe-muted">
                          Backend chỉ cho phép thêm thuốc không kê đơn (<code>prescription=false</code>) vào
                          phiếu dược sĩ.
                        </p>
                        <Field label="Tìm thuốc không kê đơn">
                          <input
                            className="field min-h-10 py-2 text-sm"
                            placeholder="Ví dụ: paracetamol, oresol..."
                            value={otcQuery}
                            onChange={(e) => setOtcQuery(e.target.value)}
                          />
                        </Field>
                        {otcResults.length > 0 && (
                          <ul className="max-h-44 divide-y divide-staff-border overflow-y-auto rounded-field border border-staff-border bg-white">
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
                          <div
                            key={line.medicineId}
                            className="grid gap-2.5 rounded-field border border-staff-border bg-staff-canvas p-3 sm:grid-cols-[1fr_90px_auto]"
                          >
                            <p className="self-center text-sm font-semibold text-pe-ink">
                              {line.medicineName}
                            </p>
                            <input
                              type="number"
                              min={1}
                              className="field min-h-9 px-2 py-1 text-sm tabular-nums"
                              value={line.quantity}
                              onChange={(e) =>
                                setOtcLines((prev) =>
                                  prev.map((x) =>
                                    x.medicineId === line.medicineId ? { ...x, quantity: e.target.value } : x,
                                  ),
                                )
                              }
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setOtcLines((prev) => prev.filter((x) => x.medicineId !== line.medicineId))
                              }
                              className="btn btn-outline min-h-9 px-3 py-1"
                            >
                              <Trash2 aria-hidden className="size-4" />
                            </button>
                            <input
                              className="field min-h-9 px-3 py-1.5 text-sm sm:col-span-3"
                              placeholder="Cách dùng"
                              value={line.usage}
                              onChange={(e) =>
                                setOtcLines((prev) =>
                                  prev.map((x) =>
                                    x.medicineId === line.medicineId ? { ...x, usage: e.target.value } : x,
                                  ),
                                )
                              }
                            />
                          </div>
                        ))}
                        <button
                          type="button"
                          disabled={busy || !otcLines.length}
                          onClick={() => void issueOtcPrescription()}
                          className="btn btn-prescription min-h-11"
                        >
                          Lập phiếu tư vấn
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
