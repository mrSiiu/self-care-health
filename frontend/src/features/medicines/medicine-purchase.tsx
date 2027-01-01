"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { ResourceStatus } from "@/components/layout/resource-status";
import { Field } from "@/components/ui";
import { requestOpenAuth } from "@/features/auth/auth-drawer";
import { requestOpenConsultation } from "@/features/consultation/consultation-widget";
import { requestOpenCart } from "@/features/orders/cart-drawer";
import {
  apiErrorMessage,
  apiListOtcOptions,
  apiSelectCartLine,
  type ApiBranch,
  type ApiCartOffer,
  type ApiSaleUnit,
} from "@/lib/api-client";
import { useApiResource } from "@/lib/use-api-resource";
import { money } from "@/lib/utils";
import { useStore } from "@/store";

export function MedicinePurchase({
  id,
  prescription,
  branches,
  units,
  price,
}: {
  id: string;
  prescription: boolean;
  branches: ApiBranch[];
  units: ApiSaleUnit[];
  price: number | null;
}) {
  const { account, apiToken, cart, ready } = useStore();
  const token = account?.role === "customer" ? apiToken : null;
  const load = useCallback(() => apiListOtcOptions(token!, id), [token, id]);
  const options = useApiResource(token && !prescription ? load : null);
  if (!ready) return <p role="status">Đang kiểm tra phiên…</p>;
  if (!account)
    return (
      <button className="btn btn-primary" onClick={() => requestOpenAuth("login")}>
        {prescription ? "Đăng nhập để gửi đơn thuốc" : "Đăng nhập để tiếp tục"}
      </button>
    );
  if (!token) return null;

  if (prescription) {
    const offer = cart.data?.assistedOffers.find((item) => item.medicineId === id);
    return (
      <div className="flex flex-wrap gap-2">
        {offer ? (
          <Link className="btn btn-primary" href={`/cart?prescription=${offer.prescriptionId}`}>
            Giữ tại nhà thuốc
          </Link>
        ) : (
          <Link className="btn btn-prescription" href="/submit-prescription">
            Gửi đơn thuốc
          </Link>
        )}
        {!!cart.data?.pendingPrescriptions.length && (
          <Link className="btn btn-outline" href="/prescriptions">
            Xem trạng thái đơn
          </Link>
        )}
        <ResourceStatus {...cart} />
      </div>
    );
  }

  if (!options.data) return <ResourceStatus {...options} />;
  if (!options.data.length)
    return (
      <button className="btn btn-primary" onClick={() => requestOpenConsultation()}>
        Gặp dược sĩ
      </button>
    );
  if (!branches.length) return <p>Chưa tải được chi nhánh để kiểm tra tồn kho.</p>;
  return (
    <OtcSelection
      key={token}
      token={token}
      options={options.data}
      branches={branches}
      units={units}
      price={price}
      onConflict={options.reload}
    />
  );
}

function OtcSelection({
  token,
  options,
  branches,
  units,
  price,
  onConflict,
}: {
  token: string;
  options: ApiCartOffer[];
  branches: ApiBranch[];
  units: ApiSaleUnit[];
  price: number | null;
  onConflict: () => void;
}) {
  const [lineId, setLine] = useState(options[0].lineId);
  const [branchId, setBranch] = useState(branches[0].id);
  const [unitCode, setUnit] = useState(price === null ? (units[0]?.code ?? "") : "");
  const [quantity, setQuantity] = useState("1");
  const [delivery, setDelivery] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { cart } = useStore();
  const line = options.find((item) => item.lineId === lineId) ?? options[0];
  const unit = units.find((item) => item.code === unitCode);
  const max = Math.floor(line.remainingBaseQuantity / (unit?.factor ?? 1));

  async function add(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiSelectCartLine(token, line.lineId, {
        prescriptionId: line.prescriptionId,
        approvedVersion: line.approvedVersion,
        branchId,
        receipt: delivery ? "GIAO_HANG" : "TAI_QUAY",
        payment: delivery ? "ONLINE" : "TAI_QUAY",
        quantity: Number(quantity),
        unitCode: unit?.code,
      });
      requestOpenCart();
    } catch (failure) {
      onConflict();
      setError(apiErrorMessage(failure));
      cart.reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="grid gap-2 sm:grid-cols-2" onSubmit={add}>
      <Field label="Đơn hoặc phiếu đã duyệt">
        <select
          className="field"
          value={line.lineId}
          onChange={(e) => {
            setLine(e.target.value);
            setQuantity("1");
          }}
        >
          {options.map((item) => (
            <option key={item.lineId} value={item.lineId}>
              {item.prescriptionId.slice(0, 8)} · Còn {item.remainingBaseQuantity}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Chi nhánh">
        <select
          aria-label="Chi nhánh"
          className="field"
          value={branchId}
          required
          onChange={(e) => setBranch(e.target.value)}
        >
          {branches.map((branch) => (
            <option key={branch.id} value={branch.id}>
              {branch.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Quy cách">
        <select
          className="field"
          value={unitCode}
          onChange={(e) => {
            setUnit(e.target.value);
            setQuantity("1");
          }}
        >
          <option value="" disabled={price === null}>
            Đơn vị cơ sở{price === null ? "" : ` · ${money(price)}`}
          </option>
          {units.map((item) => (
            <option key={item.code} value={item.code}>
              {item.name} · {money(item.price)}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Số lượng">
        <input
          type="number"
          className="field"
          min="1"
          max={max}
          required
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
        />
      </Field>
      <Field label="Cách nhận">
        <select
          className="field"
          value={delivery ? "delivery" : "pickup"}
          onChange={(e) => setDelivery(e.target.value === "delivery")}
        >
          <option value="pickup">Nhận tại quầy</option>
          <option value="delivery">Giao hàng</option>
        </select>
      </Field>
      <button className="btn btn-primary self-end" disabled={busy || max < 1 || (!unit && price === null)}>
        Thêm vào giỏ
      </button>
      {error && (
        <p role="alert" className="text-pe-danger sm:col-span-2">
          {error}
        </p>
      )}
    </form>
  );
}
