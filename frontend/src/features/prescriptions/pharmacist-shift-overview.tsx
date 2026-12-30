"use client";

import { useEffect, useState } from "react";
import { Badge, Card, Empty, Notice } from "@/components/ui";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Info,
  Package,
  Printer,
  RotateCcw,
  Search,
  ShoppingCart,
  Thermometer,
} from "@/components/ui/icons";
import {
  ApiError,
  apiGetBranchShiftSummary,
  type ApiConsultation,
  type ApiPharmacistQueueEntry,
  type ApiShiftSummary,
} from "@/lib/api-client";
import { cx, money } from "@/lib/utils";
import { useStore } from "@/store";
import type { Order, Prescription } from "@/types";

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
}

function getTodayShiftBounds(): { from: string; to: string } {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
  return { from: start.toISOString(), to: end.toISOString() };
}

/**
 * Trang Tổng quan ca trực — chế độ API (100% dữ liệu thật từ backend).
 * Phân biệt rõ số đếm bằng 0, đang tải và "Chưa có dữ liệu".
 */
export function ApiPharmacistShiftOverview({
  token,
  branchId,
  branchName,
  queue,
  consultations,
  busy,
  onRefresh,
  onClaimPrescription,
  onOpenRxQueue,
  onOpenConsultations,
  onOpenTransfers,
  onOpenCounter,
  onOpenCatalog,
}: {
  token: string;
  branchId: string;
  branchName: string;
  queue: ApiPharmacistQueueEntry[];
  consultations: ApiConsultation[];
  busy: boolean;
  onRefresh: () => void;
  onClaimPrescription: (id: string) => void;
  onOpenRxQueue: () => void;
  onOpenConsultations: () => void;
  onOpenTransfers: () => void;
  onOpenCounter: () => void;
  onOpenCatalog: () => void;
}) {
  const [taskTab, setTaskTab] = useState<"review" | "packing">("review");
  const [shiftSummary, setShiftSummary] = useState<ApiShiftSummary | null>(null);
  const [shiftState, setShiftState] = useState<"idle" | "loading" | "ok" | "unavailable">("idle");
  const [shiftNote, setShiftNote] = useState("");

  useEffect(() => {
    if (!branchId) return;
    let active = true;
    const { from, to } = getTodayShiftBounds();
    apiGetBranchShiftSummary(token, branchId, { from, to, page: 0 })
      .then((res) => {
        if (!active) return;
        setShiftSummary(res);
        setShiftState("ok");
        setShiftNote("");
      })
      .catch((err: unknown) => {
        if (!active) return;
        setShiftSummary(null);
        setShiftState("unavailable");
        setShiftNote(
          err instanceof ApiError
            ? err.message
            : "Chưa có quyền COUNTER hoặc chưa lấy được tổng kết ca.",
        );
      });
    return () => {
      active = false;
    };
  }, [branchId, token]);

  const oldestRx = queue.length
    ? [...queue].sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0]
    : null;
  const openConsults = consultations.filter((c) => c.status === "CHO");
  const topQueue = queue.slice(0, 7);

  return (
    <div className="space-y-3">
      {/* Header & real shortcuts */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-card border border-staff-border bg-staff-surface px-4 py-3">
        <div>
          <h2 className="text-base font-bold text-pe-ink">Tổng quan ca trực</h2>
          <p className="text-xs text-pe-muted">
            Chi nhánh: <strong className="text-pe-ink">{branchName || "Chưa chọn chi nhánh"}</strong>{" "}
            · Dữ liệu trực tiếp từ máy chủ
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenCounter}
            className="btn btn-outline min-h-9 px-3 py-1.5 text-xs"
          >
            <ShoppingCart aria-hidden className="size-3.5" /> Thu tiền &amp; tổng kết ca
          </button>
          <button
            type="button"
            onClick={onOpenTransfers}
            className="btn btn-outline min-h-9 px-3 py-1.5 text-xs"
          >
            <Package aria-hidden className="size-3.5" /> Chuyển hàng nội bộ
          </button>
          <button
            type="button"
            onClick={onOpenCatalog}
            className="btn btn-outline min-h-9 px-3 py-1.5 text-xs"
          >
            <Search aria-hidden className="size-3.5" /> Tra cứu thuốc
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onRefresh}
            className="btn btn-primary min-h-9 px-3 py-1.5 text-xs"
          >
            <RotateCcw aria-hidden className="size-3.5" /> Tải lại
          </button>
        </div>
      </div>

      {/* 4 Priority KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={onOpenRxQueue}
          className="flex flex-col justify-between rounded-card border border-staff-border bg-staff-surface p-3.5 text-left transition-colors hover:border-pe-teal"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-pe-muted">Đơn thuốc ETC chờ duyệt</span>
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-pe-amber-soft text-pe-amber">
              <ClipboardCheck aria-hidden className="size-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-pe-ink tabular-nums">{queue.length} đơn</p>
          <p className="mt-1 text-xs text-pe-muted tabular-nums">
            {oldestRx ? `Cũ nhất từ ${formatTime(oldestRx.createdAt)}` : "Hàng chờ đang trống"}
          </p>
        </button>

        <div className="flex flex-col justify-between rounded-card border border-staff-border bg-staff-surface p-3.5">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-pe-muted">Đơn online chờ soạn</span>
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-staff-canvas text-pe-muted">
              <Package aria-hidden className="size-4" />
            </span>
          </div>
          <p className="mt-2 text-lg font-bold text-pe-muted">Chưa có dữ liệu</p>
          <p className="mt-1 text-xs text-pe-muted">Cần API hàng đợi soạn đơn theo chi nhánh</p>
        </div>

        <div className="flex flex-col justify-between rounded-card border border-staff-border bg-staff-surface p-3.5">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-pe-muted">Lô cận hạn dưới 3 tháng</span>
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-staff-canvas text-pe-muted">
              <Clock aria-hidden className="size-4" />
            </span>
          </div>
          <p className="mt-2 text-lg font-bold text-pe-muted">Chưa có dữ liệu</p>
          <p className="mt-1 text-xs text-pe-muted">Quản lý hạn lô hiện nằm tại /admin</p>
        </div>

        <div className="flex flex-col justify-between rounded-card border border-staff-border bg-staff-surface p-3.5">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-pe-muted">Thuốc chạm mức tồn tối thiểu</span>
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-staff-canvas text-pe-muted">
              <AlertTriangle aria-hidden className="size-4" />
            </span>
          </div>
          <p className="mt-2 text-lg font-bold text-pe-muted">Chưa có dữ liệu</p>
          <p className="mt-1 text-xs text-pe-muted">Cần API cảnh báo ngưỡng tồn kho</p>
        </div>
      </div>

      {/* Work Area 65% / 35% */}
      <div className="grid items-start gap-3 xl:grid-cols-[65fr_35fr]">
        {/* Left 65%: Priority Work Queue */}
        <section
          aria-label="Hàng đợi việc cần làm"
          className="min-w-0 rounded-card border border-staff-border bg-staff-surface p-3.5"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-staff-border pb-2.5">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Loại việc cần làm">
              <button
                type="button"
                aria-pressed={taskTab === "review"}
                onClick={() => setTaskTab("review")}
                className={cx(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                  taskTab === "review"
                    ? "bg-pe-teal text-white"
                    : "bg-staff-canvas text-pe-body hover:bg-pe-teal-soft hover:text-pe-teal",
                )}
              >
                Đơn chờ duyệt <span className="tabular-nums">({queue.length})</span>
              </button>
              <button
                type="button"
                aria-pressed={taskTab === "packing"}
                onClick={() => setTaskTab("packing")}
                className={cx(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                  taskTab === "packing"
                    ? "bg-pe-teal text-white"
                    : "bg-staff-canvas text-pe-body hover:bg-pe-teal-soft hover:text-pe-teal",
                )}
              >
                Đơn chờ đóng gói
              </button>
            </div>
            {openConsults.length > 0 && (
              <button
                type="button"
                onClick={onOpenConsultations}
                className="text-xs font-semibold text-pe-teal hover:underline"
              >
                {openConsults.length} tư vấn đang chờ →
              </button>
            )}
          </div>

          {taskTab === "packing" ? (
            <Empty title="Chưa có dữ liệu đơn chờ đóng gói">
              <p>Hàng đợi soạn đơn theo chi nhánh chưa có API cho vai trò dược sĩ.</p>
            </Empty>
          ) : !topQueue.length ? (
            <Empty title="Không có đơn nào chờ duyệt">
              <p>Các hồ sơ mới khách hàng xác nhận sẽ hiển thị tại đây.</p>
            </Empty>
          ) : (
            <div className="overflow-x-auto rounded-field border border-staff-border">
              <table className="w-full min-w-[540px] border-collapse text-left text-[13px]">
                <thead className="bg-staff-canvas">
                  <tr className="border-b border-staff-border text-xs font-semibold tracking-wide text-pe-muted uppercase">
                    <th scope="col" className="px-2.5 py-2">Loại việc</th>
                    <th scope="col" className="px-2.5 py-2">Mã hồ sơ</th>
                    <th scope="col" className="px-2.5 py-2">Gửi lúc</th>
                    <th scope="col" className="px-2.5 py-2">Trạng thái</th>
                    <th scope="col" className="px-2.5 py-2 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-staff-border">
                  {topQueue.map((entry) => (
                    <tr key={entry.id} className="h-11 hover:bg-staff-canvas/45">
                      <td className="px-2.5 py-1.5 font-semibold text-pe-ink">
                        {entry.type === "PHIEU_DUOC_SI" ? "Phiếu dược sĩ" : "Đơn bác sĩ"}
                      </td>
                      <td className="px-2.5 py-1.5 text-pe-body tabular-nums">
                        {entry.id.slice(0, 8)} · v{entry.version}
                      </td>
                      <td className="px-2.5 py-1.5 text-pe-muted tabular-nums">
                        {formatTime(entry.createdAt)}
                      </td>
                      <td className="px-2.5 py-1.5">
                        <Badge tone="amber">Chờ duyệt</Badge>
                      </td>
                      <td className="px-2.5 py-1.5 text-right">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onClaimPrescription(entry.id)}
                          className="btn btn-primary min-h-8 px-3 py-1 text-xs"
                        >
                          Nhận xử lý ngay
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right 35%: GPP & Shift Summary */}
        <div className="min-w-0 space-y-3">
          <Card className="border-staff-border p-3.5 shadow-none">
            <h3 className="mb-2 flex items-center gap-1.5 border-b border-staff-border pb-2 text-sm font-bold text-pe-ink">
              <Thermometer aria-hidden className="size-4 text-pe-teal" />
              Nhiệt độ và độ ẩm (GPP)
            </h3>
            <p className="text-xs text-pe-muted">
              Chưa có dữ liệu. Nhật ký nhiệt độ/độ ẩm cần API lưu trữ GPP riêng trước khi ghi nhận.
            </p>
          </Card>

          <Card className="border-staff-border p-3.5 shadow-none">
            <h3 className="mb-2 flex items-center gap-1.5 border-b border-staff-border pb-2 text-sm font-bold text-pe-ink">
              <Info aria-hidden className="size-4 text-pe-teal" />
              Thông báo chuyên môn &amp; thu hồi thuốc
            </h3>
            <p className="text-xs text-pe-muted">Chưa có thông báo mới từ máy chủ.</p>
          </Card>

          <Card className="border-staff-border p-3.5 shadow-none">
            <h3 className="mb-2.5 flex items-center gap-1.5 border-b border-staff-border pb-2 text-sm font-bold text-pe-ink">
              <ShoppingCart aria-hidden className="size-4 text-pe-teal" />
              Tóm tắt ca hiện tại (hôm nay)
            </h3>

            {!branchId ? (
              <p className="text-xs text-pe-muted">Chọn chi nhánh trên thanh trên cùng để xem tổng kết ca.</p>
            ) : shiftState === "unavailable" ? (
              <p className="text-xs text-pe-muted">{shiftNote || "Chưa có dữ liệu tổng kết ca."}</p>
            ) : shiftSummary ? (
              <div className="space-y-2 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-pe-muted">Tổng đã thu</span>
                  <strong className="text-sm text-pe-ink">
                    {money(Number(shiftSummary.totals.total))}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-pe-muted">Tiền mặt</span>
                  <span className="font-semibold text-pe-ink">
                    {money(Number(shiftSummary.totals.cash))}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-pe-muted">Chuyển khoản</span>
                  <span className="font-semibold text-pe-ink">
                    {money(Number(shiftSummary.totals.transfer))}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-pe-muted">Số phiếu thu</span>
                  <span className="font-semibold text-pe-ink">{shiftSummary.totals.receipts}</span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-pe-muted">Đang tải dữ liệu ca hiện tại...</p>
            )}

            <button
              type="button"
              onClick={onOpenCounter}
              className="btn btn-outline mt-3 min-h-9 w-full px-3 py-1.5 text-xs"
            >
              Kết ca &amp; Bàn giao <ArrowRight aria-hidden className="size-3.5" />
            </button>
          </Card>
        </div>
      </div>
    </div>
  );
}

interface GppEntry {
  zone: "Quầy thuốc" | "Tủ lạnh";
  period: "Sáng" | "Chiều";
  temp: number | null;
  humidity: number | null;
}

const DEMO_NOTICES = [
  {
    id: "tb-01",
    title: "Rà soát hạn dùng lô nhóm kháng sinh (Minh họa)",
    source: "Nội bộ chi nhánh (Minh họa)",
    at: "29/12/2026, 08:10",
    detail: "Kiểm tra điều kiện xuất FEFO đối với các lô còn dưới 3 tháng hạn sử dụng tại quầy.",
  },
  {
    id: "tb-02",
    title: "Lưu ý kiểm tra trùng hoạt chất Paracetamol (Minh họa)",
    source: "Hội đồng chuyên môn (Minh họa)",
    at: "28/12/2026, 15:30",
    detail: "Luôn đối chiếu các thuốc phối hợp giảm đau hạ sốt trong tủ thuốc đang dùng của khách.",
  },
];

function checkGppOk(entry: GppEntry): boolean | null {
  if (entry.temp === null || entry.humidity === null) return null;
  if (entry.zone === "Tủ lạnh") return entry.temp >= 2 && entry.temp <= 8 && entry.humidity <= 80;
  return entry.temp <= 30 && entry.humidity <= 75;
}

/**
 * Trang Tổng quan ca trực — chế độ Demo (gắn nhãn Dữ liệu minh họa).
 */
export function DemoPharmacistShiftOverview({
  branchName,
  pendingPrescriptions,
  approvedCount,
  orders,
  onOpenPrescription,
  onOpenVerifyTab,
  onOpenInventoryTab,
  onOpenCatalogTab,
}: {
  branchName: string;
  pendingPrescriptions: Prescription[];
  approvedCount: number;
  orders: Order[];
  onOpenPrescription: (id: string) => void;
  onOpenVerifyTab: () => void;
  onOpenInventoryTab: () => void;
  onOpenCatalogTab: () => void;
}) {
  const { notify } = useStore();
  const [taskTab, setTaskTab] = useState<"review" | "packing">("review");
  const [gppList, setGppList] = useState<GppEntry[]>([
    { zone: "Quầy thuốc", period: "Sáng", temp: 24.5, humidity: 62 },
    { zone: "Quầy thuốc", period: "Chiều", temp: null, humidity: null },
    { zone: "Tủ lạnh", period: "Sáng", temp: 4.2, humidity: 58 },
  ]);
  const [gppFormOpen, setGppFormOpen] = useState(false);
  const [gppZone, setGppZone] = useState<"Quầy thuốc" | "Tủ lạnh">("Quầy thuốc");
  const [gppPeriod, setGppPeriod] = useState<"Sáng" | "Chiều">("Chiều");
  const [gppTemp, setGppTemp] = useState("25.0");
  const [gppHum, setGppHum] = useState("60");
  const [expandedNotice, setExpandedNotice] = useState<string | null>(null);
  const [handoverOpen, setHandoverOpen] = useState(false);

  const packingOrders = orders.filter((o) => o.status === "preparing");
  const oldestPending = pendingPrescriptions[0] ?? null;

  function saveGpp(e: React.FormEvent) {
    e.preventDefault();
    const t = Number(gppTemp);
    const h = Number(gppHum);
    if (!Number.isFinite(t) || !Number.isFinite(h)) return;
    setGppList((prev) => {
      const idx = prev.findIndex((x) => x.zone === gppZone && x.period === gppPeriod);
      const nextItem: GppEntry = { zone: gppZone, period: gppPeriod, temp: t, humidity: h };
      if (idx >= 0) {
        return prev.map((x, i) => (i === idx ? nextItem : x));
      }
      return [...prev, nextItem];
    });
    setGppFormOpen(false);
    notify(`Đã ghi nhận chỉ số ${gppZone} (${gppPeriod}) — dữ liệu minh họa.`);
  }

  return (
    <div className="space-y-3">
      {/* Header & Shortcuts */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-card border border-staff-border bg-staff-surface px-4 py-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold text-pe-ink">Tổng quan ca trực</h2>
            <Badge tone="amber">Dữ liệu minh họa</Badge>
          </div>
          <p className="mt-0.5 text-xs text-pe-muted">
            Chi nhánh: <strong className="text-pe-ink">{branchName}</strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => notify("Tạo đơn tại quầy (F1) cần tích hợp Web POS.")}
            className="btn btn-primary min-h-9 px-3 py-1.5 text-xs"
          >
            Tạo đơn tại quầy (F1)
          </button>
          <button
            type="button"
            onClick={onOpenCatalogTab}
            className="btn btn-outline min-h-9 px-3 py-1.5 text-xs"
          >
            <Search aria-hidden className="size-3.5" /> Tra cứu thuốc / tương tác
          </button>
          <button
            type="button"
            onClick={onOpenInventoryTab}
            className="btn btn-outline min-h-9 px-3 py-1.5 text-xs"
          >
            <Package aria-hidden className="size-3.5" /> Phiếu nhập / chuyển kho
          </button>
          <button
            type="button"
            onClick={() => notify("In lại tem liều dùng (mô phỏng — dữ liệu minh họa).")}
            className="btn btn-outline min-h-9 px-3 py-1.5 text-xs"
          >
            <Printer aria-hidden className="size-3.5" /> In lại tem liều dùng
          </button>
        </div>
      </div>

      {/* 4 Priority KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={onOpenVerifyTab}
          className="flex flex-col justify-between rounded-card border border-staff-border bg-staff-surface p-3.5 text-left transition-colors hover:border-pe-teal"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-pe-muted">Đơn thuốc ETC chờ duyệt</span>
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-pe-amber-soft text-pe-amber">
              <ClipboardCheck aria-hidden className="size-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-pe-ink tabular-nums">
            {pendingPrescriptions.length} đơn
          </p>
          <p className="mt-1 text-xs text-pe-muted tabular-nums">
            {oldestPending ? `Lâu nhất: ${oldestPending.sentAt}` : "Không còn đơn chờ"}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setTaskTab("packing")}
          className="flex flex-col justify-between rounded-card border border-staff-border bg-staff-surface p-3.5 text-left transition-colors hover:border-pe-teal"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-pe-muted">Đơn online chờ soạn</span>
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-pe-teal-soft text-pe-teal">
              <Package aria-hidden className="size-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-pe-teal tabular-nums">
            {packingOrders.length} đơn cần soạn
          </p>
          <p className="mt-1 text-xs text-pe-muted">Dữ liệu minh họa</p>
        </button>

        <button
          type="button"
          onClick={onOpenInventoryTab}
          className="flex flex-col justify-between rounded-card border border-staff-border bg-staff-surface p-3.5 text-left transition-colors hover:border-pe-teal"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-pe-muted">Lô cận hạn dưới 3 tháng</span>
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-pe-amber-soft text-pe-amber">
              <Clock aria-hidden className="size-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-pe-amber tabular-nums">5 lô</p>
          <p className="mt-1 text-xs text-pe-muted">Số liệu minh họa</p>
        </button>

        <button
          type="button"
          onClick={onOpenInventoryTab}
          className="flex flex-col justify-between rounded-card border border-pe-danger/35 bg-pe-danger-soft/35 p-3.5 text-left transition-colors hover:border-pe-danger"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-pe-danger">
              Thuốc chạm mức tồn tối thiểu
            </span>
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-pe-danger text-white">
              <AlertTriangle aria-hidden className="size-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-pe-danger tabular-nums">12 mã</p>
          <p className="mt-1 text-xs text-pe-danger">Số liệu minh họa</p>
        </button>
      </div>

      {/* Work Area 65% / 35% */}
      <div className="grid items-start gap-3 xl:grid-cols-[65fr_35fr]">
        {/* Left 65%: Priority Work Queue */}
        <section
          aria-label="Hàng đợi việc cần làm"
          className="min-w-0 rounded-card border border-staff-border bg-staff-surface p-3.5"
        >
          <div className="mb-3 flex flex-wrap gap-1.5 border-b border-staff-border pb-2.5" role="group">
            <button
              type="button"
              aria-pressed={taskTab === "review"}
              onClick={() => setTaskTab("review")}
              className={cx(
                "inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                taskTab === "review"
                  ? "bg-pe-teal text-white"
                  : "bg-staff-canvas text-pe-body hover:bg-pe-teal-soft hover:text-pe-teal",
              )}
            >
              Đơn chờ duyệt <span className="tabular-nums">({pendingPrescriptions.length})</span>
            </button>
            <button
              type="button"
              aria-pressed={taskTab === "packing"}
              onClick={() => setTaskTab("packing")}
              className={cx(
                "inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                taskTab === "packing"
                  ? "bg-pe-teal text-white"
                  : "bg-staff-canvas text-pe-body hover:bg-pe-teal-soft hover:text-pe-teal",
              )}
            >
              Đơn chờ đóng gói <span className="tabular-nums">({packingOrders.length})</span>
            </button>
          </div>

          {taskTab === "review" ? (
            !pendingPrescriptions.length ? (
              <Empty title="Đã duyệt hết hàng chờ" />
            ) : (
              <div className="overflow-x-auto rounded-field border border-staff-border">
                <table className="w-full min-w-[540px] border-collapse text-left text-[13px]">
                  <thead className="bg-staff-canvas">
                    <tr className="border-b border-staff-border text-xs font-semibold tracking-wide text-pe-muted uppercase">
                      <th scope="col" className="px-2.5 py-2">Loại việc</th>
                      <th scope="col" className="px-2.5 py-2">Mã / Người bệnh</th>
                      <th scope="col" className="px-2.5 py-2">Thời gian gửi</th>
                      <th scope="col" className="px-2.5 py-2">Trạng thái</th>
                      <th scope="col" className="px-2.5 py-2 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-staff-border">
                    {pendingPrescriptions.slice(0, 7).map((p) => (
                      <tr key={p.id} className="h-11 hover:bg-staff-canvas/45">
                        <td className="px-2.5 py-1.5 font-semibold text-pe-ink">
                          {p.kind === "pharmacist_note" ? "Phiếu tư vấn" : "Đơn bác sĩ"}
                        </td>
                        <td className="px-2.5 py-1.5">
                          <span className="font-semibold text-pe-ink tabular-nums">{p.id}</span>
                          <span className="block text-xs text-pe-muted">{p.patient}</span>
                        </td>
                        <td className="px-2.5 py-1.5 text-pe-muted tabular-nums">{p.sentAt}</td>
                        <td className="px-2.5 py-1.5">
                          <Badge tone="amber">Chờ duyệt</Badge>
                        </td>
                        <td className="px-2.5 py-1.5 text-right">
                          <button
                            type="button"
                            onClick={() => onOpenPrescription(p.id)}
                            className="btn btn-primary min-h-8 px-3 py-1 text-xs"
                          >
                            Nhận xử lý ngay
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : !packingOrders.length ? (
            <Empty title="Không có đơn online chờ soạn" />
          ) : (
            <div className="overflow-x-auto rounded-field border border-staff-border">
              <table className="w-full min-w-[520px] border-collapse text-left text-[13px]">
                <thead className="bg-staff-canvas">
                  <tr className="border-b border-staff-border text-xs font-semibold tracking-wide text-pe-muted uppercase">
                    <th scope="col" className="px-2.5 py-2">Mã đơn</th>
                    <th scope="col" className="px-2.5 py-2">Cách nhận</th>
                    <th scope="col" className="px-2.5 py-2">Số dòng</th>
                    <th scope="col" className="px-2.5 py-2">Trạng thái</th>
                    <th scope="col" className="px-2.5 py-2 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-staff-border">
                  {packingOrders.map((o) => (
                    <tr key={o.id} className="h-11 hover:bg-staff-canvas/45">
                      <td className="px-2.5 py-1.5 font-semibold text-pe-ink tabular-nums">
                        {o.id}
                      </td>
                      <td className="px-2.5 py-1.5 text-pe-body">
                        {o.method === "pickup" ? "Nhận tại quầy" : "Giao hàng"}
                      </td>
                      <td className="px-2.5 py-1.5 tabular-nums">{o.items.length} món</td>
                      <td className="px-2.5 py-1.5">
                        <Badge tone="teal">Đang chuẩn bị</Badge>
                      </td>
                      <td className="px-2.5 py-1.5 text-right">
                        <button
                          type="button"
                          onClick={() => notify(`Mở soạn đơn ${o.id} (cần kết nối API kho).`)}
                          className="btn btn-outline min-h-8 px-3 py-1 text-xs"
                        >
                          Xem chi tiết
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right 35%: GPP & Shift Summary */}
        <div className="min-w-0 space-y-3">
          {/* Block 1: GPP Temp & Humidity */}
          <Card className="border-staff-border p-3.5 shadow-none">
            <div className="mb-2 flex items-center justify-between gap-2 border-b border-staff-border pb-2">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-pe-ink">
                <Thermometer aria-hidden className="size-4 text-pe-teal" />
                Nhiệt độ và độ ẩm
              </h3>
              <button
                type="button"
                onClick={() => setGppFormOpen((v) => !v)}
                className="text-xs font-semibold text-pe-teal hover:underline"
              >
                {gppFormOpen ? "Đóng" : "Nhập chỉ số ngay"}
              </button>
            </div>

            <ul className="space-y-1.5 text-xs">
              {gppList.map((item) => {
                const ok = checkGppOk(item);
                return (
                  <li
                    key={`${item.zone}-${item.period}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-staff-canvas/60 px-2.5 py-1.5"
                  >
                    <span className="font-semibold text-pe-ink">
                      {item.zone} · {item.period}
                    </span>
                    {ok === null ? (
                      <span className="text-pe-muted">Chưa ghi nhận</span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <span>
                          {item.temp} °C · {item.humidity}%
                        </span>
                        <Badge tone={ok ? "teal" : "danger"}>{ok ? "Đạt" : "Vượt ngưỡng"}</Badge>
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>

            {gppFormOpen && (
              <form onSubmit={saveGpp} className="mt-2.5 space-y-2 border-t border-staff-border pt-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <select
                    className="field min-h-8 py-1 text-xs"
                    value={gppZone}
                    onChange={(e) => setGppZone(e.target.value as "Quầy thuốc" | "Tủ lạnh")}
                  >
                    <option value="Quầy thuốc">Quầy thuốc</option>
                    <option value="Tủ lạnh">Tủ lạnh</option>
                  </select>
                  <select
                    className="field min-h-8 py-1 text-xs"
                    value={gppPeriod}
                    onChange={(e) => setGppPeriod(e.target.value as "Sáng" | "Chiều")}
                  >
                    <option value="Sáng">Sáng</option>
                    <option value="Chiều">Chiều</option>
                  </select>
                  <input
                    type="number"
                    step="0.1"
                    aria-label="Nhiệt độ"
                    className="field min-h-8 py-1 text-xs tabular-nums"
                    placeholder="°C"
                    value={gppTemp}
                    onChange={(e) => setGppTemp(e.target.value)}
                  />
                  <input
                    type="number"
                    aria-label="Độ ẩm"
                    className="field min-h-8 py-1 text-xs tabular-nums"
                    placeholder="%"
                    value={gppHum}
                    onChange={(e) => setGppHum(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-primary min-h-8 w-full py-1 text-xs">
                  Lưu chỉ số GPP (Minh họa)
                </button>
              </form>
            )}
          </Card>

          {/* Block 2: Clinical Notices & Recalls */}
          <Card className="border-staff-border p-3.5 shadow-none">
            <h3 className="mb-2 flex items-center gap-1.5 border-b border-staff-border pb-2 text-sm font-bold text-pe-ink">
              <Info aria-hidden className="size-4 text-pe-teal" />
              Thông báo chuyên môn &amp; thu hồi
            </h3>
            <ul className="space-y-1.5 text-xs">
              {DEMO_NOTICES.map((n) => {
                const open = expandedNotice === n.id;
                return (
                  <li key={n.id} className="rounded-lg border border-staff-border bg-staff-canvas/45 p-2.5">
                    <button
                      type="button"
                      onClick={() => setExpandedNotice(open ? null : n.id)}
                      className="w-full text-left font-semibold text-pe-ink hover:text-pe-teal"
                    >
                      {n.title}
                    </button>
                    <p className="mt-0.5 text-pe-muted tabular-nums">
                      {n.source} · {n.at}
                    </p>
                    {open && <p className="mt-1.5 text-pe-body">{n.detail}</p>}
                  </li>
                );
              })}
            </ul>
          </Card>

          {/* Block 3: Current Shift Summary */}
          <Card className="border-staff-border p-3.5 shadow-none">
            <h3 className="mb-2 flex items-center gap-1.5 border-b border-staff-border pb-2 text-sm font-bold text-pe-ink">
              <ShoppingCart aria-hidden className="size-4 text-pe-teal" />
              Tóm tắt ca hiện tại (Minh họa)
            </h3>
            <div className="space-y-1.5 text-xs tabular-nums">
              <div className="flex justify-between">
                <span className="text-pe-muted">Đơn đã duyệt</span>
                <strong className="text-pe-ink">{approvedCount} đơn</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-pe-muted">Tiền mặt (minh họa)</span>
                <span className="font-semibold text-pe-ink">{money(450000)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-pe-muted">Chuyển khoản (minh họa)</span>
                <span className="font-semibold text-pe-ink">{money(320000)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setHandoverOpen((v) => !v)}
              className="btn btn-outline mt-3 min-h-9 w-full px-3 py-1.5 text-xs"
            >
              <CheckCircle2 aria-hidden className="size-3.5" /> Kết ca &amp; Bàn giao
            </button>

            {handoverOpen && (
              <div className="mt-2.5">
                <Notice tone="tint" title="Rà soát bàn giao ca (Minh họa)">
                  Còn <strong>{pendingPrescriptions.length}</strong> đơn chờ duyệt và{" "}
                  <strong>{packingOrders.length}</strong> đơn đang chuẩn bị. Ghi đủ chỉ số GPP trước
                  khi bàn giao.
                </Notice>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
