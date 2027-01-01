"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { ResourceStatus } from "@/components/layout/resource-status";
import { Card, Field, PageHeader } from "@/components/ui";
import {
  ApiError,
  apiAcceptAssistedOrder,
  apiCreateOrder,
  apiErrorMessage,
  apiListAddresses,
  apiListAssistedOrders,
  apiListBranches,
  apiQuoteOrder,
  apiRemoveCartLine,
  apiSelectCartLine,
  type ApiCartGroup,
  type ApiCartOffer,
  type ApiOrderRequest,
  type ApiOrderView,
} from "@/lib/api-client";
import { statusLabel } from "@/lib/status-labels";
import { useApiResource } from "@/lib/use-api-resource";
import { money } from "@/lib/utils";
import { useStore } from "@/store";

export function ApiCheckout({
  token,
  initialPrescriptionId,
}: {
  token: string;
  initialPrescriptionId: string;
}) {
  const { cart } = useStore();
  const branches = useApiResource(apiListBranches);
  const loadAssisted = useCallback(() => apiListAssistedOrders(token), [token]);
  const assisted = useApiResource(loadAssisted);
  const [completed, setCompleted] = useState<ApiOrderView | null>(null);
  const [assistedError, setAssistedError] = useState("");
  const [accepting, setAccepting] = useState("");
  const names = new Map(branches.data?.map((branch) => [branch.id, branch.name]));
  const groupedOffers = new Map<string, ApiCartOffer[]>();
  for (const offer of cart.data?.assistedOffers ?? []) {
    const group = groupedOffers.get(offer.prescriptionId) ?? [];
    group.push(offer);
    groupedOffers.set(offer.prescriptionId, group);
  }
  const offers = [...groupedOffers.entries()].sort(
    ([left], [right]) => Number(right === initialPrescriptionId) - Number(left === initialPrescriptionId),
  );

  function complete(order: ApiOrderView) {
    setCompleted(order);
    cart.reload();
    assisted.reload();
  }

  async function accept(id: string) {
    setAccepting(id);
    setAssistedError("");
    try {
      complete(await apiAcceptAssistedOrder(token, id, { receipt: "TAI_QUAY", payment: "TAI_QUAY" }));
    } catch (failure) {
      setAssistedError(apiErrorMessage(failure));
    } finally {
      setAccepting("");
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Giỏ hàng và giữ thuốc" />
      {completed && (
        <Card role="status">
          <strong>Đã ghi nhận đơn {completed.id}</strong>
          <p>Tổng tiền {money(completed.total)}</p>
          <Link className="link" href="/orders">
            Theo dõi đơn đặt
          </Link>
        </Card>
      )}
      <ResourceStatus {...cart} />
      <ResourceStatus {...branches} />
      {cart.data && (
        <>
          <section className="space-y-3">
            <h2 className="text-xl font-bold">Giỏ mua hàng</h2>
            {!cart.data.checkoutGroups.length && (
              <p>
                Giỏ đang trống. Chọn thuốc đã được duyệt từ{" "}
                <Link className="link" href="/medicines">
                  danh mục thuốc
                </Link>
                .
              </p>
            )}
            {cart.data.checkoutGroups.map((group) => (
              <OtcGroup
                key={JSON.stringify(group.key)}
                group={group}
                token={token}
                branch={names.get(group.key.branchId) ?? group.key.branchId}
                onChanged={cart.reload}
                onComplete={complete}
              />
            ))}
          </section>
          <section className="space-y-3">
            <h2 className="text-xl font-bold">Đơn thuốc đang xử lý</h2>
            {!cart.data.pendingPrescriptions.length && <p>Không có đơn thuốc đang xử lý.</p>}
            {cart.data.pendingPrescriptions.map((rx) => (
              <Card key={rx.prescriptionId} className="flex flex-wrap justify-between gap-2">
                <span>
                  {rx.status === "CHO_DUYET"
                    ? "Đang chờ dược sĩ duyệt"
                    : rx.status === "DANG_DOC"
                      ? "Đang đọc"
                      : "Chờ bạn xác nhận"}{" "}
                  · {rx.prescriptionId.slice(0, 8)}
                </span>
                <Link className="link" href="/prescriptions">
                  Xem đơn thuốc
                </Link>
              </Card>
            ))}
          </section>
          <section className="space-y-3">
            <h2 className="text-xl font-bold">Giữ thuốc kê đơn tại quầy</h2>
            {!offers.length && <p>Chưa có thuốc kê đơn đủ điều kiện giữ tại quầy.</p>}
            {branches.data &&
              offers.map(([id, lines]) => (
                <PickupGroup
                  key={`${id}-${lines[0].approvedVersion}`}
                  token={token}
                  lines={lines}
                  branches={branches.data!}
                  onComplete={complete}
                />
              ))}
          </section>
        </>
      )}
      <section className="space-y-3">
        <h2 className="text-xl font-bold">Đề xuất từ chi nhánh</h2>
        <ResourceStatus {...assisted} />
        {assistedError && (
          <p role="alert" className="text-pe-danger">
            {assistedError}
          </p>
        )}
        {assisted.data?.length === 0 && <p>Chưa có đề xuất từ chi nhánh.</p>}
        {assisted.data?.map((proposal) => (
          <Card key={proposal.id}>
            <p>
              {names.get(proposal.branchId) ?? proposal.branchId} · {money(proposal.quotedTotal)} ·{" "}
              {statusLabel("proposal", proposal.status)}
            </p>
            <p>Tạo lúc {new Date(proposal.createdAt).toLocaleString("vi-VN")}</p>
            {proposal.status === "AVAILABLE" && (
              <button
                className="btn btn-primary mt-2"
                disabled={!!accepting}
                onClick={() => void accept(proposal.id)}
              >
                Xác nhận nhận tại quầy
              </button>
            )}
          </Card>
        ))}
      </section>
    </div>
  );
}

function OtcGroup({
  group,
  token,
  branch,
  onChanged,
  onComplete,
}: {
  group: ApiCartGroup;
  token: string;
  branch: string;
  onChanged: () => void;
  onComplete: (order: ApiOrderView) => void;
}) {
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { key, lines, total } = group;
  const checkout = useCheckout(token, onComplete);
  const delivery = key.receipt === "GIAO_HANG";
  const loadAddresses = useCallback(() => apiListAddresses(token), [token]);
  const addresses = useApiResource(delivery ? loadAddresses : null);
  const eligible = lines.filter((line) => line.eligible);
  async function change(id: string, quantity: number, unitCode: string | null) {
    setBusy(true);
    setError("");
    try {
      if (quantity > 0) await apiSelectCartLine(token, id, { ...key, quantity, unitCode });
      else await apiRemoveCartLine(token, id);
      onChanged();
    } catch (failure) {
      setError(apiErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card className="space-y-3">
      <h3 className="font-bold">
        {branch} · {delivery ? "Giao hàng" : "Nhận tại quầy"}
      </h3>
      <ul className="divide-y divide-pe-border">
        {lines.map((line) => (
          <li key={line.lineId} className="flex flex-wrap items-center gap-2 py-2">
            <div className="flex-1">
              <strong>{line.name}</strong> × {line.quantity} {line.unitCode}
              <p>
                {line.eligible && line.unitPrice !== null
                  ? money(line.unitPrice)
                  : "Cần xem lại giá, tồn hoặc quyền mua"}
              </p>
            </div>
            <button
              aria-label={`Giảm số lượng ${line.name}`}
              className="btn btn-outline"
              disabled={busy || checkout.busy || line.quantity < 2}
              onClick={() => void change(line.lineId, line.quantity - 1, line.unitCode)}
            >
              −
            </button>
            <button
              aria-label={`Tăng số lượng ${line.name}`}
              className="btn btn-outline"
              disabled={busy || checkout.busy || !line.eligible}
              onClick={() => void change(line.lineId, line.quantity + 1, line.unitCode)}
            >
              +
            </button>
            <button
              className="btn btn-outline"
              disabled={busy || checkout.busy}
              onClick={() => void change(line.lineId, 0, null)}
            >
              Bỏ dòng
            </button>
          </li>
        ))}
      </ul>
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          void checkout.place(
            {
              ...key,
              expectedTotal: total,
              ...(delivery ? { address: address.trim() } : {}),
              items: eligible.map((line) => ({
                lineId: line.lineId,
                quantity: line.quantity,
                unitCode: line.unitCode,
              })),
            },
            onChanged,
          );
        }}
      >
        {delivery && addresses.data && addresses.data.length > 0 && (
          <Field label="Dùng địa chỉ đã lưu">
            <select
              className="field"
              value=""
              onChange={(event) => {
                const entry = addresses.data?.find((item) => item.id === event.target.value);
                if (entry) setAddress(entry.address);
              }}
            >
              <option value="">Chọn địa chỉ</option>
              {addresses.data.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.recipient} · {entry.address}
                </option>
              ))}
            </select>
          </Field>
        )}
        {delivery && (
          <Field label="Địa chỉ giao hàng">
            <input
              className="field"
              maxLength={255}
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </Field>
        )}
        {delivery && <p>Đơn giao hàng được ghi nhận với phương thức trực tuyến. Chưa có cổng thu tiền.</p>}
        <p className="font-semibold">Tổng lượt đặt {money(total)}</p>
        <button
          className="btn btn-primary"
          disabled={busy || checkout.busy || !eligible.length || eligible.length !== lines.length}
        >
          Xác nhận đặt thuốc
        </button>
      </form>
      {(error || checkout.error) && (
        <p role="alert" className="text-pe-danger">
          {error || checkout.error}
        </p>
      )}
    </Card>
  );
}

function PickupGroup({
  token,
  lines,
  branches,
  onComplete,
}: {
  token: string;
  lines: ApiCartOffer[];
  branches: { id: string; name: string }[];
  onComplete: (order: ApiOrderView) => void;
}) {
  const [branchId, setBranch] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [quote, setQuote] = useState<{ signature: string; total: number } | null>(null);
  const [quoteError, setQuoteError] = useState("");
  const [quoting, setQuoting] = useState(false);
  const { cart } = useStore();
  const checkout = useCheckout(token, onComplete);
  const payload = {
    prescriptionId: lines[0].prescriptionId,
    approvedVersion: lines[0].approvedVersion,
    branchId,
    receipt: "TAI_QUAY" as const,
    payment: "TAI_QUAY" as const,
    items: lines
      .filter((line) => quantities[line.lineId] > 0)
      .map((line) => ({ lineId: line.lineId, quantity: quantities[line.lineId] })),
  };
  const signature = JSON.stringify(payload);
  const total = quote?.signature === signature ? quote.total : null;
  async function calculate() {
    setQuoting(true);
    setQuote(null);
    setQuoteError("");
    try {
      const result = await apiQuoteOrder(token, payload);
      setQuote({ signature, total: result.total });
    } catch (failure) {
      setQuoteError(apiErrorMessage(failure));
    } finally {
      setQuoting(false);
    }
  }
  return (
    <Card className="space-y-3">
      <h3 className="font-bold">Đơn {payload.prescriptionId.slice(0, 8)}</h3>
      <Field label="Nhận và thanh toán tại chi nhánh">
        <select
          className="field"
          value={branchId}
          onChange={(e) => setBranch(e.target.value)}
          disabled={checkout.busy}
        >
          <option value="">Chọn chi nhánh</option>
          {branches.map((branch) => (
            <option key={branch.id} value={branch.id}>
              {branch.name}
            </option>
          ))}
        </select>
      </Field>
      {lines.map((line) => (
        <Field key={line.lineId} label={`${line.name} · Còn ${line.remainingBaseQuantity}`}>
          <input
            type="number"
            className="field"
            min="0"
            step="1"
            max={line.remainingBaseQuantity}
            value={quantities[line.lineId] ?? 0}
            disabled={checkout.busy}
            onChange={(e) =>
              setQuantities({
                ...quantities,
                [line.lineId]: Math.min(
                  line.remainingBaseQuantity,
                  Math.max(0, Math.trunc(Number(e.target.value))),
                ),
              })
            }
          />
        </Field>
      ))}
      {total !== null && <p className="font-semibold">Tổng giữ tại quầy {money(total)}</p>}
      <button
        className="btn btn-outline"
        disabled={!branchId || !payload.items.length || quoting || checkout.busy}
        onClick={() => void calculate()}
      >
        {quoting ? "Đang kiểm tra…" : "Kiểm tra giá và tồn"}
      </button>{" "}
      <button
        className="btn btn-primary"
        disabled={total === null || quoting || checkout.busy}
        onClick={() => {
          if (total !== null)
            void checkout.place({ ...payload, expectedTotal: total }, () => {
              setQuote(null);
              cart.reload();
            });
        }}
      >
        Xác nhận giữ thuốc
      </button>
      {(quoteError || checkout.error) && (
        <p role="alert" className="text-pe-danger">
          {quoteError || checkout.error}
        </p>
      )}
    </Card>
  );
}

function useCheckout(token: string, onComplete: (order: ApiOrderView) => void) {
  const key = useRef<{ signature: string; value: string } | null>(null);
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function place(payload: ApiOrderRequest, onConflict: () => void) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      const signature = JSON.stringify(payload);
      if (key.current?.signature !== signature) key.current = { signature, value: crypto.randomUUID() };
      const order = await apiCreateOrder(token, key.current.value, payload);
      key.current = null;
      onComplete(order);
    } catch (failure) {
      setError(apiErrorMessage(failure));
      if (failure instanceof ApiError && failure.status === 409) onConflict();
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  return { busy, error, place };
}
