"use client";

import { images } from "@/assets/images";
import { Bot, Clock, MapPin, Send } from "@/components/ui/icons";
import { useEffect, useRef, useState } from "react";
import { SafeImage } from "@/components/media/safe-image";
import { requestOpenAssistant } from "@/features/assistant/assistant-widget";
import { UserAvatar } from "@/features/profile/user-avatar";
import { Card, Notice, PageHeader } from "@/components/ui";
import { PHARMACIES, PROFILE } from "@/mocks";
import { newId } from "@/lib/id";
import { useStore } from "@/store";
import { cx } from "@/lib/utils";

/** Khung chat giữa người với người. Không có trả lời tự động. */
export function Chat() {
  const { chat, account, patch } = useStore();
  const [text, setText] = useState("");
  const logRef = useRef<HTMLOListElement>(null);
  const me = account?.role === "duoc-si" ? "duoc-si" : "nguoi-dung";
  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [chat.length]);

  function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    const at = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
    patch((s) => ({
      chat: [...s.chat, { id: newId("c"), from: me, text: text.trim(), at: `Hôm nay, ${at}` }],
    }));
    setText("");
  }

  return (
    <>
      <PageHeader
        title={me === "duoc-si" ? "Tin nhắn tư vấn" : "Tư vấn dược sĩ"}
        desc={
          me === "duoc-si"
            ? "Trả lời câu hỏi của người dùng về đơn và thuốc đang dùng."
            : "Dược sĩ đọc và trả lời trực tiếp, không có trả lời tự động."
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card className="!p-0">
          <div className="flex items-center gap-4 border-b border-pe-border p-5">
            {me === "duoc-si" ? (
              <UserAvatar className="size-14" />
            ) : (
              <SafeImage src={images.pharmacist_avatar} alt="" round className="size-14" sizes="56px" />
            )}
            <div>
              <h2 className="font-semibold">{me === "duoc-si" ? PROFILE.name : "DS. Hoàng Mai Chi"}</h2>
              <p className="text-pe-muted">
                {me === "duoc-si" ? `Dị ứng: ${PROFILE.allergies.join(", ")}` : "Trực từ 8:00 đến 21:00"}
              </p>
            </div>
          </div>
          <ol
            ref={logRef}
            aria-label="Nội dung trò chuyện"
            aria-live="polite"
            className="flex max-h-[460px] min-h-72 flex-col gap-4 overflow-y-auto p-5"
          >
            {chat.map((m) => (
              <li key={m.id} className={cx("max-w-[85%]", m.from === me ? "self-end" : "self-start")}>
                <p
                  className={cx(
                    "rounded-card px-4 py-3 break-words",
                    m.from === me ? "rounded-br-sm bg-pe-teal text-white" : "rounded-bl-sm bg-pe-teal-soft",
                  )}
                >
                  {m.text}
                </p>
                <p className={cx("mt-1 text-sm text-pe-muted", m.from === me && "text-right")}>{m.at}</p>
              </li>
            ))}
          </ol>
          <form onSubmit={send} className="flex gap-3 border-t border-pe-border p-4">
            <label className="min-w-0 flex-1">
              <span className="sr-only">Tin nhắn</span>
              <input
                className="field"
                placeholder={me === "duoc-si" ? "Nhập câu trả lời" : "Hỏi về đơn hoặc thuốc đang dùng"}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </label>
            <button className="btn btn-primary px-4" disabled={!text.trim()}>
              <Send aria-hidden className="size-5" /> Gửi
            </button>
          </form>
        </Card>
        <div className="grid gap-6">
          <Notice tone="danger" title="Khó thở, sưng mặt, ngất hoặc đau ngực?">
            Gọi 115 ngay, đừng chờ tin nhắn trả lời.
          </Notice>
          {me === "nguoi-dung" && (
            <Card>
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-field bg-pe-teal-soft text-pe-teal">
                  <Bot aria-hidden className="size-5" />
                </span>
                <div>
                  <h2 className="font-semibold">Chuẩn bị tóm tắt nhanh</h2>
                  <p className="mt-1 text-sm text-pe-muted">
                    Dùng trợ lý hỏi đáp để gom vài thông tin cơ bản trước khi nhắn dược sĩ. Không chẩn đoán,
                    không gợi ý thuốc.
                  </p>
                  <button
                    type="button"
                    onClick={requestOpenAssistant}
                    className="btn btn-outline mt-3 min-h-10 px-4 text-sm"
                  >
                    Mở trợ lý hỏi đáp AI
                  </button>
                </div>
              </div>
            </Card>
          )}
          {me === "nguoi-dung" && (
            <Card>
              <h2 className="text-xl font-semibold">Nhà thuốc gần đây</h2>
              <ul className="mt-2 divide-y divide-pe-border">
                {PHARMACIES.map((p) => (
                  <li key={p.id} className="flex gap-4 py-4">
                    <SafeImage src={images.pharmacy_storefront} alt="" className="size-20" sizes="80px" />
                    <div>
                      <p className="font-semibold">{p.name}</p>
                      <p className="flex items-center gap-2 text-pe-muted">
                        <MapPin aria-hidden className="size-4" />
                        {p.distanceKm.toLocaleString("vi-VN")} km
                      </p>
                      <p className="flex items-center gap-2 text-pe-muted">
                        <Clock aria-hidden className="size-4" />
                        {p.hours}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
