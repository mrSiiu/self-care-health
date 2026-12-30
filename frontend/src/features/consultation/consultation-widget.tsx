"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { images } from "@/assets/images";
import { SafeImage } from "@/components/media/safe-image";
import {
  Bot,
  Send,
  ShieldAlert,
  Stethoscope,
  X,
} from "@/components/ui/icons";
import { UserAvatar } from "@/features/profile/user-avatar";
import { newId } from "@/lib/id";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { cx } from "@/lib/utils";
import { PROFILE } from "@/mocks";
import { useStore } from "@/store";

export const OPEN_CONSULTATION_EVENT = "pharmacy:open-consultation";

export function requestOpenConsultation() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_CONSULTATION_EVENT));
  }
}

/**
 * Floating bottom-right pharmacist consultation popup widget (human-to-human chat).
 * Independent from cart/checkout; shares `pharmacy:open-assistant` event to avoid overlapping popups.
 */
export function ConsultationWidget() {
  const { chat, account, patch } = useStore();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const logRef = useRef<HTMLOListElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const hiddenRole = !!account && account.role !== "customer" && account.role !== "pharmacist";
  const me = account?.role === "pharmacist" ? "pharmacist" : "customer";

  useFocusTrap(dialogRef, open && !hiddenRole);

  const openPopup = useCallback(() => {
    setOpen(true);
  }, []);

  useEffect(() => {
    const onOpen = () => openPopup();
    const onAssistantOpen = () => setOpen(false);
    window.addEventListener(OPEN_CONSULTATION_EVENT, onOpen);
    window.addEventListener("pharmacy:open-assistant", onAssistantOpen);
    return () => {
      window.removeEventListener(OPEN_CONSULTATION_EVENT, onOpen);
      window.removeEventListener("pharmacy:open-assistant", onAssistantOpen);
    };
  }, [openPopup]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [open, chat.length]);

  if (hiddenRole) return null;

  function send(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    const at = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
    patch((s) => ({
      chat: [...s.chat, { id: newId("c"), from: me, text: trimmed, at: `Hôm nay, ${at}` }],
    }));
    setText("");
  }

  function switchToAssistant() {
    setOpen(false);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("pharmacy:open-assistant"));
    }
  }

  return (
    <div className="no-print">
      {!open && (
        <button
          type="button"
          onClick={openPopup}
          aria-label="Mở tư vấn dược sĩ"
          title="Tư vấn dược sĩ"
          className="group fixed right-4 bottom-[88px] z-40 grid size-14 place-items-center rounded-full bg-pe-cyan text-pe-ink shadow-elevated ring-2 ring-white transition-transform hover:scale-105 hover:bg-pe-cyan-hover sm:right-6 sm:bottom-[92px]"
        >
          <Stethoscope aria-hidden className="size-6 shrink-0" />
          <span
            aria-hidden
            className="absolute top-0.5 right-0.5 size-3 rounded-full bg-pe-success ring-2 ring-white"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute right-full mr-3 rounded-full bg-pe-teal-deep px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white opacity-0 shadow-elevated transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
          >
            Tư vấn dược sĩ
          </span>
        </button>
      )}

      {open && (
        <div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="consultation-dialog-title"
          className="fixed inset-x-3 bottom-3 z-50 flex max-h-[85dvh] flex-col overflow-hidden rounded-card border border-pe-border bg-white shadow-elevated focus:outline-none sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[420px] sm:max-h-[min(680px,86dvh)]"
        >
          <div className="flex items-center justify-between gap-3 border-b border-pe-border bg-pe-teal p-4 text-white">
            <div className="flex min-w-0 items-center gap-3">
              {me === "pharmacist" ? (
                <UserAvatar className="size-10 shrink-0 ring-2 ring-white/40" />
              ) : (
                <SafeImage
                  src={images.pharmacist_avatar}
                  alt=""
                  round
                  className="size-10 shrink-0 ring-2 ring-white/40"
                  sizes="40px"
                />
              )}
              <div className="min-w-0">
                <h2
                  id="consultation-dialog-title"
                  className="truncate text-base leading-tight font-bold text-white"
                >
                  {me === "pharmacist" ? PROFILE.name : "DS. Hoàng Mai Chi"}
                </h2>
                <p className="mt-0.5 truncate text-xs text-white/85">
                  {me === "pharmacist"
                    ? `Dị ứng: ${PROFILE.allergies.join(", ")}`
                    : "Trực từ 8:00 đến 21:00 · Trả lời trực tiếp"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng tư vấn dược sĩ"
              className="grid size-9 shrink-0 place-items-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>

          <div className="flex items-center gap-2 border-b border-pe-danger/15 bg-pe-danger-soft px-4 py-2 text-xs font-medium text-pe-danger">
            <ShieldAlert aria-hidden className="size-4 shrink-0" />
            <span>Khó thở, sưng mặt, ngất hoặc đau ngực? Gọi 115 ngay.</span>
          </div>

          <ol
            ref={logRef}
            aria-label="Nội dung tư vấn dược sĩ"
            aria-live="polite"
            className="flex min-h-60 flex-1 flex-col gap-3.5 overflow-y-auto bg-pe-surface/60 p-4"
          >
            {chat.length === 0 ? (
              <li className="rounded-field border border-pe-border bg-white p-4 text-center text-sm text-pe-muted">
                Chưa có tin nhắn nào. Hãy nhập câu hỏi về đơn hoặc thuốc đang dùng.
              </li>
            ) : (
              chat.map((m) => (
                <li
                  key={m.id}
                  className={cx("max-w-[85%]", m.from === me ? "self-end" : "self-start")}
                >
                  <p
                    className={cx(
                      "rounded-card px-3.5 py-2.5 text-sm leading-6 whitespace-pre-line break-words shadow-xs",
                      m.from === me
                        ? "rounded-br-sm bg-pe-teal text-white"
                        : "rounded-bl-sm border border-pe-border bg-white text-pe-ink",
                    )}
                  >
                    {m.text}
                  </p>
                  <p
                    className={cx(
                      "mt-1 text-xs text-pe-muted",
                      m.from === me && "text-right",
                    )}
                  >
                    {m.at}
                  </p>
                </li>
              ))
            )}
          </ol>

          <div className="border-t border-pe-border bg-white p-3">
            <form onSubmit={send} className="flex gap-2">
              <label className="min-w-0 flex-1">
                <span className="sr-only">Tin nhắn gửi dược sĩ</span>
                <input
                  type="text"
                  className="field text-sm"
                  placeholder={
                    me === "pharmacist"
                      ? "Nhập câu trả lời cho khách..."
                      : "Hỏi về đơn hoặc thuốc đang dùng..."
                  }
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              </label>
              <button
                type="submit"
                disabled={!text.trim()}
                aria-label="Gửi tin nhắn"
                className="btn btn-primary shrink-0 px-3.5"
              >
                <Send aria-hidden className="size-4" />
              </button>
            </form>

            {me === "customer" && (
              <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={switchToAssistant}
                  className="inline-flex items-center gap-1.5 font-semibold text-pe-teal underline decoration-pe-teal/40 underline-offset-4 hover:decoration-pe-teal"
                >
                  <Bot aria-hidden className="size-3.5" />
                  Chuẩn bị tóm tắt bằng Trợ lý AI
                </button>
                <span className="text-pe-muted">Không tự động trả lời</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
