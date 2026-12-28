"use client";

import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  MessageCircle,
  RotateCcw,
  Send,
  ShieldCheck,
  X,
} from "@/components/ui/icons";
import { useCallback, useEffect, useRef, useState } from "react";
import { Badge, Notice } from "@/components/ui";
import {
  OPEN_CONSULTATION_EVENT,
  requestOpenConsultation,
} from "@/features/consultation/consultation-widget";
import {
  ApiError,
  apiCreateChatSession,
  apiGetChatSession,
  apiHandoffChatSession,
  apiSendChatMessage,
} from "@/lib/api-client";
import { newId } from "@/lib/id";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { cx } from "@/lib/utils";
import { useStore } from "@/store";
import {
  INITIAL_INTAKE_STATE,
  STANDARD_DISCLAIMER,
  buildIntakeSummary,
  formatSummaryForPharmacist,
  runLocalIntakeTurn,
  type IntakeChoice,
  type IntakeOutcome,
  type IntakeState,
  type IntakeSummaryItem,
} from "./intake-engine";

export const OPEN_ASSISTANT_EVENT = "pharmacy:open-assistant";

export function requestOpenAssistant() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_ASSISTANT_EVENT));
  }
}

interface TurnEntry {
  id: string;
  role: "assistant" | "user";
  text: string;
  outcome?: IntakeOutcome;
  choices?: IntakeChoice[];
}

function createInitialLocalSession(): { state: IntakeState; entries: TurnEntry[] } {
  const first = runLocalIntakeTurn({ state: INITIAL_INTAKE_STATE });
  return {
    state: first.state,
    entries: [
      {
        id: newId("ai"),
        role: "assistant",
        text: first.message,
        outcome: first.outcome,
        choices: first.choices,
      },
    ],
  };
}

/**
 * Hộp thoại trợ lý hỏi đáp AI nổi góc dưới phải (Ada-style).
 * - Khi đăng nhập backend với vai trò khách hàng (`authMode === "api"`), gọi thẳng `/api/v1/chat/sessions*`.
 * - Khi khách hoặc chế độ demo, chạy kịch bản cục bộ `intake-engine.ts` kèm nhãn "Minh họa".
 * Độc lập hoàn toàn với giỏ hàng và checkout.
 */
export function AssistantWidget() {
  const { patch, notify, authMode, apiToken, account } = useStore();
  const useBackend = authMode === "api" && !!apiToken && account?.role === "customer";

  const [open, setOpen] = useState(false);
  const [session, setSession] = useState<{ state: IntakeState; entries: TurnEntry[] }>(
    createInitialLocalSession,
  );
  const [apiSessionId, setApiSessionId] = useState<string | null>(null);
  const [apiVersion, setApiVersion] = useState(0);
  const [apiBusy, setApiBusy] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [handoffConsultationId, setHandoffConsultationId] = useState<string | null>(null);
  const [disclaimer, setDisclaimer] = useState(STANDARD_DISCLAIMER);

  const [input, setInput] = useState("");
  const [previewSummary, setPreviewSummary] = useState<IntakeSummaryItem[] | null>(null);
  const [shared, setShared] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useFocusTrap(dialogRef, open);

  const startBackendSession = useCallback(async () => {
    if (!apiToken) return;
    setApiBusy(true);
    setApiError(null);
    setShared(false);
    setHandoffConsultationId(null);
    setPreviewSummary(null);
    try {
      const created = await apiCreateChatSession(apiToken);
      const first = await apiSendChatMessage(apiToken, created.id, { version: created.version, message: "" });
      setApiSessionId(first.session.id);
      setApiVersion(first.session.version);
      if (first.turn) {
        setDisclaimer(first.turn.disclaimer || STANDARD_DISCLAIMER);
        setSession({
          state: INITIAL_INTAKE_STATE,
          entries: [
            {
              id: newId("ai"),
              role: "assistant",
              text: first.turn.message,
              outcome: first.turn.outcome,
              choices: first.turn.choices,
            },
          ],
        });
      }
    } catch (err) {
      setApiError(err instanceof ApiError ? err.message : "Không khởi tạo được phiên hỏi đáp backend.");
    } finally {
      setApiBusy(false);
    }
  }, [apiToken]);

  const openDrawer = useCallback(() => {
    setOpen(true);
    if (useBackend && !apiSessionId && !apiBusy) {
      void startBackendSession();
    }
  }, [useBackend, apiSessionId, apiBusy, startBackendSession]);

  useEffect(() => {
    const onOpen = () => openDrawer();
    const onConsultationOpen = () => setOpen(false);
    window.addEventListener(OPEN_ASSISTANT_EVENT, onOpen);
    window.addEventListener(OPEN_CONSULTATION_EVENT, onConsultationOpen);
    return () => {
      window.removeEventListener(OPEN_ASSISTANT_EVENT, onOpen);
      window.removeEventListener(OPEN_CONSULTATION_EVENT, onConsultationOpen);
    };
  }, [openDrawer]);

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
  }, [open, session.entries.length, previewSummary]);

  const applyLocalTurn = useCallback(
    (payload: { message?: string; choiceId?: string | null; userBubble?: string }) => {
      const result = runLocalIntakeTurn({
        message: payload.message,
        choiceId: payload.choiceId,
        state: session.state,
      });

      const nextEntries: TurnEntry[] = [...session.entries];
      if (payload.userBubble) {
        nextEntries.push({ id: newId("u"), role: "user", text: payload.userBubble });
      }
      nextEntries.push({
        id: newId("ai"),
        role: "assistant",
        text: result.message,
        outcome: result.outcome,
        choices: result.choices,
      });

      setShared(false);
      setSession({ state: result.state, entries: nextEntries });

      if (result.handoffRecommended && result.summary.length > 0) {
        setPreviewSummary(result.summary);
      } else if (result.outcome === "URGENT_GUIDANCE" || payload.choiceId === "restart_intake") {
        setPreviewSummary(null);
      }
    },
    [session],
  );

  const applyBackendTurn = useCallback(
    async (payload: { message?: string; choiceId?: string | null; userBubble?: string }) => {
      if (!apiToken || !apiSessionId) return;
      setApiBusy(true);
      setApiError(null);
      setShared(false);
      try {
        const res = await apiSendChatMessage(apiToken, apiSessionId, {
          version: apiVersion,
          message: payload.message,
          choiceId: payload.choiceId,
        });
        setApiVersion(res.session.version);
        if (res.turn) {
          setDisclaimer(res.turn.disclaimer || STANDARD_DISCLAIMER);
          setSession((prev) => ({
            state: prev.state,
            entries: [
              ...prev.entries,
              ...(payload.userBubble ? [{ id: newId("u"), role: "user" as const, text: payload.userBubble }] : []),
              {
                id: newId("ai"),
                role: "assistant" as const,
                text: res.turn!.message,
                outcome: res.turn!.outcome,
                choices: res.turn!.choices,
              },
            ],
          }));
          if (res.turn.handoff_recommended) {
            setPreviewSummary(
              res.turn.summary.length
                ? res.turn.summary
                : [{ label: "Nội dung", value: "Người dùng yêu cầu dược sĩ hỗ trợ từ phiên hỏi đáp." }],
            );
          } else if (res.turn.outcome === "URGENT_GUIDANCE") {
            setPreviewSummary(null);
          }
        }
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) {
          try {
            const latest = await apiGetChatSession(apiToken, apiSessionId);
            setApiVersion(latest.session.version);
          } catch {
            /* Giữ thông báo lỗi bên dưới */
          }
        }
        setApiError(err instanceof ApiError ? err.message : "Không gửi được lượt hỏi đáp.");
      } finally {
        setApiBusy(false);
      }
    },
    [apiToken, apiSessionId, apiVersion],
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    setInput("");
    if (useBackend) {
      void applyBackendTurn({ message: trimmed, userBubble: trimmed });
    } else {
      applyLocalTurn({ message: trimmed, userBubble: trimmed });
    }
  }

  function handleChoice(choice: IntakeChoice) {
    if (useBackend) {
      void applyBackendTurn({ choiceId: choice.id, userBubble: choice.label });
    } else {
      applyLocalTurn({ choiceId: choice.id, userBubble: choice.label });
    }
  }

  function handleReset() {
    if (useBackend) {
      void startBackendSession();
      return;
    }
    setSession(createInitialLocalSession());
    setInput("");
    setPreviewSummary(null);
    setShared(false);
    setHandoffConsultationId(null);
    setDisclaimer(STANDARD_DISCLAIMER);
  }

  function handleOpenPreview() {
    if (useBackend) {
      if (!previewSummary) {
        setPreviewSummary([{ label: "Nội dung", value: "Hoàn tất lượt hỏi đề xuất chuyển dược sĩ để xem tóm tắt." }]);
      }
      return;
    }
    setPreviewSummary(buildIntakeSummary(session.state));
    setShared(false);
  }

  async function handleConsentShare() {
    if (!previewSummary?.length) return;
    if (useBackend && apiToken && apiSessionId) {
      setApiBusy(true);
      setApiError(null);
      try {
        const res = await apiHandoffChatSession(apiToken, apiSessionId, {
          version: apiVersion,
          consent: true,
        });
        setApiVersion(res.version);
        setHandoffConsultationId(res.consultationId);
        setShared(true);
        notify("Đã chuyển tóm tắt vào hàng chờ dược sĩ");
      } catch (err) {
        setApiError(err instanceof ApiError ? err.message : "Chưa chuyển được tóm tắt.");
      } finally {
        setApiBusy(false);
      }
      return;
    }

    const at = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
    const summaryText = formatSummaryForPharmacist(previewSummary);
    patch((s) => ({
      chat: [
        ...s.chat,
        { id: newId("c"), from: "customer", text: summaryText, at: `Hôm nay, ${at}` },
      ],
    }));
    setShared(true);
    notify("Đã chuyển bản tóm tắt sang mục Tư vấn dược sĩ");
  }

  const lastAssistantId = [...session.entries].reverse().find((e) => e.role === "assistant")?.id;

  return (
    <div className="no-print">
      {!open && (
        <button
          type="button"
          onClick={openDrawer}
          aria-label="Mở trợ lý hỏi đáp AI"
          title="Trợ lý hỏi đáp AI"
          className="group fixed right-4 bottom-5 z-40 grid size-14 place-items-center rounded-full bg-pe-teal text-white shadow-elevated ring-2 ring-white transition-transform hover:scale-105 hover:bg-pe-teal-dark sm:right-6 sm:bottom-6"
        >
          <Bot aria-hidden className="size-6 shrink-0" />
          <span
            aria-hidden
            className="absolute -top-1 -right-1 rounded-full bg-pe-cyan px-1.5 py-0.5 text-xs leading-none font-bold text-pe-ink ring-2 ring-white"
          >
            AI
          </span>
          <span
            aria-hidden
            className="pointer-events-none absolute right-full mr-3 rounded-full bg-pe-teal-deep px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white opacity-0 shadow-elevated transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
          >
            Trợ lý hỏi đáp AI
          </span>
        </button>
      )}

      {open && (
        <div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="assistant-dialog-title"
          className="fixed inset-x-3 bottom-3 z-50 flex max-h-[85dvh] flex-col overflow-hidden rounded-card border border-pe-border bg-white shadow-elevated focus:outline-none sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[420px] sm:max-h-[min(680px,86dvh)]"
        >
          <div className="border-b border-pe-border bg-pe-teal p-4 text-white">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-field bg-white/15">
                  <Bot aria-hidden className="size-5" />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 id="assistant-dialog-title" className="text-base leading-snug font-bold text-white">
                      Trợ lý hỏi đáp
                    </h2>
                    {useBackend ? (
                      <span className="rounded-md bg-pe-success-soft px-2 py-0.5 text-xs font-semibold text-pe-success">
                        Kết nối API
                      </span>
                    ) : (
                      <span className="rounded-md bg-pe-amber-soft px-2 py-0.5 text-xs font-semibold text-pe-amber">
                        Minh họa
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs leading-4 text-white/85">
                    Thu thập thông tin & chuyển dược sĩ — độc lập với giỏ hàng
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={apiBusy}
                  aria-label="Bắt đầu lại cuộc trò chuyện"
                  title="Bắt đầu lại"
                  className="grid size-9 place-items-center rounded-field text-white/90 hover:bg-white/15 disabled:opacity-50"
                >
                  <RotateCcw aria-hidden className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Đóng trợ lý hỏi đáp"
                  className="grid size-9 place-items-center rounded-field text-white/90 hover:bg-white/15"
                >
                  <X aria-hidden className="size-5" />
                </button>
              </div>
            </div>
            <p className="mt-2.5 flex items-start gap-2 rounded-field bg-white/10 px-3 py-2 text-xs leading-5 text-white/95">
              <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>{disclaimer}</span>
            </p>
          </div>

          <div ref={logRef} aria-live="polite" className="flex-1 space-y-4 overflow-y-auto bg-pe-surface p-4">
            {apiError && (
              <Notice tone="danger" title="Lỗi kết nối hỏi đáp">
                <span className="text-xs">{apiError}</span>
              </Notice>
            )}

            {session.entries.map((entry) => {
              const isUser = entry.role === "user";
              const showChoices =
                !isUser && entry.id === lastAssistantId && entry.choices && entry.choices.length > 0;

              if (entry.outcome === "URGENT_GUIDANCE") {
                return (
                  <div key={entry.id} role="alert" className="space-y-2">
                    <div className="flex gap-3 rounded-card border border-pe-danger/30 bg-pe-danger-soft p-4 text-pe-danger">
                      <AlertTriangle aria-hidden className="mt-0.5 size-5 shrink-0" />
                      <div>
                        <p className="font-bold">Hướng dẫn khẩn cấp — Gọi 115</p>
                        <p className="mt-1 text-sm leading-6 text-pe-ink">{entry.text}</p>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div key={entry.id} className={cx("flex flex-col", isUser ? "items-end" : "items-start")}>
                  <div
                    className={cx(
                      "max-w-[90%] rounded-card px-4 py-3 text-sm leading-6 break-words",
                      isUser
                        ? "rounded-br-sm bg-pe-teal text-white"
                        : "rounded-bl-sm border border-pe-border bg-white text-pe-ink",
                    )}
                  >
                    {entry.text}
                  </div>
                  {showChoices && (
                    <div className="mt-2.5 flex max-w-full flex-wrap gap-2">
                      {entry.choices!.map((choice) => (
                        <button
                          key={choice.id}
                          type="button"
                          disabled={apiBusy}
                          onClick={() => handleChoice(choice)}
                          className="min-h-10 rounded-field border border-pe-teal bg-white px-3 py-1.5 text-left text-sm font-semibold text-pe-teal transition-colors hover:bg-pe-teal-soft disabled:opacity-50"
                        >
                          {choice.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {previewSummary && (
              <div className="rounded-card border border-pe-teal/35 bg-white p-4 shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-pe-teal">
                    Xem trước tóm tắt trước khi chuyển dược sĩ
                  </p>
                  <Badge tone={shared ? "teal" : "amber"}>{shared ? "Đã gửi" : "Chưa gửi"}</Badge>
                </div>
                <p className="mt-1 text-xs leading-5 text-pe-muted">
                  Bạn có toàn quyền quyết định chia sẻ nội dung dưới đây hay không. Dược sĩ sẽ tiếp nhận và hỗ
                  trợ trực tiếp.
                </p>
                <dl className="mt-3 space-y-2 rounded-field bg-pe-surface p-3 text-sm">
                  {previewSummary.map((item) => (
                    <div key={item.label}>
                      <dt className="text-xs font-semibold text-pe-muted">{item.label}</dt>
                      <dd className="text-pe-ink">{item.value}</dd>
                    </div>
                  ))}
                </dl>

                {shared ? (
                  <div className="mt-3 space-y-2.5">
                    <Notice tone="teal" title="Đã chuyển tóm tắt">
                      <span className="text-sm">
                        {handoffConsultationId
                          ? `Đã ghi yêu cầu vào hàng đợi tư vấn (mã ${handoffConsultationId.slice(0, 8)}).`
                          : "Bản tóm tắt đã được gửi sang khung nhắn tin với dược sĩ."}
                      </span>
                    </Notice>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        requestOpenConsultation();
                      }}
                      className="btn btn-teal w-full text-sm"
                    >
                      <MessageCircle aria-hidden className="size-4" /> Mở mục Tư vấn dược sĩ
                      <ArrowRight aria-hidden className="size-4" />
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 flex flex-col gap-2">
                    <button
                      type="button"
                      disabled={apiBusy}
                      onClick={() => void handleConsentShare()}
                      className="btn btn-primary w-full text-sm"
                    >
                      <CheckCircle2 aria-hidden className="size-4" /> Đồng ý chia sẻ tóm tắt cho dược sĩ
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewSummary(null)}
                      className="btn btn-outline w-full text-sm"
                    >
                      Không chia sẻ / Chỉnh sửa thêm
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="border-t border-pe-border bg-white p-3">
            <form onSubmit={handleSubmit} className="flex gap-2">
              <label className="min-w-0 flex-1">
                <span className="sr-only">Nhập câu hỏi hoặc thông tin</span>
                <input
                  type="text"
                  className="field text-sm"
                  disabled={apiBusy || shared}
                  placeholder={apiBusy ? "Đang xử lý..." : "Nhập câu hỏi quy trình hoặc mô tả ngắn..."}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                />
              </label>
              <button
                type="submit"
                disabled={!input.trim() || apiBusy || shared}
                aria-label="Gửi tin nhắn"
                className="btn btn-teal shrink-0 px-3.5"
              >
                <Send aria-hidden className="size-4" />
              </button>
            </form>
            <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={handleOpenPreview}
                className="font-semibold text-pe-teal underline decoration-pe-teal/40 underline-offset-4 hover:decoration-pe-teal"
              >
                Xem trước tóm tắt & gặp dược sĩ
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  requestOpenConsultation();
                }}
                className="inline-flex items-center gap-1 font-medium text-pe-muted hover:text-pe-teal"
              >
                <MessageCircle aria-hidden className="size-3.5" /> Gặp dược sĩ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
