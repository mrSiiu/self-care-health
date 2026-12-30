"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Badge, Card, Empty, Field, Notice } from "@/components/ui";
import {
  FileText,
  Package,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "@/components/ui/icons";
import {
  ApiError,
  apiCreateBranchAssistedOrder,
  apiCreateBranchTransfer,
  apiDownloadBranchInvoicePdf,
  apiGetBranchInvoice,
  apiGetBranchShiftSummary,
  apiIssueBranchInvoice,
  apiListBranchTransfers,
  apiLookupBranchCustomer,
  apiRecordBranchReceipt,
  apiTransitionBranchTransfer,
  type ApiAssistedOrderItem,
  type ApiAssistedOrderProposal,
  type ApiBranch,
  type ApiBranchCustomerLookup,
  type ApiCounterReceipt,
  type ApiInvoice,
  type ApiShiftSummary,
  type ApiTransfer,
  type ApiTransferState,
} from "@/lib/api-client";
import { dmy, money } from "@/lib/utils";

const TRANSFER_BADGE: Record<ApiTransferState, { label: string; tone: "gray" | "amber" | "teal" | "danger" }> = {
  DRAFT: { label: "Nháp", tone: "gray" },
  IN_TRANSIT: { label: "Đang chuyển", tone: "amber" },
  RECEIVED: { label: "Đã nhận", tone: "teal" },
  CANCELLED: { label: "Đã hủy", tone: "danger" },
};

const INVOICE_BADGE: Record<string, { label: string; tone: "gray" | "amber" | "teal" }> = {
  PENDING: { label: "Chờ xử lý (chưa có gateway)", tone: "gray" },
  RETRYABLE: { label: "Cần thử lại", tone: "amber" },
  ISSUED: { label: "Đã phát hành", tone: "teal" },
};

function newIdemKey(): string {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `idem-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function NoBranchPrompt() {
  return (
    <Notice tone="amber" title="Chưa chọn chi nhánh làm việc">
      Vui lòng chọn chi nhánh ở thanh trên cùng để sử dụng chức năng vận hành chi nhánh.
    </Notice>
  );
}

/** 1. Tra khách & đơn cũ (POST /pharmacist/branches/{branch}/customers/lookup — quyền LOOKUP) */
export function BranchLookupPanel({ token, branchId }: { token: string; branchId: string }) {
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<ApiBranchCustomerLookup | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!branchId) return <NoBranchPrompt />;

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = phone.trim();
    if (!cleaned) return;
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const data = await apiLookupBranchCustomer(token, branchId, cleaned);
      setResult(data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Không tra cứu được khách hàng. Kiểm tra số E.164 và quyền LOOKUP.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <Card className="border-staff-border p-4 shadow-none">
        <h2 className="text-base font-bold text-pe-ink">Tra khách và đơn cũ theo chi nhánh</h2>
        <p className="mt-1 text-xs text-pe-muted">
          Chỉ trả hồ sơ khớp chính xác số điện thoại đã xác minh (E.164, ví dụ <code>+84901234567</code>)
          và khách còn đồng ý hỗ trợ tại chi nhánh. Số điện thoại chỉ gửi trong body API, không đưa lên URL.
        </p>

        <form onSubmit={handleLookup} className="mt-3 flex flex-wrap items-end gap-2">
          <Field label="Số điện thoại (E.164)" className="min-w-[240px] flex-1">
            <input
              type="tel"
              inputMode="tel"
              autoComplete="off"
              className="field min-h-10 py-2 text-sm tabular-nums"
              placeholder="+84901234567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </Field>
          <button
            type="submit"
            disabled={busy || !phone.trim()}
            className="btn btn-primary min-h-10 px-4 py-2 text-sm"
          >
            <Search aria-hidden className="size-4" />
            {busy ? "Đang tra..." : "Tra cứu"}
          </button>
        </form>
      </Card>

      {error && (
        <Notice tone="danger" title="Không thể tra cứu">
          {error}
        </Notice>
      )}

      {result && (
        <Card className="border-staff-border p-4 shadow-none">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2 border-b border-staff-border pb-3">
            <div>
              <p className="text-xs font-semibold tracking-wide text-pe-muted uppercase">
                Khách hàng khớp hồ sơ
              </p>
              <h3 className="mt-0.5 text-lg font-bold text-pe-ink">{result.customer.name}</h3>
              <p className="text-xs text-pe-muted tabular-nums">
                Mã khách: {result.customer.id} · SĐT: {result.customer.maskedPhone}
              </p>
            </div>
            <Badge tone="teal">Đã ghi nhật ký truy cập</Badge>
          </div>

          {!result.orders.length ? (
            <Empty title="Chưa có đơn nào tại chi nhánh này" />
          ) : (
            <div className="overflow-x-auto rounded-field border border-staff-border">
              <table className="w-full min-w-[560px] border-collapse text-left text-[13px]">
                <thead className="bg-staff-canvas">
                  <tr className="border-b border-staff-border text-xs font-semibold tracking-wide text-pe-muted uppercase">
                    <th scope="col" className="px-2.5 py-2">Mã đơn</th>
                    <th scope="col" className="px-2.5 py-2">Ngày tạo</th>
                    <th scope="col" className="px-2.5 py-2">Trạng thái</th>
                    <th scope="col" className="px-2.5 py-2">Sản phẩm</th>
                    <th scope="col" className="px-2.5 py-2 text-right">Tổng tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-staff-border">
                  {result.orders.map((ord) => (
                    <tr key={ord.id} className="h-10 align-top">
                      <td className="px-2.5 py-1.5 font-semibold text-pe-ink tabular-nums">
                        {ord.id.slice(0, 8)}
                      </td>
                      <td className="px-2.5 py-1.5 text-pe-muted tabular-nums">
                        {new Date(ord.createdAt).toLocaleString("vi-VN")}
                      </td>
                      <td className="px-2.5 py-1.5">
                        <Badge tone="gray">{ord.status}</Badge>
                      </td>
                      <td className="px-2.5 py-1.5 text-pe-body">
                        {ord.products.length ? ord.products.join(", ") : "—"}
                      </td>
                      <td className="px-2.5 py-1.5 text-right font-semibold text-pe-ink tabular-nums">
                        {money(Number(ord.total))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

function defaultShiftRange(): { from: string; to: string } {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const datePart = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return {
    from: `${datePart}T00:00`,
    to: `${datePart}T23:59`,
  };
}

/** 2. Thu tiền, hóa đơn & tổng kết ca (quyền COUNTER / INVOICE) */
export function BranchCounterPanel({ token, branchId }: { token: string; branchId: string }) {
  const [orderId, setOrderId] = useState("");
  const [cash, setCash] = useState("0");
  const [transfer, setTransfer] = useState("0");
  const [transferRef, setTransferRef] = useState("");
  const [receipt, setReceipt] = useState<ApiCounterReceipt | null>(null);
  const [receiptBusy, setReceiptBusy] = useState(false);

  const [invoiceOrderId, setInvoiceOrderId] = useState("");
  const [invoice, setInvoice] = useState<ApiInvoice | null>(null);
  const [invoiceBusy, setInvoiceBusy] = useState(false);

  const initialRange = defaultShiftRange();
  const [shiftFrom, setShiftFrom] = useState(initialRange.from);
  const [shiftTo, setShiftTo] = useState(initialRange.to);
  const [shiftPage, setShiftPage] = useState(0);
  const [shift, setShift] = useState<ApiShiftSummary | null>(null);
  const [shiftBusy, setShiftBusy] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  if (!branchId) return <NoBranchPrompt />;

  async function submitReceipt(e: React.FormEvent) {
    e.preventDefault();
    const id = orderId.trim();
    if (!id) return;
    setReceiptBusy(true);
    setError("");
    setNotice("");
    setReceipt(null);
    const cashVal = Number(cash);
    const transferVal = Number(transfer);
    try {
      const saved = await apiRecordBranchReceipt(token, branchId, id, {
        cash: cashVal,
        transfer: transferVal,
        transferReference: transferVal > 0 ? transferRef.trim() || null : null,
      });
      setReceipt(saved);
      setInvoiceOrderId((prev) => prev || id);
      setNotice("Đã ghi nhận phiếu thu xác nhận.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không ghi nhận được phiếu thu.");
    } finally {
      setReceiptBusy(false);
    }
  }

  async function handleInvoice(action: "issue" | "read" | "pdf") {
    const id = invoiceOrderId.trim();
    if (!id) return;
    setInvoiceBusy(true);
    setError("");
    setNotice("");
    try {
      if (action === "pdf") {
        const blob = await apiDownloadBranchInvoicePdf(token, branchId, id);
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `hoa-don-${id.slice(0, 8)}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const res =
          action === "issue"
            ? await apiIssueBranchInvoice(token, branchId, id)
            : await apiGetBranchInvoice(token, branchId, id);
        setInvoice(res);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không thao tác được với hóa đơn.");
    } finally {
      setInvoiceBusy(false);
    }
  }

  async function loadShift(page = 0) {
    setShiftBusy(true);
    setError("");
    try {
      const fromIso = new Date(shiftFrom).toISOString();
      const toIso = new Date(shiftTo).toISOString();
      const summary = await apiGetBranchShiftSummary(token, branchId, {
        from: fromIso,
        to: toIso,
        page,
      });
      setShiftPage(page);
      setShift(summary);
    } catch (err) {
      setShift(null);
      setError(err instanceof ApiError ? err.message : "Không tải được tổng kết ca.");
    } finally {
      setShiftBusy(false);
    }
  }

  const transferAmount = Number(transfer);

  return (
    <div className="space-y-3">
      {error && (
        <Notice tone="danger" title="Không thể thực hiện">
          {error}
        </Notice>
      )}
      {notice && <Notice tone="teal">{notice}</Notice>}

      <div className="grid items-start gap-3 lg:grid-cols-2">
        {/* Ghi phiếu thu */}
        <Card className="border-staff-border p-4 shadow-none">
          <h2 className="text-base font-bold text-pe-ink">Ghi phiếu thu (đơn HOAN_TAT)</h2>
          <p className="mt-1 text-xs text-pe-muted">
            Yêu cầu quyền <code>COUNTER</code>. Tổng tiền mặt + chuyển khoản phải khớp tổng tiền đơn hàng.
          </p>
          <form onSubmit={submitReceipt} className="mt-3 space-y-2.5">
            <Field label="Mã đơn hàng (UUID)">
              <input
                className="field min-h-9 py-1.5 text-sm tabular-nums"
                placeholder="UUID đơn đã HOAN_TAT"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
              />
            </Field>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Field label="Tiền mặt (đ)">
                <input
                  type="number"
                  min={0}
                  step={1}
                  className="field min-h-9 py-1.5 text-sm tabular-nums"
                  value={cash}
                  onChange={(e) => setCash(e.target.value)}
                />
              </Field>
              <Field label="Chuyển khoản (đ)">
                <input
                  type="number"
                  min={0}
                  step={1}
                  className="field min-h-9 py-1.5 text-sm tabular-nums"
                  value={transfer}
                  onChange={(e) => setTransfer(e.target.value)}
                />
              </Field>
            </div>
            {transferAmount > 0 && (
              <Field label="Mã đối soát chuyển khoản">
                <input
                  className="field min-h-9 py-1.5 text-sm"
                  maxLength={80}
                  placeholder="Mã giao dịch ngân hàng..."
                  value={transferRef}
                  onChange={(e) => setTransferRef(e.target.value)}
                />
              </Field>
            )}
            <button
              type="submit"
              disabled={receiptBusy || !orderId.trim()}
              className="btn btn-primary min-h-10 text-sm"
            >
              {receiptBusy ? "Đang lưu..." : "Xác nhận phiếu thu"}
            </button>
          </form>

          {receipt && (
            <div className="mt-3 rounded-field border border-staff-border bg-staff-canvas/60 p-3 text-xs text-pe-ink tabular-nums">
              <p className="font-bold">Phiếu thu {receipt.id.slice(0, 8)}</p>
              <p className="mt-1">
                Tiền mặt: {money(Number(receipt.cash))} · Chuyển khoản: {money(Number(receipt.transfer))}
              </p>
              {receipt.transferReference && <p>Mã đối soát: {receipt.transferReference}</p>}
              <p className="text-pe-muted">
                Ghi nhận: {new Date(receipt.collectedAt).toLocaleString("vi-VN")}
              </p>
            </div>
          )}
        </Card>

        {/* Phát hành & tải hóa đơn */}
        <Card className="border-staff-border p-4 shadow-none">
          <h2 className="text-base font-bold text-pe-ink">Hóa đơn điện tử</h2>
          <p className="mt-1 text-xs text-pe-muted">
            Yêu cầu quyền <code>INVOICE</code>. Chỉ phát hành cho đơn hoàn tất đã có phiếu thu xác nhận.
            Khi chưa cấu hình gateway, trạng thái là <code>PENDING</code>.
          </p>
          <div className="mt-3 space-y-2.5">
            <Field label="Mã đơn hàng (UUID)">
              <input
                className="field min-h-9 py-1.5 text-sm tabular-nums"
                placeholder="UUID đơn đã có phiếu thu"
                value={invoiceOrderId}
                onChange={(e) => setInvoiceOrderId(e.target.value)}
              />
            </Field>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={invoiceBusy || !invoiceOrderId.trim()}
                onClick={() => void handleInvoice("issue")}
                className="btn btn-primary min-h-9 px-3.5 py-1.5 text-xs"
              >
                Phát hành / thử lại
              </button>
              <button
                type="button"
                disabled={invoiceBusy || !invoiceOrderId.trim()}
                onClick={() => void handleInvoice("read")}
                className="btn btn-outline min-h-9 px-3.5 py-1.5 text-xs"
              >
                Kiểm tra trạng thái
              </button>
              <button
                type="button"
                disabled={invoiceBusy || !invoice || invoice.status !== "ISSUED"}
                onClick={() => void handleInvoice("pdf")}
                className="btn btn-outline min-h-9 px-3.5 py-1.5 text-xs"
              >
                <FileText aria-hidden className="size-3.5" /> Tải PDF
              </button>
            </div>

            {invoice && (
              <div className="rounded-field border border-staff-border bg-staff-canvas/60 p-3 text-xs tabular-nums">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-pe-ink">Hóa đơn {invoice.id.slice(0, 8)}</strong>
                  <Badge tone={INVOICE_BADGE[invoice.status]?.tone ?? "gray"}>
                    {INVOICE_BADGE[invoice.status]?.label ?? invoice.status}
                  </Badge>
                </div>
                <p className="mt-1 text-pe-body">
                  Số hóa đơn: <strong>{invoice.invoiceNumber ?? "Chưa cấp"}</strong>
                </p>
                <p className="text-pe-muted">
                  Phát hành:{" "}
                  {invoice.issuedAt ? new Date(invoice.issuedAt).toLocaleString("vi-VN") : "Chưa có"}
                </p>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Tổng kết ca bán hàng */}
      <Card className="border-staff-border p-4 shadow-none">
        <h2 className="text-base font-bold text-pe-ink">Tổng kết ca bán hàng</h2>
        <p className="mt-1 text-xs text-pe-muted">
          Khoảng thời gian <code>[từ, đến)</code> tối đa 24 giờ. Tổng chỉ tính từ các phiếu thu đã xác nhận.
        </p>

        <div className="mt-3 flex flex-wrap items-end gap-2">
          <Field label="Từ" className="min-w-[200px]">
            <input
              type="datetime-local"
              className="field min-h-9 py-1.5 text-xs tabular-nums"
              value={shiftFrom}
              onChange={(e) => setShiftFrom(e.target.value)}
            />
          </Field>
          <Field label="Đến" className="min-w-[200px]">
            <input
              type="datetime-local"
              className="field min-h-9 py-1.5 text-xs tabular-nums"
              value={shiftTo}
              onChange={(e) => setShiftTo(e.target.value)}
            />
          </Field>
          <button
            type="button"
            disabled={shiftBusy}
            onClick={() => void loadShift(0)}
            className="btn btn-primary min-h-9 px-4 py-1.5 text-xs"
          >
            <RotateCcw aria-hidden className="size-3.5" />
            {shiftBusy ? "Đang tải..." : "Xem tổng kết"}
          </button>
        </div>

        {shift && (
          <div className="mt-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="rounded-field border border-staff-border bg-staff-canvas/60 p-3">
                <p className="text-xs text-pe-muted">Tổng đã thu</p>
                <p className="text-lg font-bold text-pe-ink tabular-nums">
                  {money(Number(shift.totals.total))}
                </p>
              </div>
              <div className="rounded-field border border-staff-border bg-staff-canvas/60 p-3">
                <p className="text-xs text-pe-muted">Tiền mặt</p>
                <p className="text-lg font-bold text-pe-ink tabular-nums">
                  {money(Number(shift.totals.cash))}
                </p>
              </div>
              <div className="rounded-field border border-staff-border bg-staff-canvas/60 p-3">
                <p className="text-xs text-pe-muted">Chuyển khoản</p>
                <p className="text-lg font-bold text-pe-ink tabular-nums">
                  {money(Number(shift.totals.transfer))}
                </p>
              </div>
              <div className="rounded-field border border-staff-border bg-staff-canvas/60 p-3">
                <p className="text-xs text-pe-muted">Số phiếu thu</p>
                <p className="text-lg font-bold text-pe-ink tabular-nums">{shift.totals.receipts}</p>
              </div>
            </div>

            {!shift.entries.length ? (
              <Empty title="Không có phiếu thu nào trong khoảng giờ này" />
            ) : (
              <div className="overflow-x-auto rounded-field border border-staff-border">
                <table className="w-full min-w-[520px] border-collapse text-left text-[13px]">
                  <thead className="bg-staff-canvas">
                    <tr className="border-b border-staff-border text-xs font-semibold tracking-wide text-pe-muted uppercase">
                      <th scope="col" className="px-2.5 py-2">Mã phiếu</th>
                      <th scope="col" className="px-2.5 py-2">Mã đơn</th>
                      <th scope="col" className="px-2.5 py-2 text-right">Tiền mặt</th>
                      <th scope="col" className="px-2.5 py-2 text-right">Chuyển khoản</th>
                      <th scope="col" className="px-2.5 py-2 text-right">Thời điểm</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-staff-border">
                    {shift.entries.map((entry) => (
                      <tr key={entry.id} className="h-10">
                        <td className="px-2.5 py-1.5 font-semibold text-pe-ink tabular-nums">
                          {entry.id.slice(0, 8)}
                        </td>
                        <td className="px-2.5 py-1.5 text-pe-body tabular-nums">
                          {entry.orderId.slice(0, 8)}
                        </td>
                        <td className="px-2.5 py-1.5 text-right tabular-nums">
                          {money(Number(entry.cash))}
                        </td>
                        <td className="px-2.5 py-1.5 text-right tabular-nums">
                          {money(Number(entry.transfer))}
                        </td>
                        <td className="px-2.5 py-1.5 text-right text-pe-muted tabular-nums">
                          {new Date(entry.collectedAt).toLocaleString("vi-VN")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={shiftBusy || shiftPage === 0}
                onClick={() => void loadShift(shiftPage - 1)}
                className="btn btn-outline min-h-8 px-3 py-1 text-xs"
              >
                Trang trước
              </button>
              <span className="self-center text-xs text-pe-muted tabular-nums">
                Trang {shiftPage + 1}
              </span>
              <button
                type="button"
                disabled={shiftBusy || shift.entries.length < 50}
                onClick={() => void loadShift(shiftPage + 1)}
                className="btn btn-outline min-h-8 px-3 py-1 text-xs"
              >
                Trang sau
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

/** 3. Chuyển hàng nội bộ (quyền TRANSFER) */
export function BranchTransferPanel({
  token,
  branchId,
  branches,
}: {
  token: string;
  branchId: string;
  branches: ApiBranch[];
}) {
  const [transfers, setTransfers] = useState<ApiTransfer[]>([]);
  const [destination, setDestination] = useState("");
  const [sourceLot, setSourceLot] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [receivedQtyById, setReceivedQtyById] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const idemRef = useRef<{ signature: string; key: string } | null>(null);

  const loadTransfers = useCallback(async () => {
    if (!branchId) return;
    setBusy(true);
    setError("");
    try {
      const items = await apiListBranchTransfers(token, branchId, 0);
      setTransfers(items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không tải được danh sách phiếu chuyển.");
    } finally {
      setBusy(false);
    }
  }, [branchId, token]);

  useEffect(() => {
    if (!branchId) return;
    let active = true;
    apiListBranchTransfers(token, branchId, 0)
      .then((items) => {
        if (!active) return;
        setTransfers(items);
        setError("");
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : "Không tải được danh sách phiếu chuyển.");
      });
    return () => {
      active = false;
    };
  }, [branchId, token]);

  if (!branchId) return <NoBranchPrompt />;

  const destOptions = branches.filter((b) => b.id !== branchId);
  const branchName = (id: string) => branches.find((b) => b.id === id)?.name ?? id.slice(0, 8);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const dest = destination || destOptions[0]?.id || "";
    const lot = sourceLot.trim();
    const qty = Number(quantity);
    if (!dest || !lot || qty <= 0) return;

    const payload = { destination: dest, sourceLot: lot, quantity: qty };
    const signature = JSON.stringify({ branchId, ...payload });
    const key =
      idemRef.current && idemRef.current.signature === signature
        ? idemRef.current.key
        : newIdemKey();
    idemRef.current = { signature, key };

    setBusy(true);
    setError("");
    setNotice("");
    try {
      const created = await apiCreateBranchTransfer(token, branchId, key, payload);
      idemRef.current = null;
      setSourceLot("");
      setQuantity("1");
      setNotice(`Đã tạo phiếu chuyển nháp ${created.id.slice(0, 8)} (chưa trừ tồn kho).`);
      await loadTransfers();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không tạo được phiếu chuyển.");
    } finally {
      setBusy(false);
    }
  }

  async function handleTransition(t: ApiTransfer, target: ApiTransferState) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const receivedQuantity =
        target === "RECEIVED" ? Number(receivedQtyById[t.id] ?? t.quantity) : undefined;
      await apiTransitionBranchTransfer(token, branchId, t.id, {
        target,
        receivedQuantity: target === "RECEIVED" ? receivedQuantity : null,
      });
      setNotice(`Đã cập nhật phiếu ${t.id.slice(0, 8)} sang ${TRANSFER_BADGE[target].label}.`);
      await loadTransfers();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không chuyển trạng thái được.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      {error && (
        <Notice tone="danger" title="Không thể thực hiện">
          {error}
        </Notice>
      )}
      {notice && <Notice tone="teal">{notice}</Notice>}

      <Card className="border-staff-border p-4 shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-pe-ink">Tạo phiếu chuyển hàng nội bộ (nháp)</h2>
            <p className="text-xs text-pe-muted">
              Tồn nguồn chỉ trừ khi chuyển sang <code>IN_TRANSIT</code>; tồn đích chỉ cộng khi xác nhận{" "}
              <code>RECEIVED</code> khớp số lượng.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void loadTransfers()}
            className="btn btn-outline min-h-9 px-3 py-1 text-xs"
          >
            <RotateCcw aria-hidden className="size-3.5" /> Tải lại
          </button>
        </div>

        <form onSubmit={handleCreate} className="mt-3 grid gap-2.5 sm:grid-cols-4">
          <Field label="Chi nhánh nhận">
            <select
              className="field min-h-9 py-1.5 text-xs"
              value={destination || destOptions[0]?.id || ""}
              onChange={(e) => setDestination(e.target.value)}
            >
              {destOptions.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Mã lô nguồn (UUID)" className="sm:col-span-2">
            <input
              className="field min-h-9 py-1.5 text-xs tabular-nums"
              placeholder="UUID lô tồn nguồn"
              value={sourceLot}
              onChange={(e) => setSourceLot(e.target.value)}
            />
          </Field>
          <Field label="Số lượng">
            <input
              type="number"
              min={1}
              className="field min-h-9 py-1.5 text-xs tabular-nums"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </Field>
          <div className="sm:col-span-4">
            <button
              type="submit"
              disabled={busy || !sourceLot.trim() || destOptions.length === 0}
              className="btn btn-primary min-h-9 px-4 py-1.5 text-xs"
            >
              <Package aria-hidden className="size-3.5" /> Tạo phiếu nháp
            </button>
          </div>
        </form>
      </Card>

      <Card className="border-staff-border p-4 shadow-none">
        <h3 className="mb-3 text-sm font-bold text-pe-ink">
          Danh sách phiếu đến / đi ({transfers.length})
        </h3>
        {!transfers.length ? (
          <Empty title="Chưa có phiếu chuyển nào tại chi nhánh này" />
        ) : (
          <div className="overflow-x-auto rounded-field border border-staff-border">
            <table className="w-full min-w-[680px] border-collapse text-left text-[13px]">
              <thead className="bg-staff-canvas">
                <tr className="border-b border-staff-border text-xs font-semibold tracking-wide text-pe-muted uppercase">
                  <th scope="col" className="px-2.5 py-2">Mã phiếu</th>
                  <th scope="col" className="px-2.5 py-2">Nguồn → Đích</th>
                  <th scope="col" className="px-2.5 py-2">Lô / Hạn</th>
                  <th scope="col" className="px-2.5 py-2 text-right">SL</th>
                  <th scope="col" className="px-2.5 py-2">Trạng thái</th>
                  <th scope="col" className="px-2.5 py-2 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-staff-border">
                {transfers.map((t) => {
                  const isSource = t.source === branchId;
                  const isDest = t.destination === branchId;
                  return (
                    <tr key={t.id} className="h-10 align-middle">
                      <td className="px-2.5 py-1.5 font-semibold text-pe-ink tabular-nums">
                        {t.id.slice(0, 8)}
                      </td>
                      <td className="px-2.5 py-1.5 text-pe-body">
                        {branchName(t.source)} → {branchName(t.destination)}
                      </td>
                      <td className="px-2.5 py-1.5 text-pe-body tabular-nums">
                        {t.batch} · {dmy(t.expiresOn)}
                      </td>
                      <td className="px-2.5 py-1.5 text-right font-semibold text-pe-ink tabular-nums">
                        {t.quantity}
                      </td>
                      <td className="px-2.5 py-1.5">
                        <Badge tone={TRANSFER_BADGE[t.status].tone}>
                          {TRANSFER_BADGE[t.status].label}
                        </Badge>
                      </td>
                      <td className="px-2.5 py-1.5 text-right">
                        {isSource && t.status === "DRAFT" && (
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleTransition(t, "IN_TRANSIT")}
                              className="btn btn-primary min-h-8 px-2.5 py-1 text-xs"
                            >
                              Xuất chuyển
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleTransition(t, "CANCELLED")}
                              className="btn btn-outline min-h-8 px-2.5 py-1 text-xs"
                            >
                              Hủy nháp
                            </button>
                          </div>
                        )}
                        {isDest && t.status === "IN_TRANSIT" && (
                          <div className="inline-flex items-center gap-1.5">
                            <input
                              type="number"
                              min={1}
                              aria-label={`Số lượng thực nhận cho phiếu ${t.id.slice(0, 8)}`}
                              className="field min-h-8 w-16 px-2 py-1 text-right text-xs tabular-nums"
                              value={receivedQtyById[t.id] ?? String(t.quantity)}
                              onChange={(e) =>
                                setReceivedQtyById((prev) => ({
                                  ...prev,
                                  [t.id]: e.target.value,
                                }))
                              }
                            />
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleTransition(t, "RECEIVED")}
                              className="btn btn-approve min-h-8 px-2.5 py-1 text-xs"
                            >
                              Xác nhận nhận
                            </button>
                          </div>
                        )}
                        {!(isSource && t.status === "DRAFT") &&
                          !(isDest && t.status === "IN_TRANSIT") && (
                            <span className="text-xs text-pe-muted">—</span>
                          )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

/** 4. Lên đơn online hỗ trợ khách (quyền ASSIST) */
export function BranchAssistedOrderPanel({ token, branchId }: { token: string; branchId: string }) {
  const [customerId, setCustomerId] = useState("");
  const [prescriptionId, setPrescriptionId] = useState("");
  const [approvedVersion, setApprovedVersion] = useState("0");
  const [items, setItems] = useState<{ lineId: string; quantity: string; unitCode: string }[]>([
    { lineId: "", quantity: "1", unitCode: "" },
  ]);
  const [proposal, setProposal] = useState<ApiAssistedOrderProposal | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const idemRef = useRef<{ signature: string; key: string } | null>(null);

  if (!branchId) return <NoBranchPrompt />;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanedItems: ApiAssistedOrderItem[] = items
      .filter((i) => i.lineId.trim())
      .map((i) => ({
        lineId: i.lineId.trim(),
        quantity: Number(i.quantity),
        unitCode: i.unitCode.trim() ? i.unitCode.trim().toUpperCase() : null,
      }));
    if (!customerId.trim() || !prescriptionId.trim() || !cleanedItems.length) return;

    const draft = {
      customerId: customerId.trim(),
      prescriptionId: prescriptionId.trim(),
      approvedVersion: Number(approvedVersion),
      items: cleanedItems,
    };
    const signature = JSON.stringify({ branchId, ...draft });
    const key =
      idemRef.current && idemRef.current.signature === signature
        ? idemRef.current.key
        : newIdemKey();
    idemRef.current = { signature, key };

    setBusy(true);
    setError("");
    setProposal(null);
    try {
      const created = await apiCreateBranchAssistedOrder(token, branchId, key, draft);
      idemRef.current = null;
      setProposal(created);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không tạo được đề xuất đơn hỗ trợ.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <Card className="border-staff-border p-4 shadow-none">
        <h2 className="text-base font-bold text-pe-ink">Lên đơn online hỗ trợ khách</h2>
        <p className="mt-1 text-xs text-pe-muted">
          Yêu cầu quyền <code>ASSIST</code> và khách còn đồng ý hỗ trợ tại chi nhánh. Bước này chỉ tạo
          đề xuất báo giá (hiệu lực tối đa 24 giờ), <strong>chưa giữ tồn kho</strong> cho tới khi khách xác nhận.
        </p>

        <form onSubmit={handleSubmit} className="mt-3 space-y-3">
          <div className="grid gap-2.5 sm:grid-cols-3">
            <Field label="Mã khách hàng (UUID)">
              <input
                className="field min-h-9 py-1.5 text-xs tabular-nums"
                placeholder="UUID khách"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
              />
            </Field>
            <Field label="Mã đơn thuốc đã duyệt (UUID)">
              <input
                className="field min-h-9 py-1.5 text-xs tabular-nums"
                placeholder="UUID đơn thuốc"
                value={prescriptionId}
                onChange={(e) => setPrescriptionId(e.target.value)}
              />
            </Field>
            <Field label="Phiên bản duyệt">
              <input
                type="number"
                min={0}
                className="field min-h-9 py-1.5 text-xs tabular-nums"
                value={approvedVersion}
                onChange={(e) => setApprovedVersion(e.target.value)}
              />
            </Field>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-pe-ink">Dòng thuốc</span>
              <button
                type="button"
                onClick={() =>
                  setItems((prev) => [...prev, { lineId: "", quantity: "1", unitCode: "" }])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-pe-teal hover:underline"
              >
                <Plus aria-hidden className="size-3.5" /> Thêm dòng
              </button>
            </div>
            {items.map((row, idx) => (
              <div
                key={idx}
                className="grid gap-2 rounded-field border border-staff-border bg-staff-canvas/60 p-2.5 sm:grid-cols-[1fr_100px_130px_auto]"
              >
                <input
                  className="field min-h-9 py-1 text-xs tabular-nums"
                  placeholder="UUID dòng thuốc (lineId)"
                  value={row.lineId}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, lineId: e.target.value } : x)),
                    )
                  }
                />
                <input
                  type="number"
                  min={1}
                  aria-label={`Số lượng dòng ${idx + 1}`}
                  className="field min-h-9 py-1 text-xs tabular-nums"
                  value={row.quantity}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, quantity: e.target.value } : x)),
                    )
                  }
                />
                <input
                  className="field min-h-9 py-1 text-xs uppercase"
                  placeholder="Đơn vị (tùy chọn)"
                  value={row.unitCode}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, unitCode: e.target.value } : x)),
                    )
                  }
                />
                <button
                  type="button"
                  disabled={items.length <= 1}
                  aria-label={`Xóa dòng ${idx + 1}`}
                  onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                  className="btn btn-outline min-h-9 px-2.5 py-1"
                >
                  <Trash2 aria-hidden className="size-3.5" />
                </button>
              </div>
            ))}
          </div>

          <button type="submit" disabled={busy} className="btn btn-primary min-h-10 text-sm">
            {busy ? "Đang tạo..." : "Tạo đề xuất cho khách"}
          </button>
        </form>
      </Card>

      {error && (
        <Notice tone="danger" title="Không tạo được đề xuất">
          {error}
        </Notice>
      )}

      {proposal && (
        <Card className="border-staff-border p-4 shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-staff-border pb-3">
            <div>
              <p className="text-xs font-semibold tracking-wide text-pe-muted uppercase">
                Đề xuất đã tạo
              </p>
              <h3 className="text-base font-bold text-pe-ink tabular-nums">
                Mã đề xuất {proposal.id.slice(0, 8)}
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge tone="teal">{proposal.status}</Badge>
              {proposal.pickupOnly && <Badge tone="amber">Chỉ nhận tại quầy (ETC)</Badge>}
            </div>
          </div>
          <div className="mt-3 space-y-1 text-xs text-pe-body tabular-nums">
            <p>
              Tổng báo giá:{" "}
              <strong className="text-sm text-pe-ink">
                {money(Number(proposal.quotedTotal))}
              </strong>
            </p>
            <p>
              Đơn thuốc: {proposal.prescriptionId.slice(0, 8)} (v{proposal.approvedVersion}) · Tạo lúc:{" "}
              {new Date(proposal.createdAt).toLocaleString("vi-VN")}
            </p>
            <p className="text-pe-muted">
              Khách cần xác nhận đề xuất trong mục đơn hỗ trợ thì hệ thống mới giữ tồn kho.
            </p>
          </div>
        </Card>
      )}
    </div>
  );
}
