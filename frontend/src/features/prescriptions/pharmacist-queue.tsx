"use client";

import { useEffect, useRef, useState } from "react";
import { images } from "@/assets/images";
import { SafeImage } from "@/components/media/safe-image";
import { Badge, Card, Empty, Notice, RxBadge } from "@/components/ui";
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Info,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  MessageSquareWarning,
  Package,
  Search,
  Store,
} from "@/components/ui/icons";
import { ApiPharmacistWorkspace } from "@/features/prescriptions/api-pharmacist-workspace";
import { DemoPharmacistShiftOverview } from "@/features/prescriptions/pharmacist-shift-overview";
import { PrescriptionImageCanvas } from "@/features/prescriptions/prescription-image-canvas";
import { PrescriptionPhoto } from "@/features/prescriptions/prescription-photo";
import { allergyHits, cx, dmy, duplicateIngredients, money } from "@/lib/utils";
import { PHARMACIES, getMedicine } from "@/mocks";
import { useStore } from "@/store";
import type { RxStatus } from "@/types";

type RailTab = "overview" | "verify" | "consultations" | "inventory" | "catalog" | "history";
type QueueFilter = "pending_review" | "approved" | "needs_revision";

const QUEUE_FILTERS: ReadonlyArray<{ id: QueueFilter; label: string }> = [
  { id: "pending_review", label: "Chờ tiếp nhận" },
  { id: "approved", label: "Đã duyệt" },
  { id: "needs_revision", label: "Cần bổ sung" },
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
  const { account, signOut, prescriptions, orders, visibleMedicines, cabinet, reviewPrescription } = useStore();
  const [railTab, setRailTab] = useState<RailTab>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [quickQuery, setQuickQuery] = useState("");
  const quickSearchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        quickSearchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const [filter, setFilter] = useState<QueueFilter>("pending_review");
  const [queueOpen, setQueueOpen] = useState(true);
  const [branchId, setBranchId] = useState(PHARMACIES[0]?.id ?? "");
  const [selected, setSelected] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [compared, setCompared] = useState(false);

  const pendingList = prescriptions.filter((p) => p.status === "pending_review");
  const approvedList = prescriptions.filter((p) => p.status === "approved");
  const revisionList = prescriptions.filter((p) => p.status === "needs_revision");
  const historyList = [...approvedList, ...revisionList];

  const listByFilter: Record<QueueFilter, typeof prescriptions> = {
    pending_review: pendingList,
    approved: approvedList,
    needs_revision: revisionList,
  };
  const queue = listByFilter[filter];
  const cur = prescriptions.find((p) => p.id === selected) ?? queue[0] ?? null;

  const select = (id: string | null) => {
    setSelected(id);
    setNote("");
    setCompared(false);
  };

  const openFromHistory = (id: string) => {
    setSelected(id);
    setRailTab("verify");
    setNote("");
    setCompared(false);
  };

  const lines = (cur?.lines ?? []).map((l) => {
    const med = getMedicine(l.slug);
    const unitPrice = med && med.packCount > 0 ? Math.round(med.price / med.packCount) : null;
    const subtotal = unitPrice !== null ? unitPrice * l.qty : null;
    return {
      slug: l.slug,
      name: `${l.name} ${l.strength}`,
      detail: l.usage,
      qty: `${l.qty} ${l.unit}`,
      unitPrice,
      subtotal,
    };
  });

  const referenceTotal = lines.some((l) => l.subtotal !== null)
    ? lines.reduce((sum, l) => sum + (l.subtotal ?? 0), 0)
    : null;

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
  const activeBranch = PHARMACIES.find((p) => p.id === branchId) ?? PHARMACIES[0];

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

  useEffect(() => {
    if (!canApprove || !curId || railTab !== "verify") return;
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
  }, [canApprove, curId, note, railTab, reviewPrescription]);

  const navItems = [
    { id: "overview" as const, short: "Tổng quan", label: "Tổng quan ca trực", count: 0, Icon: LayoutDashboard },
    { id: "verify" as const, short: "Duyệt", label: "Hàng đợi đơn", count: pendingList.length, Icon: ClipboardCheck },
    { id: "consultations" as const, short: "Tư vấn", label: "Tư vấn trực tuyến", count: 0, Icon: MessageCircle },
    { id: "inventory" as const, short: "Kho", label: "Kho & Lô hàng", count: 0, Icon: Package },
    { id: "catalog" as const, short: "Thuốc", label: "Tra cứu thuốc", count: 0, Icon: Search },
    { id: "history" as const, short: "Lịch sử", label: "Lịch sử duyệt", count: historyList.length, Icon: Clock },
  ];


  const catalogQuery = quickQuery.trim().toLocaleLowerCase("vi");
  const catalogItems = catalogQuery
    ? visibleMedicines.filter((medicine) =>
        [medicine.name, medicine.regNo, ...medicine.ingredients].some((value) =>
          value.toLocaleLowerCase("vi").includes(catalogQuery),
        ),
      )
    : [];

  const alertBannerContent = (
    <div className="space-y-2">
      {allergy.length > 0 && (
        <Notice tone="danger" title={`Cần xử lý — Dị ứng ${allergy.join(", ")}`}>
          Không duyệt được. Liên hệ bác sĩ kê đơn và yêu cầu bổ sung.
        </Notice>
      )}
      {dup.map((d) => (
        <div key={d.ingredient} className="safety-callout my-0!">
          <p className="flex items-center gap-1.5 text-xs font-bold text-pe-callout-ink">
            <AlertTriangle aria-hidden className="size-3.5 shrink-0" />
            Cần đối chiếu — Trùng hoạt chất: {d.ingredient}
          </p>
          <p className="mt-0.5 text-[13px] leading-5 text-pe-callout-ink">
            Có trong {d.names.join(" và ")}. Dặn người bệnh rõ trước khi giao hoặc giữ quầy.
          </p>
        </div>
      ))}
      {unknown.length > 0 && (
        <div className="safety-callout my-0!">
          <p className="text-xs font-bold text-pe-callout-ink">
            Cần đối chiếu — Có thuốc ngoài danh mục
          </p>
          <p className="mt-0.5 text-[13px] leading-5 text-pe-callout-ink">
            {unknown.map((l) => l.name).join(", ")}. Hãy đối chiếu trực tiếp trước khi duyệt.
          </p>
        </div>
      )}
      {!allergy.length && !dup.length && !unknown.length && (
        <div className="flex items-start gap-2 rounded-field border border-pe-teal/25 bg-pe-teal-soft px-3 py-2 text-xs text-pe-teal-dark">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>
            <strong>Lưu ý:</strong> Không thấy trùng hoạt chất hay dị ứng đã ghi trong hồ sơ. Vẫn
            cần tự kiểm tra chuyên môn trước khi duyệt.
          </span>
        </div>
      )}
    </div>
  );

  return (
    <div className="pharmacist-shell">
      {/* Top Bar (56px on desktop) — no fabricated shift status */}
      <header className="pharmacist-topbar">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="truncate text-base font-bold text-pe-ink lg:sr-only 2xl:not-sr-only">Bàn làm việc dược sĩ</h1>
          <label className="flex items-center gap-1.5 text-xs font-medium text-pe-muted">
            <Store aria-hidden className="size-4 shrink-0 text-pe-teal" />
            <span className="sr-only">Chi nhánh làm việc</span>
            <select
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              className="field min-h-9 w-auto rounded-lg border-staff-border py-1 pr-6 pl-2 text-xs font-semibold text-pe-ink"
            >
              {PHARMACIES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <input
          ref={quickSearchRef}
          type="search"
          value={quickQuery}
          onChange={(event) => {
            setQuickQuery(event.target.value);
            setRailTab("catalog");
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") event.currentTarget.blur();
          }}
          placeholder="Tra thuốc, hoạt chất, số đăng ký"
          aria-label="Tra danh mục thuốc minh họa"
          aria-keyshortcuts="Control+K Meta+K"
          className="field min-h-9 min-w-0 max-w-sm flex-1 rounded-lg border-staff-border py-1 text-xs"
        />

        <div className="flex max-w-full flex-wrap items-center gap-2">
          <Badge tone="amber">Chờ duyệt: {pendingList.length}</Badge>
          <Badge tone="amber">Dữ liệu minh họa</Badge>
          <div className="hidden items-center gap-2 border-l border-staff-border pl-2 sm:flex">
            <SafeImage src={images.pharmacist_avatar} alt="" round className="size-8 shrink-0" sizes="32px" />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-xs font-bold text-pe-ink">{account?.name ?? "DS. Phụ trách"}</p>
              <p className="truncate text-xs text-pe-muted">{activeBranch?.name ?? "Chi nhánh minh họa"}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={signOut}
            aria-label="Đăng xuất"
            title="Đăng xuất"
            className="btn btn-outline min-h-9 px-2.5 py-1"
          >
            <LogOut aria-hidden className="size-4" />
          </button>
        </div>
      </header>

      {/* Mobile horizontal tabs */}
      <div
        role="group"
        aria-label="Điều hướng bàn làm việc dược sĩ"
        className="pharmacist-mobile-nav"
      >
        {navItems.map(({ id, label, count }) => {
          const active = railTab === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => setRailTab(id)}
              className={cx(
                "inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold transition-colors",
                active ? "bg-pe-teal text-white" : "text-pe-muted hover:bg-staff-canvas hover:text-pe-ink",
              )}
            >
              <span>{label}</span>
              {count > 0 && (
                <span
                  className={cx(
                    "grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-xs font-bold tabular-nums",
                    active ? "bg-white/20 text-white" : "bg-staff-canvas text-pe-ink",
                  )}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="pharmacist-shell-body">
        <aside
          aria-label="Điều hướng hàng chờ dược sĩ"
          className={cx(
            "pharmacist-sidebar",
            sidebarOpen ? "w-60" : "w-16 items-center",
          )}
        >
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label={sidebarOpen ? "Thu gọn thanh điều hướng" : "Mở rộng thanh điều hướng"}
            title={sidebarOpen ? "Thu gọn" : "Mở rộng"}
            className={cx(
              "mb-1 flex min-h-8 items-center rounded-lg text-xs font-semibold text-slate-200 hover:bg-white/10 hover:text-white",
              sidebarOpen ? "justify-between px-2.5" : "justify-center px-1.5",
            )}
          >
            {sidebarOpen && <span>Trạm Thuốc Xa Nhà</span>}
            {sidebarOpen ? (
              <ChevronLeft aria-hidden className="size-4" />
            ) : (
              <ChevronRight aria-hidden className="size-4" />
            )}
          </button>

          {navItems.map(({ id, short, label, count, Icon }) => {
            const active = railTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-label={count > 0 ? `${label} (${count})` : label}
                aria-current={active ? "page" : undefined}
                title={count > 0 ? `${label} (${count})` : label}
                onClick={() => setRailTab(id)}
                className={cx(
                  "relative flex rounded-xl transition-colors",
                  sidebarOpen
                    ? "min-h-10 w-full items-center justify-between gap-2 px-2.5 py-2 text-left text-[13px] font-semibold"
                    : "w-full flex-col items-center gap-1 px-1 py-2 text-center",
                  active ? "bg-white/16 text-white" : "text-slate-200 hover:bg-white/10 hover:text-white",
                )}
              >
                <span className={cx("flex items-center gap-2", !sidebarOpen && "flex-col gap-1")}>
                  <Icon aria-hidden className="size-4.5 shrink-0" />
                  <span className={sidebarOpen ? "truncate" : "text-xs leading-none font-semibold"}>
                    {sidebarOpen ? label : short}
                  </span>
                </span>
                {count > 0 && (
                  <span
                    className={cx(
                      "grid h-5 min-w-5 place-items-center rounded-full px-1 text-xs font-bold tabular-nums",
                      sidebarOpen
                        ? active
                          ? "bg-white/20 text-white"
                          : "bg-staff-canvas text-pe-ink"
                        : active
                          ? "absolute -top-1 -right-1 bg-pe-cyan text-pe-ink ring-2 ring-white"
                          : "absolute -top-1 -right-1 bg-pe-surface text-pe-ink ring-2 ring-white",
                    )}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        <div className="pharmacist-content">
          {railTab === "overview" ? (
            <DemoPharmacistShiftOverview
              branchName={activeBranch?.name ?? "Chi nhánh minh họa"}
              pendingPrescriptions={pendingList}
              approvedCount={approvedList.length}
              orders={orders}
              onOpenPrescription={(id) => {
                setSelected(id);
                setNote("");
                setCompared(false);
                setRailTab("verify");
              }}
              onOpenVerifyTab={() => setRailTab("verify")}
              onOpenInventoryTab={() => setRailTab("inventory")}
              onOpenCatalogTab={() => setRailTab("catalog")}
            />
          ) : railTab === "catalog" ? (
            <Card className="border-staff-border shadow-none">
              <h2 className="text-base font-bold text-pe-ink">Tra cứu thuốc minh họa</h2>
              <div aria-live="polite" className="mt-2">
                {catalogItems.length ? (
                  <ul className="divide-y divide-staff-border">
                    {catalogItems.map((medicine) => (
                      <li key={medicine.slug} className="flex items-start justify-between gap-2 py-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-pe-ink">{medicine.name}</p>
                          <p className="text-xs text-pe-muted">{medicine.regNo} · {medicine.pack}</p>
                        </div>
                        <RxBadge rx={medicine.rx} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-pe-muted">
                    {catalogQuery ? "Không tìm thấy thuốc khớp từ khóa." : "Nhập từ khóa ở thanh tra cứu."}
                  </p>
                )}
              </div>
            </Card>
          ) : railTab === "consultations" || railTab === "inventory" ? (
            <Empty title={railTab === "consultations" ? "Tư vấn trực tuyến" : "Kho & Lô hàng"}>
              <p>Tính năng cần kết nối API và đăng nhập bằng tài khoản dược sĩ.</p>
            </Empty>
          ) : railTab === "history" ? (
            <Card className="border-staff-border p-4 shadow-none">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-pe-ink">Lịch sử duyệt đơn (minh họa)</h2>
                  <p className="text-xs text-pe-muted">
                    Nhấp vào một hồ sơ để mở lại chế độ xem đối chiếu.
                  </p>
                </div>
                <Badge tone="gray">{historyList.length} hồ sơ</Badge>
              </div>
              {!historyList.length ? (
                <Empty title="Chưa có đơn đã xử lý" />
              ) : (
                <div className="overflow-x-auto rounded-field border border-staff-border">
                  <table className="w-full min-w-[540px] border-collapse text-left text-[13px]">
                    <thead className="bg-staff-canvas">
                      <tr className="border-b border-staff-border text-xs font-semibold tracking-wide text-pe-muted uppercase">
                        <th scope="col" className="px-2.5 py-2">Mã đơn</th>
                        <th scope="col" className="px-2.5 py-2">Người bệnh</th>
                        <th scope="col" className="px-2.5 py-2">Trạng thái</th>
                        <th scope="col" className="px-2.5 py-2">Ghi chú</th>
                        <th scope="col" className="px-2.5 py-2 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-staff-border">
                      {historyList.map((p) => (
                        <tr key={p.id} className="h-10 hover:bg-staff-canvas/45">
                          <td className="px-2.5 py-1.5 font-semibold text-pe-ink tabular-nums">
                            {p.id}
                          </td>
                          <td className="px-2.5 py-1.5 text-pe-ink">{p.patient}</td>
                          <td className="px-2.5 py-1.5">
                            <Badge tone={STATUS_BADGE[p.status].tone}>
                              {STATUS_BADGE[p.status].label}
                            </Badge>
                          </td>
                          <td className="px-2.5 py-1.5 text-pe-muted">{p.note || "—"}</td>
                          <td className="px-2.5 py-1.5 text-right">
                            <button
                              type="button"
                              onClick={() => openFromHistory(p.id)}
                              className="text-xs font-semibold text-pe-teal hover:underline"
                            >
                              Xem đối chiếu
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          ) : (
            <div className="flex min-w-0 flex-col items-stretch gap-3 xl:flex-row xl:items-start">
              {queueOpen ? (
                <aside
                  aria-label="Hàng đợi yêu cầu tư vấn và duyệt đơn"
                  className="w-full shrink-0 rounded-card border border-staff-border bg-staff-surface p-3 xl:w-[280px]"
                >
                  <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-staff-border pb-2">
                    <h2 className="text-sm font-bold text-pe-ink">Hàng đợi đơn</h2>
                    <button
                      type="button"
                      onClick={() => setQueueOpen(false)}
                      aria-label="Thu gọn hàng đợi"
                      title="Thu gọn hàng đợi"
                      className="grid size-8 place-items-center rounded-lg text-pe-muted hover:bg-staff-canvas hover:text-pe-ink"
                    >
                      <ChevronLeft aria-hidden className="size-4" />
                    </button>
                  </div>

                  <div className="mb-2.5 flex flex-wrap gap-1.5" role="group" aria-label="Lọc trạng thái đơn">
                    {QUEUE_FILTERS.map(({ id, label }) => {
                      const active = filter === id;
                      const count = listByFilter[id].length;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setFilter(id)}
                          className={cx(
                            "inline-flex min-h-8 items-center gap-1 rounded-full px-2.5 text-xs font-semibold transition-colors",
                            active
                              ? "bg-pe-teal text-white"
                              : "bg-staff-canvas text-pe-body hover:bg-pe-teal-soft hover:text-pe-teal",
                          )}
                        >
                          <span>{label}</span>
                          <span className="tabular-nums">({count})</span>
                        </button>
                      );
                    })}
                  </div>

                  {!queue.length ? (
                    <p className="py-6 text-center text-xs text-pe-muted">
                      Không có đơn ở trạng thái này.
                    </p>
                  ) : (
                    <div className="max-h-[65vh] space-y-2 overflow-y-auto pr-0.5">
                      {queue.map((q) => {
                        const isCur = q.id === cur?.id;
                        return (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() => select(q.id)}
                            aria-pressed={isCur}
                            className={cx(
                              "flex w-full items-center gap-2.5 rounded-field border px-2.5 py-2 text-left transition-colors",
                              isCur
                                ? "border-2! border-pe-teal! bg-pe-teal-soft/35"
                                : "border-staff-border bg-staff-surface hover:border-pe-teal/55",
                            )}
                          >
                            <PrescriptionPhoto
                              imageId={q.imageId}
                              alt=""
                              className="size-10 shrink-0 rounded-lg"
                              sizes="40px"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center justify-between gap-1.5">
                                <strong className="truncate text-[13px] font-bold text-pe-ink">
                                  {q.patient}
                                </strong>
                                {q.allergies.length > 0 && (
                                  <span
                                    className="size-2 shrink-0 rounded-full bg-pe-danger"
                                    title="Có ghi nhận dị ứng"
                                  />
                                )}
                              </span>
                              <span className="mt-0.5 flex items-center justify-between gap-1 text-xs text-pe-muted tabular-nums">
                                <span>{q.id}</span>
                                <span>{q.sentAt}</span>
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </aside>
              ) : (
                <button
                  type="button"
                  onClick={() => setQueueOpen(true)}
                  className="btn btn-outline min-h-10 shrink-0 self-start rounded-field px-3 py-2 text-xs"
                >
                  <ChevronRight aria-hidden className="size-4" /> Mở hàng đợi ({pendingList.length})
                </button>
              )}

              <div className="min-w-0 flex-1">
                {!cur ? (
                  <Empty title="Đã duyệt hết hàng chờ">
                    <p>Đơn mới của người dùng sẽ hiển thị tại đây.</p>
                  </Empty>
                ) : (
                  <div className="pharmacist-split">
                    {/* Column 1: CustomerContextCard + PrescriptionImageCanvas */}
                    <div className="min-w-0 space-y-3 xl:max-h-[calc(100dvh-88px)] xl:overflow-y-auto xl:pr-1">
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

                    <div className="flex min-w-0 flex-col overflow-hidden rounded-card border border-staff-border bg-staff-surface xl:max-h-[calc(100dvh-88px)]">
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

                      <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
                        {alertBannerContent}

                        <div className="overflow-x-auto rounded-field border border-staff-border">
                          <table className="w-full min-w-[460px] border-collapse text-left text-[13px]">
                            <thead className="sticky top-0 bg-staff-canvas">
                              <tr className="border-b border-staff-border text-xs font-semibold tracking-wide text-pe-muted uppercase">
                                <th scope="col" className="px-2.5 py-2">Thuốc &amp; Phân loại</th>
                                <th scope="col" className="px-2.5 py-2">Cách dùng trên đơn</th>
                                <th scope="col" className="px-2.5 py-2 text-right">SL kê</th>
                                <th scope="col" className="px-2.5 py-2 text-right">Tạm tính</th>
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
                                      "h-10 align-top",
                                      rowAllergy
                                        ? "bg-pe-danger-soft/50"
                                        : rowUnknown
                                          ? "bg-pe-amber-soft/45"
                                          : "hover:bg-staff-canvas/45",
                                    )}
                                  >
                                    <td className="px-2.5 py-1.5">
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
                                    <td className="px-2.5 py-1.5 text-[13px] leading-5 text-pe-body">
                                      {l.detail}
                                    </td>
                                    <td className="px-2.5 py-1.5 text-right font-semibold whitespace-nowrap text-pe-ink tabular-nums">
                                      {l.qty}
                                    </td>
                                    <td className="px-2.5 py-1.5 text-right font-semibold whitespace-nowrap text-pe-ink tabular-nums">
                                      {l.subtotal !== null ? money(l.subtotal) : "—"}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        <div>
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
                                  Ghi chú / lời dặn dược sĩ (bắt buộc khi Yêu cầu bổ sung)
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
                      </div>

                      {isPending && (
                        <div
                          className="flex flex-wrap items-center justify-between gap-2 border-t border-staff-border bg-staff-canvas/85 px-3.5 py-2.5"
                        >
                          <div className="flex flex-wrap items-center gap-3 text-xs">
                            <span className="text-pe-muted">
                              Tổng tham chiếu:{" "}
                              <strong className="text-sm text-pe-ink tabular-nums">
                                {referenceTotal !== null ? money(referenceTotal) : "—"}
                              </strong>
                            </span>
                            <span className="hidden text-pe-muted sm:inline">
                              <kbd className="rounded border border-staff-border bg-white px-1.5 py-0.5 font-semibold text-pe-ink">
                                Ctrl+Enter
                              </kbd>{" "}
                              duyệt
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              className="btn btn-outline min-h-9 px-3.5 py-1.5 text-sm"
                              disabled={!note.trim()}
                              onClick={() => decide(false)}
                            >
                              <MessageSquareWarning aria-hidden className="size-4" /> Yêu cầu bổ sung
                            </button>
                            <button
                              type="button"
                              className="btn btn-approve min-h-9 text-sm"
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
          )}
        </div>
      </div>
    </div>
  );
}
