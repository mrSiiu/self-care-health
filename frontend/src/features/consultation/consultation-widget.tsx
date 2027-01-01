"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { requestOpenAuth } from "@/features/auth/auth-drawer";
import {
  apiErrorMessage,
  apiGetConsultation,
  apiListConsultations,
  apiOpenConsultation,
  apiSendConsultationMessage,
} from "@/lib/api-client";
import { statusLabel } from "@/lib/status-labels";
import { useApiResource } from "@/lib/use-api-resource";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { useStore } from "@/store";

export const OPEN_CONSULTATION_EVENT = "pharmacy:open-consultation";

export function requestOpenConsultation(id?: string | React.MouseEvent) {
  window.dispatchEvent(
    new CustomEvent(OPEN_CONSULTATION_EVENT, { detail: typeof id === "string" ? id : undefined }),
  );
}

export function ConsultationWidget() {
  const { apiToken, account } = useStore();
  return (
    <ConsultationDialog key={apiToken ?? "guest"} token={account?.role === "customer" ? apiToken : null} />
  );
}

function ConsultationDialog({ token }: { token: string | null }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const loadList = useCallback(() => apiListConsultations(token!), [token]);
  const loadDetail = useCallback(() => apiGetConsultation(token!, selected), [token, selected]);
  const list = useApiResource(open && token ? loadList : null);
  const detail = useApiResource(open && token && selected ? loadDetail : null);
  useFocusTrap(dialog, open);

  useEffect(() => {
    function show(event: Event) {
      if (!token) {
        requestOpenAuth("login");
        return;
      }
      setSelected((event as CustomEvent<string | undefined>).detail ?? "");
      setText("");
      setError("");
      setOpen(true);
    }
    const close = () => setOpen(false);
    window.addEventListener(OPEN_CONSULTATION_EVENT, show);
    window.addEventListener("pharmacy:open-assistant", close);
    return () => {
      window.removeEventListener(OPEN_CONSULTATION_EVENT, show);
      window.removeEventListener("pharmacy:open-assistant", close);
    };
  }, [token]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!token || !text.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      if (selected) {
        await apiSendConsultationMessage(token, selected, text.trim());
      } else {
        const created = await apiOpenConsultation(token, text.trim());
        setSelected(created.consultation.id);
        list.reload();
      }
      setText("");
      detail.reload();
    } catch (failure) {
      setError(apiErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setOpen(false)}>
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-label="Tư vấn dược sĩ"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
        }}
        className="h-full w-full max-w-lg space-y-4 overflow-auto bg-white p-5 shadow-elevated"
      >
        <header className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Tư vấn dược sĩ</h2>
          <button className="btn btn-outline" onClick={() => setOpen(false)}>
            Đóng
          </button>
        </header>
        <label className="block">
          Phiên tư vấn
          <select
            className="field"
            value={selected}
            disabled={busy}
            onChange={(event) => {
              setSelected(event.target.value);
              setText("");
              setError("");
            }}
          >
            <option value="">Bắt đầu phiên mới</option>
            {selected && !list.data?.some((item) => item.id === selected) && (
              <option value={selected}>Phiên đang mở</option>
            )}
            {list.data?.map((item) => (
              <option key={item.id} value={item.id}>
                {new Date(item.createdAt).toLocaleString("vi-VN")} · {statusLabel("consultation", item.status)}
              </option>
            ))}
          </select>
        </label>
        {list.loading || detail.loading ? <p role="status">Đang tải phiên tư vấn…</p> : null}
        {(error || list.error || detail.error) && (
          <p role="alert" className="text-pe-danger">
            {error || list.error || detail.error}
          </p>
        )}
        {selected && (
          <button
            className="btn btn-outline"
            onClick={() => {
              list.reload();
              detail.reload();
            }}
          >
            Tải tin nhắn mới
          </button>
        )}
        <ul aria-live="polite" className="space-y-2">
          {detail.data?.messages.map((message, index) => (
            <li key={`${message.createdAt}-${index}`} className="rounded-field bg-pe-surface p-3">
              <strong>{message.senderRole === "DUOC_SI" ? "Dược sĩ" : "Khách hàng"}</strong>
              <p className="whitespace-pre-wrap break-words">{message.content}</p>
            </li>
          ))}
        </ul>
        <form onSubmit={submit} className="space-y-2">
          <label className="block">
            Nội dung
            <textarea
              className="field"
              value={text}
              onChange={(event) => setText(event.target.value)}
              required
              maxLength={2000}
            />
          </label>
          <button className="btn btn-primary" disabled={busy || Boolean(selected && !detail.data)}>
            Gửi dược sĩ
          </button>
        </form>
      </div>
    </div>
  );
}
