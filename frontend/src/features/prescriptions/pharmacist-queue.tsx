"use client";

import { useEffect, useState } from "react";
import { images } from "@/assets/images";
import { SafeImage } from "@/components/media/safe-image";
import { Badge, Empty, Notice, PageHeader, RxBadge } from "@/components/ui";
import {
  AlertTriangle,
  Check,
  ClipboardCheck,
  Clock,
  MessageSquareWarning,
  ShieldCheck,
} from "@/components/ui/icons";
import { ApiPharmacistWorkspace } from "@/features/prescriptions/api-pharmacist-workspace";
import { PrescriptionImageCanvas } from "@/features/prescriptions/prescription-image-canvas";
import { PrescriptionPhoto } from "@/features/prescriptions/prescription-photo";
import { allergyHits, cx, dmy, duplicateIngredients } from "@/lib/utils";
import { getMedicine } from "@/mocks";
import { useStore } from "@/store";
import type { RxStatus } from "@/types";

type QueueTab = "pending_review" | "approved" | "needs_revision";

const TABS: ReadonlyArray<{ id: QueueTab; label: string; short: string }> = [
  { id: "pending_review", label: "Chờ duyệt", short: "Chờ" },
  { id: "approved", label: "Đã duyệt", short: "Duyệt" },
  { id: "needs_revision", label: "Cần bổ sung", short: "Bổ sung" },
];

const STATUS_BADGE: Record<RxStatus, { label: string; tone: "amber" | "teal" | "danger" }> = {
  pending_review: { label: "Chờ duyệt", tone: "amber" },
  approved: { label: "Đã duyệt", tone: "teal" },
  needs_revision: { label: "Cần bổ sung", tone: "danger" },
};

export function PharmacistQueue() {
  const { authMode, apiToken } = useStore();
  if (authMode === "api" && apiToken) {
    return <ApiPharmacistWorkspace token={apiToken} />;
  }
  return <DemoPharmacistQueue />;
}

function DemoPharmacistQueue() {
  const { account, prescriptions, cabinet, reviewPrescription } = useStore();
  const [tab, setTab] = useState<QueueTab>("pending_review");
  const [selected, setSelected] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [compared, setCompared] = useState(false);

  const pendingList = prescriptions.filter((p) => p.status === "pending_review");
  const approvedList = prescriptions.filter((p) => p.status === "approved");
  const revisionList = prescriptions.filter((p) => p.status === "needs_revision");

  const listByTab: Record<QueueTab, typeof prescriptions> = {
    pending_review: pendingList,
    approved: approvedList,
    needs_revision: revisionList,
  };
  const queue = listByTab[tab];
  const cur = queue.find((q) => q.id === selected) ?? queue[0];

  const switchTab = (next: QueueTab) => {
    setTab(next);
    setSelected(null);
    setNote("");
    setCompared(false);
  };

  const select = (id: string | null) => {
    setSelected(id);
    setNote("");
    setCompared(false);
  };

  const lines = (cur?.lines ?? []).map((l) => ({
    slug: l.slug,
    name: `${l.name} ${l.strength}`,
    detail: l.usage,
    qty: `${l.qty} ${l.unit}`,
  }));
  const isMine = !!cur?.mine;
  const allergies = cur?.allergies ?? [];
  const allergy = [...new Set(lines.flatMap((l) => allergyHits(l.slug, allergies, l.name)))];
  const asUsing = lines.filter((l) => l.slug).map((l) => ({ slug: l.slug!, status: "in_use" as const }));
  const dup = duplicateIngredients([...(isMine ? cabinet : []), ...asUsing]).filter((d) =>
    lines.some((l) => getMedicine(l.slug)?.ingredients.includes(d.ingredient)),
  );
  const unknown = lines.filter((l) => !l.slug);
  const isPending = cur?.status === "pending_review";
  const canApprove = isPending && compared && allergy.length === 0;

  const curId = cur?.id ?? null;

  function decide(ok: boolean) {
    if (!curId) return;
    reviewPrescription(
      curId,
      ok ? "approved" : "needs_revision",
      note.trim() || "Đã đối chiếu với ảnh đơn gốc.",
    );
    setSelected(null);
    setNote("");
    setCompared(false);
  }

  // Ctrl+Enter / Cmd+Enter approves when valid
  useEffect(() => {
    if (!canApprove || !curId) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        reviewPrescription(
          curId,
          "approved",
          note.trim() || "Đã đối chiếu với ảnh đơn gốc.",
        );
        setSelected(null);
        setNote("");
        setCompared(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canApprove, curId, note, reviewPrescription]);

  const tabIcon = (id: QueueTab) =>
    id === "pending_review" ? Clock : id === "approved" ? ClipboardCheck : AlertTriangle;

  return (
    <div className="-mx-4 rounded-card border border-staff-border bg-staff-canvas p-3 sm:mx-0 sm:p-4">
      <PageHeader
        title="Bàn làm việc dược sĩ"
        desc="Đối chiếu 45/55 giữa ảnh đơn gốc và bảng dòng thuốc trước khi duyệt đơn."
      >
        <div className="flex items-center gap-3 rounded-full border border-staff-border bg-staff-surface px-3 py-1.5">
          <SafeImage src={images.pharmacist_avatar} alt="" round className="size-10 shrink-0" sizes="40px" />
          <div className="min-w-0 pr-1">
            <p className="truncate text-sm font-bold text-pe-ink">{account?.name ?? "DS. Phụ trách"}</p>
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-pe-muted">
              <span aria-hidden className="size-2 rounded-full bg-pe-success" />
              Đang trực · Duyệt đơn theo quy trình
            </p>
          </div>
        </div>
      </PageHeader>

      {/* Mobile horizontal filter tabs */}
      <div
        role="tablist"
        aria-label="Lọc trạng thái đơn thuốc"
        className="mb-3 flex flex-wrap gap-2 rounded-card border border-staff-border bg-staff-surface p-2 lg:hidden"
      >
        {TABS.map(({ id, label }) => {
          const active = tab === id;
          const count = listByTab[id].length;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => switchTab(id)}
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
        {/* Desktop 56–64px compact navigation rail */}
        <nav
          aria-label="Điều hướng hàng chờ dược sĩ"
          className="hidden w-16 shrink-0 flex-col items-center gap-1.5 rounded-card border border-staff-border bg-staff-surface p-2 lg:flex"
        >
          {TABS.map(({ id, label, short }) => {
            const Icon = tabIcon(id);
            const active = tab === id;
            const count = listByTab[id].length;
            return (
              <button
                key={id}
                type="button"
                aria-label={`${label} (${count})`}
                aria-current={active ? "page" : undefined}
                title={`${label} (${count})`}
                onClick={() => switchTab(id)}
                className={cx(
                  "relative flex w-full flex-col items-center gap-1 rounded-xl px-1 py-2.5 text-center transition-colors",
                  active
                    ? "bg-pe-teal text-white"
                    : "text-pe-muted hover:bg-staff-canvas hover:text-pe-ink",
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
          {/* Compact horizontal queue selector strip */}
          {queue.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {queue.map((q) => {
                const selectedRow = q.id === cur?.id;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => select(q.id)}
                    aria-pressed={selectedRow}
                    className={cx(
                      "flex shrink-0 items-center gap-2.5 rounded-field border bg-staff-surface px-3 py-2 text-left transition-colors",
                      selectedRow
                        ? "border-2! border-pe-teal! bg-pe-teal-soft/35"
                        : "border-staff-border hover:border-pe-teal/60",
                    )}
                  >
                    <PrescriptionPhoto imageId={q.imageId} alt="" className="size-10 shrink-0 rounded-lg" sizes="40px" />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5">
                        <strong className="text-[13px] font-bold whitespace-nowrap text-pe-ink">
                          {q.patient}
                        </strong>
                        {q.allergies.length > 0 && (
                          <span className="size-2 shrink-0 rounded-full bg-pe-danger" title="Có ghi nhận dị ứng" />
                        )}
                      </span>
                      <span className="block text-xs whitespace-nowrap text-pe-muted tabular-nums">
                        {q.id} · {q.sentAt}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {!cur ? (
            <Empty
              title={
                tab === "pending_review"
                  ? "Đã duyệt hết hàng chờ"
                  : "Chưa có đơn nào ở mục này"
              }
            >
              <p>
                {tab === "pending_review"
                  ? "Đơn mới của người dùng sẽ hiển thị tại đây."
                  : "Chọn nhóm khác trên thanh điều hướng để xem các đơn đã xử lý."}
              </p>
            </Empty>
          ) : (
            /* 45% / 55% Split Verification Screen */
            <div className="grid items-start gap-3 lg:grid-cols-[45fr_55fr]">
              {/* Left 45%: CustomerContextCard + PrescriptionImageCanvas */}
              <div className="min-w-0 space-y-3 lg:max-h-[78vh] lg:overflow-y-auto lg:pr-1">
                <div className="rounded-card border border-staff-border bg-staff-surface p-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold tracking-wide text-pe-muted uppercase">
                        Hồ sơ người bệnh · Mã <span className="tabular-nums">{cur.id}</span>
                      </p>
                      <h2 className="mt-0.5 text-lg font-bold text-pe-ink">{cur.patient}</h2>
                      <p className="mt-0.5 text-xs text-pe-muted tabular-nums">
                        {cur.doctor} · {cur.clinic} · Kê {dmy(cur.date)}
                      </p>
                    </div>
                    <Badge tone={allergies.length ? "danger" : "gray"}>
                      {allergies.length ? `Dị ứng: ${allergies.join(", ")}` : "Không ghi dị ứng"}
                    </Badge>
                  </div>
                </div>

                <PrescriptionImageCanvas
                  caption={
                    !cur.imageId
                      ? "Ảnh mẫu dùng chung — nội dung có thể khác các dòng thuốc bên phải."
                      : `Ảnh đơn gốc ${cur.id} · Thao tác chỉ ảnh hưởng bản xem.`
                  }
                >
                  <PrescriptionPhoto
                    whole
                    imageId={cur.imageId}
                    alt={`Ảnh đơn gốc ${cur.id}`}
                    className={cur.imageId ? "aspect-[4/3]" : "aspect-[3/2]"}
                  />
                </PrescriptionImageCanvas>
              </div>

              {/* Right 55%: ClinicalAlertBanner + Compact Table + Pinned ActionFooterBar */}
              <div className="flex min-w-0 flex-col overflow-hidden rounded-card border border-staff-border bg-staff-surface lg:max-h-[78vh]">
                {/* Pinned Header Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-staff-border bg-staff-canvas/60 px-3.5 py-2.5">
                  <div className="flex items-center gap-2">
                    <strong className="text-sm font-bold text-pe-ink tabular-nums">
                      Đơn {cur.id}
                    </strong>
                    <Badge tone={STATUS_BADGE[cur.status].tone}>
                      {STATUS_BADGE[cur.status].label}
                    </Badge>
                  </div>
                  <span className="text-xs font-medium text-pe-muted tabular-nums">
                    {lines.length} dòng thuốc
                  </span>
                </div>

                {/* Scrollable Verification Body */}
                <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
                  {/* ClinicalAlertBanner */}
                  {allergy.length > 0 && (
                    <Notice tone="danger" title={`Người bệnh dị ứng ${allergy.join(", ")}`}>
                      Không duyệt được. Liên hệ bác sĩ kê đơn và yêu cầu bổ sung.
                    </Notice>
                  )}
                  {dup.map((d) => (
                    <div key={d.ingredient} className="safety-callout my-0!">
                      <p className="text-xs font-bold text-pe-callout-ink">
                        Cảnh báo trùng hoạt chất: {d.ingredient}
                      </p>
                      <p className="mt-0.5 text-[13px] leading-5 text-pe-callout-ink">
                        Có trong {d.names.join(" và ")}. Dặn người bệnh rõ trước khi giao hoặc giữ quầy.
                      </p>
                    </div>
                  ))}
                  {unknown.length > 0 && (
                    <div className="safety-callout my-0!">
                      <p className="text-xs font-bold text-pe-callout-ink">
                        Có thuốc ngoài danh mục cần tự kiểm tra
                      </p>
                      <p className="mt-0.5 text-[13px] leading-5 text-pe-callout-ink">
                        {unknown.map((l) => l.name).join(", ")}. Hãy đối chiếu trực tiếp trước khi duyệt.
                      </p>
                    </div>
                  )}
                  {!allergy.length && !dup.length && !unknown.length && (
                    <div className="flex items-start gap-2 rounded-field border border-staff-border bg-pe-success-soft px-3 py-2 text-xs text-pe-success">
                      <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0" />
                      <span>
                        Không thấy trùng hoạt chất hay dị ứng đã ghi trong hồ sơ. Vẫn cần tự kiểm tra
                        tương tác trước khi phê duyệt.
                      </span>
                    </div>
                  )}

                  {/* Compact PrescriptionLineItemsTable */}
                  <div className="overflow-x-auto rounded-field border border-staff-border">
                    <table className="w-full min-w-[460px] border-collapse text-left text-[13px]">
                      <thead className="sticky top-0 bg-staff-canvas">
                        <tr className="border-b border-staff-border text-xs font-semibold tracking-wide text-pe-muted uppercase">
                          <th scope="col" className="px-2.5 py-2">
                            Thuốc &amp; Phân loại
                          </th>
                          <th scope="col" className="px-2.5 py-2">
                            Cách dùng trên đơn
                          </th>
                          <th scope="col" className="px-2.5 py-2 text-right">
                            SL kê
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-staff-border">
                        {lines.map((l, i) => {
                          const rowAllergy = allergyHits(l.slug, allergies, l.name).length > 0;
                          const rowUnknown = !l.slug;
                          return (
                            <tr
                              key={i}
                              className={cx(
                                "align-top",
                                rowAllergy
                                  ? "bg-pe-danger-soft/50"
                                  : rowUnknown
                                    ? "bg-pe-amber-soft/45"
                                    : "hover:bg-staff-canvas/45",
                              )}
                            >
                              <td className="px-2.5 py-2">
                                <span className="block font-semibold text-pe-ink">{l.name}</span>
                                <span className="mt-1 flex flex-wrap gap-1">
                                  {l.slug ? (
                                    <RxBadge rx={getMedicine(l.slug)!.rx} />
                                  ) : (
                                    <Badge tone="gray">Ngoài danh mục</Badge>
                                  )}
                                  {rowAllergy && <Badge tone="danger">Dị ứng</Badge>}
                                </span>
                              </td>
                              <td className="px-2.5 py-2 text-[13px] leading-5 text-pe-body">
                                {l.detail}
                              </td>
                              <td className="px-2.5 py-2 text-right font-semibold whitespace-nowrap text-pe-ink tabular-nums">
                                {l.qty}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {isPending ? (
                    <div className="space-y-3 pt-1">
                      <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-field border border-staff-border bg-staff-canvas/60 px-3 py-2 text-[13px] font-medium text-pe-ink">
                        <input
                          type="checkbox"
                          className="size-4.5 shrink-0 accent-pe-teal"
                          checked={compared}
                          onChange={(e) => setCompared(e.target.checked)}
                        />
                        <span>Tôi đã đối chiếu từng dòng thuốc với ảnh đơn gốc</span>
                      </label>

                      <label className="block">
                        <span className="mb-1 block text-xs font-semibold text-pe-ink">
                          Ghi chú cho người dùng (bắt buộc khi Yêu cầu bổ sung)
                        </span>
                        <textarea
                          rows={2}
                          className="field min-h-12 text-sm"
                          placeholder="Ghi hướng dẫn hoặc lý do yêu cầu bổ sung..."
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                        />
                      </label>
                    </div>
                  ) : (
                    <Notice
                      tone={cur.status === "approved" ? "teal" : "danger"}
                      title={
                        cur.status === "approved"
                          ? "Đơn đã được phê duyệt"
                          : "Đơn đã gửi yêu cầu bổ sung"
                      }
                    >
                      {cur.note || "Chưa có ghi chú thêm."}
                    </Notice>
                  )}
                </div>

                {/* Pinned ActionFooterBar */}
                {isPending && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-staff-border bg-staff-canvas/85 px-3.5 py-2.5">
                    <span className="text-xs text-pe-muted">
                      Phím tắt: <kbd className="rounded border border-staff-border bg-white px-1.5 py-0.5 font-semibold text-pe-ink">Ctrl+Enter</kbd> duyệt
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="btn btn-outline min-h-10 px-4 py-2 text-sm"
                        disabled={!note.trim()}
                        onClick={() => decide(false)}
                      >
                        <MessageSquareWarning aria-hidden className="size-4" /> Yêu cầu bổ sung
                      </button>
                      <button
                        type="button"
                        className="btn btn-approve text-sm"
                        disabled={!canApprove}
                        onClick={() => decide(true)}
                      >
                        <Check aria-hidden className="size-4" /> Duyệt đơn
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
