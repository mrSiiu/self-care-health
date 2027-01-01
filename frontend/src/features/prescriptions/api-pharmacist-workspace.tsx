"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { images } from "@/assets/images";
import { ApiPrescriptionImage } from "@/components/media/api-prescription-image";
import { SafeImage } from "@/components/media/safe-image";
import { Badge, Card, Field, Notice, RxBadge } from "@/components/ui";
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
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  ShoppingCart,
  Store,
  Trash2,
  Users,
} from "@/components/ui/icons";
import {
  BranchAssistedOrderPanel,
  BranchCounterPanel,
  BranchLookupPanel,
  BranchTransferPanel,
} from "@/features/prescriptions/api-pharmacist-branch-ops";
import {
  dosageChanges,
  needsMedicine,
  reviewDosage,
  reviewErrors,
  unmatchedMessage,
  type DosageFields,
} from "@/features/prescriptions/prescription-lines";
import { ApiPharmacistShiftOverview } from "@/features/prescriptions/pharmacist-shift-overview";
import { PrescriptionImageCanvas } from "@/features/prescriptions/prescription-image-canvas";
import {
  ApiError,
  apiClaimPharmacistConsultation,
  apiClaimPharmacistPrescription,
  apiClosePharmacistConsultation,
  apiDecidePharmacistPrescription,
  apiGetPharmacistConsultation,
  apiIssueConsultationPrescription,
  apiListBranches,
  apiListMedicines,
  apiListPharmacistConsultations,
  apiListPharmacistQueue,
  apiSafetyCheckPharmacistPrescription,
  apiSendPharmacistConsultationMessage,
  apiSuggestMedicines,
  type ApiBranch,
  type ApiConsultation,
  type ApiConsultationView,
  type ApiMedicine,
  type ApiMedicineSuggestion,
  type ApiPharmacistQueueEntry,
  type ApiPrescriptionLine,
  type ApiPrescriptionView,
  type ApiSafetyFlag,
  type BackendDecisionStatus,
} from "@/lib/api-client";
import { statusLabel } from "@/lib/status-labels";
import { cx, dmy, money } from "@/lib/utils";
import { useStore } from "@/store";

type WorkspaceTab =
  | "overview"
  | "rx"
  | "consultations"
  | "catalog"
  | "lookup"
  | "counter"
  | "transfers"
  | "assisted";

interface ReviewLineState extends DosageFields {
  lineId: string;
  medicineId: string;
  medicineLabel: string;
  /** Thuốc chọn từ gợi ý cùng hoạt chất, không đúng tên trên đơn. */
  substitute: boolean;
  unitPrice: number | null;
  quantity: string;
}

const initialReview = (line: ApiPrescriptionLine): ReviewLineState => ({
  lineId: line.id,
  medicineId: line.medicineId ?? "",
  medicineLabel: line.medicineId ? (line.name ?? "") : "",
  substitute: false,
  unitPrice: null,
  quantity: String(line.requestedQuantity ?? 0),
  ...reviewDosage(line),
});

const SUBSTITUTE_NOTE = "Thuốc thay thế, cần khách đồng ý";

/** Gợi ý theo mã dòng. "failed" khi không gọi được API, để không nhầm với "không có gợi ý". */
type Suggestions = Record<string, ApiMedicineSuggestion[]> | "loading" | "failed";

interface OtcLineState {
  medicineId: string;
  medicineName: string;
  quantity: string;
  usage: string;
}

const CLAIM_HOLD_MS = 15 * 60 * 1000;

const DECISION_LABEL: Record<BackendDecisionStatus, string> = {
  DA_DUYET: "Đã duyệt",
  TU_CHOI: "Từ chối",
  KHUYEN_DI_KHAM: "Khuyên đi khám",
};

function formatCountdown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.floor(remainingMs / 1000));
  const mm = String(Math.floor(totalSec / 60)).padStart(2, "0");
  const ss = String(totalSec % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export function ApiPharmacistWorkspace({ token }: { token: string }) {
  const { account, signOut } = useStore();
  const [tab, setTab] = useState<WorkspaceTab>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [queueOpen, setQueueOpen] = useState(true);
  const [consultQueueOpen, setConsultQueueOpen] = useState(true);

  const [branches, setBranches] = useState<ApiBranch[]>([]);
  const [branchId, setBranchId] = useState("");

  // Ctrl+K catalog quick search in top bar
  const quickSearchRef = useRef<HTMLInputElement>(null);
  const [quickQuery, setQuickQuery] = useState("");
  const [quickResult, setQuickResult] = useState<{
    query: string;
    items: ApiMedicine[];
    failed: boolean;
  } | null>(null);
  const [quickOpen, setQuickOpen] = useState(false);

  const [queue, setQueue] = useState<ApiPharmacistQueueEntry[]>([]);
  const [claimed, setClaimed] = useState<ApiPrescriptionView | null>(null);
  const [claimedAt, setClaimedAt] = useState<number | null>(null);
  const [nowTs, setNowTs] = useState<number>(0);

  const [reviewLines, setReviewLines] = useState<Record<string, ReviewLineState>>({});
  const [safetyFlags, setSafetyFlags] = useState<ApiSafetyFlag[]>([]);
  const [safetyBusy, setSafetyBusy] = useState(false);
  const [safetyChecked, setSafetyChecked] = useState(false);

  const [reason, setReason] = useState("");
  const [medSearch, setMedSearch] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestions>({});
  const [medResults, setMedResults] = useState<ApiMedicine[]>([]);
  const [medAnswer, setMedAnswer] = useState<{ query: string; failed: boolean } | null>(null);
  const medSearchRef = useRef<HTMLInputElement>(null);
  const [medActiveIdx, setMedActiveIdx] = useState(-1);
  const [activeLineId, setActiveLineId] = useState<string | null>(null);

  const [consultations, setConsultations] = useState<ApiConsultation[]>([]);
  const [claimedConsult, setClaimedConsult] = useState<ApiConsultationView | null>(null);
  const [consultReply, setConsultReply] = useState("");
  const [otcQuery, setOtcQuery] = useState("");
  const [otcResults, setOtcResults] = useState<ApiMedicine[]>([]);
  const [otcLines, setOtcLines] = useState<OtcLineState[]>([]);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [conflictId, setConflictId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const refreshQueue = useCallback(async () => {
    setError("");
    try {
      const [rxItems, consultItems] = await Promise.all([
        apiListPharmacistQueue(token),
        apiListPharmacistConsultations(token),
      ]);
      setQueue(rxItems);
      setConsultations(consultItems);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không tải được hàng chờ dược sĩ.");
    }
  }, [token]);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiListPharmacistQueue(token),
      apiListPharmacistConsultations(token),
      apiListBranches().catch(() => [] as ApiBranch[]),
    ])
      .then(([rxItems, consultItems, branchItems]) => {
        if (!active) return;
        setQueue(rxItems);
        setConsultations(consultItems);
        setBranches(branchItems);
        if (branchItems.length > 0) {
          setBranchId((prev) => prev || branchItems[0].id);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : "Không tải được hàng chờ dược sĩ.");
      });
    return () => {
      active = false;
    };
  }, [token]);

  // Ctrl+K focuses top bar lookup
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        quickSearchRef.current?.focus();
        setQuickOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Debounced top bar Ctrl+K catalog search
  useEffect(() => {
    const query = quickQuery.trim();
    if (!query) return;

    let active = true;
    const t = window.setTimeout(() => {
      apiListMedicines({ q: query }).then(
        (page) => {
          if (active) setQuickResult({ query, items: page.items, failed: false });
        },
        () => {
          if (active) setQuickResult({ query, items: [], failed: true });
        },
      );
    }, 200);
    return () => {
      active = false;
      window.clearTimeout(t);
    };
  }, [quickQuery]);

  // Live 15-minute claim hold countdown
  useEffect(() => {
    if (!claimed || claimedAt === null) return;
    const timer = window.setInterval(() => {
      setNowTs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [claimed, claimedAt]);

  // Debounced OmniDrugSearchInput lookup
  useEffect(() => {
    if (!medSearch.trim() || !activeLineId) return;
    const query = medSearch.trim();
    let active = true;
    const t = window.setTimeout(() => {
      apiListMedicines({ q: query })
        .then((page) => {
          if (!active) return;
          setMedResults(page.items);
          setMedActiveIdx(page.items.length ? 0 : -1);
          setMedAnswer({ query, failed: false });
        })
        .catch(() => {
          if (!active) return;
          setMedResults([]);
          setMedActiveIdx(-1);
          setMedAnswer({ query, failed: true });
        });
    }, 200);
    return () => {
      active = false;
      window.clearTimeout(t);
    };
  }, [medSearch, activeLineId]);

  // Debounced OTC medicine lookup for consultation prescription draft
  useEffect(() => {
    if (!otcQuery.trim()) return;
    const t = window.setTimeout(() => {
      apiListMedicines({ q: otcQuery.trim(), prescription: false })
        .then((page) => setOtcResults(page.items))
        .catch(() => setOtcResults([]));
    }, 200);
    return () => window.clearTimeout(t);
  }, [otcQuery]);

  const runSafetyCheck = useCallback(
    async (view: ApiPrescriptionView, linesMap: Record<string, ReviewLineState>) => {
      const medicineIds = [
        ...new Set(
          Object.values(linesMap)
            .map((l) => l.medicineId.trim())
            .filter(Boolean),
        ),
      ];
      if (!medicineIds.length) {
        setSafetyFlags([]);
        setSafetyChecked(false);
        return;
      }
      setSafetyBusy(true);
      try {
        const flags = await apiSafetyCheckPharmacistPrescription(token, view.id, {
          version: view.version,
          medicineIds,
        });
        setSafetyFlags(flags);
        setSafetyChecked(true);
      } catch (err) {
        if (err instanceof ApiError && (err.status === 409 || err.status === 404)) {
          setConflictId(view.id);
          setError(
            `${err.message} Phiên bản đơn hoặc quyền giữ duyệt đã thay đổi, hãy tải lại hồ sơ.`,
          );
        } else {
          setError(err instanceof ApiError ? err.message : "Không kiểm tra được cảnh báo an toàn.");
        }
      } finally {
        setSafetyBusy(false);
      }
    },
    [token],
  );

  const loadSuggestions = useCallback(
    async (view: ApiPrescriptionView) => {
      const lines = view.items.filter((l) => !l.medicineId && l.name?.trim());
      if (!lines.length) return setSuggestions({});
      setSuggestions("loading");
      try {
        const found = await apiSuggestMedicines(token, lines.map((l) => l.name ?? ""));
        setSuggestions(Object.fromEntries(lines.map((l, i) => [l.id, found[i]?.items ?? []])));
      } catch {
        setSuggestions("failed");
      }
    },
    [token],
  );

  const claimRx = useCallback(
    async (id: string) => {
      setBusy(true);
      setError("");
      setConflictId(null);
      setNotice("");
      try {
        const view = await apiClaimPharmacistPrescription(token, id);
        const now = Date.now();
        setClaimed(view);
        setClaimedAt(now);
        setNowTs(now);
        setReason("");
        setSafetyFlags([]);
        setSafetyChecked(false);
        const init: Record<string, ReviewLineState> = {};
        for (const l of view.items) {
          init[l.id] = initialReview(l);
        }
        setReviewLines(init);
        setActiveLineId(view.items[0]?.id ?? null);
        setMedSearch("");
        setMedResults([]);
        setMedActiveIdx(-1);
        setNotice("Đã nhận duyệt đơn (quyền giữ duyệt 15 phút).");
        void runSafetyCheck(view, init);
        void loadSuggestions(view);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Không nhận được đơn.");
      } finally {
        setBusy(false);
      }
    },
    [loadSuggestions, runSafetyCheck, token],
  );

  const decide = useCallback(
    async (status: BackendDecisionStatus) => {
      if (!claimed) return;
      const wrong =
        status === "DA_DUYET"
          ? claimed.items.findIndex(
              (l) => Object.keys(reviewErrors(l, reviewLines[l.id] ?? initialReview(l))).length > 0,
            )
          : -1;
      if (wrong >= 0) {
        setNotice("");
        return setError(`Dòng ${wrong + 1}: số lần mỗi ngày phải từ 1 đến 24, số ngày phải từ 1 đến 365.`);
      }
      if (status === "DA_DUYET") {
        const missing = claimed.items.filter((l) => needsMedicine(reviewLines[l.id] ?? initialReview(l)));
        if (missing.length) {
          setNotice("");
          return setError(unmatchedMessage(missing.map((l) => l.name ?? "Dòng không có tên")));
        }
      }
      setBusy(true);
      setError("");
      setConflictId(null);
      setNotice("");
      try {
        if (status === "DA_DUYET") {
          const items = claimed.items.map((line) => {
            const l = reviewLines[line.id] ?? initialReview(line);
            return {
              lineId: l.lineId,
              medicineId: l.medicineId || null,
              quantity: Number(l.quantity),
              ...dosageChanges(line, l),
            };
          });
          await apiDecidePharmacistPrescription(token, claimed.id, {
            version: claimed.version,
            status,
            items,
          });
        } else {
          if (!reason.trim()) {
            setBusy(false);
            return setError("Cần nhập lý do khi từ chối hoặc khuyên đi khám.");
          }
          await apiDecidePharmacistPrescription(token, claimed.id, {
            version: claimed.version,
            status,
            reason: reason.trim(),
          });
        }
        setNotice(`Đã ghi nhận quyết định: ${DECISION_LABEL[status]}.`);
        setClaimed(null);
        setClaimedAt(null);
        setReviewLines({});
        setSafetyFlags([]);
        setSafetyChecked(false);
        setReason("");
        setMedResults([]);
        setMedActiveIdx(-1);
        await refreshQueue();
      } catch (err) {
        if (err instanceof ApiError && (err.status === 409 || err.status === 404)) {
          setConflictId(claimed.id);
          setError(`${err.message} Vui lòng tải lại hồ sơ trước khi gửi quyết định khác.`);
        } else {
          setError(err instanceof ApiError ? err.message : "Chưa gửi được quyết định.");
        }
      } finally {
        setBusy(false);
      }
    },
    [claimed, reason, refreshQueue, reviewLines, token],
  );

  // Ctrl+Enter approves claimed prescription when idle
  useEffect(() => {
    if (!claimed || busy || tab !== "rx") return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        void decide("DA_DUYET");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, claimed, decide, tab]);

  async function openConsult(c: ApiConsultation) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const view =
        c.status === "CHO"
          ? await apiClaimPharmacistConsultation(token, c.id)
          : await apiGetPharmacistConsultation(token, c.id);
      setClaimedConsult(view);
      setConsultReply("");
      setOtcLines([]);
      if (c.status === "CHO") {
        setNotice("Đã nhận phiên tư vấn.");
        await refreshQueue();
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không mở được phiên tư vấn.");
    } finally {
      setBusy(false);
    }
  }

  async function sendConsultReply() {
    if (!claimedConsult || !consultReply.trim()) return;
    setBusy(true);
    setError("");
    try {
      const msg = await apiSendPharmacistConsultationMessage(
        token,
        claimedConsult.consultation.id,
        consultReply.trim(),
      );
      setClaimedConsult((prev) =>
        prev ? { ...prev, messages: [...prev.messages, msg] } : prev,
      );
      setConsultReply("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không gửi được tin nhắn.");
    } finally {
      setBusy(false);
    }
  }

  async function closeConsult() {
    if (!claimedConsult) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiClosePharmacistConsultation(token, claimedConsult.consultation.id);
      setNotice(`Đã đóng phiên tư vấn ${claimedConsult.consultation.id.slice(0, 8)}.`);
      setClaimedConsult((prev) =>
        prev ? { ...prev, consultation: { ...prev.consultation, status: "DA_DONG" } } : prev,
      );
      await refreshQueue();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không đóng được phiên tư vấn.");
    } finally {
      setBusy(false);
    }
  }

  async function issueOtcPrescription() {
    if (!claimedConsult || !otcLines.length) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const created = await apiIssueConsultationPrescription(token, claimedConsult.consultation.id, {
        items: otcLines.map((l) => ({
          medicineId: l.medicineId,
          quantity: Number(l.quantity),
          usage: l.usage.trim(),
        })),
      });
      setNotice(
        `Đã lập phiếu tư vấn mã ${created.id.slice(0, 8)}. Khách cần xác nhận trước khi phiếu vào hàng chờ duyệt.`,
      );
      setOtcLines([]);
      const refreshed = await apiGetPharmacistConsultation(token, claimedConsult.consultation.id);
      setClaimedConsult(refreshed);
      await refreshQueue();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Chưa lập được phiếu tư vấn.");
    } finally {
      setBusy(false);
    }
  }

  function applyDrugSelection(m: ApiMedicine, lineId = activeLineId, substitute = false) {
    if (!lineId || !claimed) return;
    const nextLines: Record<string, ReviewLineState> = {
      ...reviewLines,
      [lineId]: {
        ...reviewLines[lineId],
        substitute,
        medicineId: m.id,
        medicineLabel: `${m.name}${m.packageSize ? ` · ${m.packageSize}` : ""}`,
        unitPrice: m.price,
      },
    };
    setReviewLines(nextLines);
    setError("");
    setMedSearch("");
    setMedResults([]);
    setMedActiveIdx(-1);
    void runSafetyCheck(claimed, nextLines);
  }

  function onOmniKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!medResults.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setMedActiveIdx((i) => (i + 1) % medResults.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setMedActiveIdx((i) => (i - 1 + medResults.length) % medResults.length);
    } else if (e.key === "Enter" && medActiveIdx >= 0) {
      e.preventDefault();
      applyDrugSelection(medResults[medActiveIdx]);
    } else if (e.key === "Escape") {
      setMedResults([]);
      setMedActiveIdx(-1);
    }
  }

  const remainingHoldMs =
    claimed && claimedAt !== null ? Math.max(0, CLAIM_HOLD_MS - (nowTs - claimedAt)) : 0;

  const holdBadgeTone: "teal" | "amber" | "danger" =
    remainingHoldMs > 10 * 60 * 1000
      ? "teal"
      : remainingHoldMs > 5 * 60 * 1000
        ? "amber"
        : "danger";

  const referenceTotal = useMemo(() => {
    let total = 0;
    let hasAnyPrice = false;
    for (const line of Object.values(reviewLines)) {
      const qty = Number(line.quantity);
      if (line.unitPrice !== null && Number.isFinite(qty) && qty > 0) {
        total += line.unitPrice * qty;
        hasAnyPrice = true;
      }
    }
    return hasAnyPrice ? total : null;
  }, [reviewLines]);

  const allergyFlags = safetyFlags.filter((f) => f.allergy);
  const duplicateFlags = safetyFlags.filter((f) => f.activeMedicines + f.reviewedMedicines >= 2);
  const selectedBranch = branches.find((b) => b.id === branchId);

  const navItems: {
    id: WorkspaceTab;
    label: string;
    short: string;
    count: number;
    Icon: typeof ClipboardCheck;
  }[] = [
    { id: "overview", label: "Tổng quan ca trực", short: "Tổng quan", count: 0, Icon: LayoutDashboard },
    { id: "rx", label: "Hàng đợi đơn", short: "Duyệt", count: queue.length, Icon: ClipboardCheck },
    { id: "consultations", label: "Tư vấn trực tuyến", short: "Tư vấn", count: consultations.length, Icon: MessageCircle },
    { id: "transfers", label: "Kho & Lô hàng", short: "Kho", count: 0, Icon: Package },
    { id: "catalog", label: "Tra cứu thuốc", short: "Thuốc", count: 0, Icon: Search },
    { id: "lookup", label: "Tra khách & đơn cũ", short: "Khách", count: 0, Icon: Users },
    { id: "counter", label: "Thu tiền & tổng kết ca", short: "Ca bán", count: 0, Icon: ShoppingCart },
    { id: "assisted", label: "Đơn hỗ trợ khách", short: "Hỗ trợ", count: 0, Icon: Store },
  ];

  // Shared ClinicalAlertBanner (3 DESIGN.md levels: Cần xử lý / Cần đối chiếu / Lưu ý)
  const alertBannerContent = (
    <div className="space-y-2">
      {allergyFlags.length > 0 && (
        <Notice
          tone="danger"
          title={`Cần xử lý — Dị ứng hoạt chất: ${allergyFlags.map((f) => f.ingredient).join(", ")}`}
        >
          Khớp hồ sơ dị ứng đã khai của người bệnh. Dược sĩ cần kiểm tra và xử lý trước khi quyết định.
        </Notice>
      )}
      {duplicateFlags.length > 0 && (
        <div className="safety-callout my-0!">
          <p className="flex items-center gap-1.5 text-xs font-bold text-pe-callout-ink">
            <AlertTriangle aria-hidden className="size-3.5 shrink-0" />
            Cần đối chiếu — Trùng hoạt chất
          </p>
          <ul className="mt-1 space-y-0.5 text-[13px] leading-5 text-pe-callout-ink">
            {duplicateFlags.map((f) => (
              <li key={f.ingredientId} className="tabular-nums">
                <strong>{f.ingredient}</strong>: {f.activeMedicines} đang dùng +{" "}
                {f.reviewedMedicines} trong đơn này.
              </li>
            ))}
          </ul>
        </div>
      )}
      {safetyChecked && allergyFlags.length === 0 && duplicateFlags.length === 0 && (
        <div className="flex items-start gap-2 rounded-field border border-pe-teal/25 bg-pe-teal-soft px-3 py-2 text-xs text-pe-teal-dark">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>
            <strong>Lưu ý:</strong> Không phát hiện dị ứng hay trùng hoạt chất từ dữ liệu đã đối
            chiếu. Dược sĩ vẫn cần xem xét chuyên môn trước khi quyết định.
          </span>
        </div>
      )}
      {!safetyChecked && (
        <div className="flex items-start gap-2 rounded-field border border-staff-border bg-staff-canvas/60 px-3 py-2 text-xs text-pe-muted">
          <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>Khớp thuốc danh mục cho dòng đơn hoặc bấm Kiểm tra an toàn để đối chiếu.</span>
        </div>
      )}
    </div>
  );

  const catalogResult = quickResult?.query === quickQuery.trim() ? quickResult : null;
  const catalogResults = (
    <div aria-live="polite">
      {!quickQuery.trim() || !catalogResult || catalogResult.failed || !catalogResult.items.length ? (
        <p className="px-3 py-2 text-sm text-pe-muted">
          {!quickQuery.trim()
            ? "Nhập tên thuốc, hoạt chất hoặc số đăng ký ở thanh tra cứu."
            : !catalogResult
              ? "Đang tra cứu thuốc…"
              : catalogResult.failed
                ? "Không tải được kết quả tra cứu."
                : "Không tìm thấy thuốc khớp từ khóa."}
        </p>
      ) : (
        <ul className="divide-y divide-staff-border">
          {catalogResult.items.map((medicine) => (
            <li key={medicine.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-pe-ink">{medicine.name}</p>
                <p className="text-xs text-pe-muted">
                  {[medicine.registrationNumber, medicine.dosageForm, medicine.packageSize].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <RxBadge rx={medicine.prescription} />
                <span className="text-xs font-bold text-pe-ink tabular-nums">{money(medicine.price)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <div className="pharmacist-shell">
      {/* Top Bar (56px on desktop) — strictly real data */}
      <header className="pharmacist-topbar">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="truncate text-base font-bold text-pe-ink lg:sr-only 2xl:not-sr-only">Bàn làm việc dược sĩ</h1>
          {branches.length > 0 && (
            <label className="flex items-center gap-1.5 text-xs font-medium text-pe-muted">
              <Store aria-hidden className="size-4 shrink-0 text-pe-teal" />
              <span className="sr-only">Chi nhánh làm việc</span>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="field min-h-9 w-auto max-w-[200px] rounded-lg border-staff-border py-1 pr-6 pl-2 text-xs font-semibold text-pe-ink"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {/* Ctrl+K quick catalog search */}
        <div className="relative w-full min-w-0 max-w-sm sm:flex-1">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-pe-muted"
          />
          <input
            ref={quickSearchRef}
            type="search"
            value={quickQuery}
            onFocus={() => setQuickOpen(true)}
            onBlur={() => window.setTimeout(() => setQuickOpen(false), 150)}
            onChange={(e) => {
              setQuickQuery(e.target.value);
              setQuickOpen(true);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                event.currentTarget.blur();
                setQuickOpen(false);
              } else if (event.key === "Enter" && quickQuery.trim()) {
                setTab("catalog");
                setQuickOpen(false);
              }
            }}
            placeholder="Tra thuốc, hoạt chất, số đăng ký"
            aria-label="Tra thuốc, hoạt chất hoặc số đăng ký"
            aria-keyshortcuts="Control+K Meta+K"
            className="field min-h-9 rounded-lg border-staff-border py-1 pr-3 pl-8 text-xs"
          />
          {quickOpen && tab !== "catalog" && quickQuery.trim() && (
            <div className="absolute inset-x-0 z-30 mt-1 max-h-60 overflow-y-auto rounded-field border border-staff-border bg-white shadow-elevated">
              {catalogResults}
            </div>
          )}
        </div>

        <div className="flex max-w-full flex-wrap items-center gap-2">
          <Badge tone="amber">Chờ duyệt: {queue.length}</Badge>
          <button
            type="button"
            onClick={() => setTab("counter")}
            className="btn btn-outline min-h-9 px-2.5 py-1 text-xs"
          >
            <Clock aria-hidden className="size-3.5" /> Tổng kết ca
          </button>
          <div className="hidden items-center gap-2 border-l border-staff-border pl-2 xl:flex">
            <SafeImage src={images.pharmacist_avatar} alt="" round className="size-8 shrink-0" sizes="32px" />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-xs font-bold text-pe-ink">{account?.name ?? "Dược sĩ"}</p>
              <p className="truncate text-xs text-pe-muted">{selectedBranch?.name ?? "Chưa chọn chi nhánh"}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void refreshQueue()}
            aria-label="Làm mới hàng đợi"
            title="Làm mới"
            className="btn btn-outline min-h-9 px-2.5 py-1 text-xs"
          >
            <RotateCcw aria-hidden className="size-3.5" />
          </button>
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

      {/* Mobile Horizontal Tabs */}
      <div
        role="group"
        aria-label="Điều hướng bàn làm việc dược sĩ"
        className="pharmacist-mobile-nav"
      >
        {navItems.map(({ id, label, count }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => setTab(id)}
              className={cx(
                "inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                active ? "bg-pe-teal text-white" : "text-pe-muted hover:bg-staff-canvas hover:text-pe-ink",
              )}
            >
              <span>{label}</span>
              {count > 0 && (
                <span
                  className={cx(
                    "grid h-5 min-w-5 place-items-center rounded-full px-1 text-xs font-bold tabular-nums",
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
          aria-label="Điều hướng nghiệp vụ dược sĩ"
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

          {navItems.map(({ id, label, short, count, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                aria-label={count > 0 ? `${label} (${count})` : label}
                aria-current={active ? "page" : undefined}
                title={count > 0 ? `${label} (${count})` : label}
                onClick={() => setTab(id)}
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

        <div className="pharmacist-content space-y-3">
          {error && (
            <Notice tone="danger" title="Không thể thực hiện">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>{error}</span>
                {conflictId && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void claimRx(conflictId)}
                    className="btn btn-outline min-h-9 px-3 py-1 text-xs"
                  >
                    <RotateCcw aria-hidden className="size-3.5" /> Tải lại hồ sơ
                  </button>
                )}
              </div>
            </Notice>
          )}
          {notice && <Notice tone="teal">{notice}</Notice>}

          {/* TAB 0: Shift Overview (DESIGN.md Section 6) */}
          {tab === "overview" && (
            <ApiPharmacistShiftOverview
              token={token}
              branchId={branchId}
              branchName={selectedBranch?.name ?? ""}
              queue={queue}
              consultations={consultations}
              busy={busy}
              onRefresh={() => void refreshQueue()}
              onClaimPrescription={(id) => {
                setTab("rx");
                void claimRx(id);
              }}
              onOpenRxQueue={() => setTab("rx")}
              onOpenConsultations={() => setTab("consultations")}
              onOpenTransfers={() => setTab("transfers")}
              onOpenCounter={() => setTab("counter")}
              onOpenCatalog={() => setTab("catalog")}
            />
          )}

          {/* TAB 1: Prescription Verification */}
          {tab === "rx" && (
            <div className="flex min-w-0 flex-col items-stretch gap-3 xl:flex-row xl:items-start">
              {queueOpen ? (
                <aside
                  aria-label="Hàng đợi đơn chờ duyệt"
                  className="w-full shrink-0 rounded-card border border-staff-border bg-staff-surface p-3 xl:w-[280px]"
                >
                  <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-staff-border pb-2">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-pe-ink">Chờ tiếp nhận</h2>
                      <span className="rounded-full bg-pe-amber-soft px-2 py-0.5 text-xs font-bold text-pe-amber tabular-nums">
                        {queue.length}
                      </span>
                    </div>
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

                  {!queue.length ? (
                    <p className="py-6 text-center text-xs text-pe-muted">
                      Không còn đơn ở trạng thái CHO_DUYET.
                    </p>
                  ) : (
                    <div className="max-h-[68vh] space-y-2 overflow-y-auto pr-0.5">
                      {queue.map((entry) => {
                        const isCurrent = claimed?.id === entry.id;
                        return (
                          <div
                            key={entry.id}
                            className={cx(
                              "rounded-field border px-3 py-2.5 transition-colors",
                              isCurrent
                                ? "border-2! border-pe-teal! bg-pe-teal-soft/35"
                                : "border-staff-border bg-staff-surface hover:border-pe-teal/50",
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <strong className="truncate text-[13px] font-bold text-pe-ink">
                                {entry.type === "PHIEU_DUOC_SI" ? "Phiếu dược sĩ" : "Đơn bác sĩ"}
                              </strong>
                              <Badge tone="amber">v{entry.version}</Badge>
                            </div>
                            <p className="mt-1 text-xs text-pe-muted tabular-nums">
                              Mã {entry.id.slice(0, 8)} ·{" "}
                              {new Date(entry.createdAt).toLocaleTimeString("vi-VN", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void claimRx(entry.id)}
                              className="btn btn-primary mt-2 min-h-9 w-full py-1.5 text-xs"
                            >
                              {isCurrent ? "Đang đối chiếu" : "Nhận đơn"}
                            </button>
                          </div>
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
                  <ChevronRight aria-hidden className="size-4" /> Mở hàng đợi ({queue.length})
                </button>
              )}

              <div className="min-w-0 flex-1">
                {!claimed ? (
                  <Card className="border-staff-border py-14 text-center shadow-none">
                    <Clock aria-hidden className="mx-auto size-8 text-pe-muted" />
                    <p className="mt-3 text-sm font-medium text-pe-ink">Chưa mở hồ sơ đối chiếu</p>
                    <p className="mt-1 text-xs text-pe-muted">
                      Chọn một đơn trong hàng đợi và bấm <strong>Nhận đơn</strong> để xem ảnh gốc và đối chiếu dòng thuốc.
                    </p>
                  </Card>
                ) : (
                  <div className="pharmacist-split">
                    {/* Column 1: CustomerContextCard + PrescriptionImageCanvas */}
                    <div className="min-w-0 space-y-3 xl:max-h-[calc(100dvh-88px)] xl:overflow-y-auto xl:pr-1">
                      <div className="rounded-card border border-staff-border bg-staff-surface p-3.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold tracking-wide text-pe-muted uppercase">
                              {claimed.type === "PHIEU_DUOC_SI" ? "Phiếu dược sĩ" : "Đơn bác sĩ"} · v{claimed.version}
                            </p>
                            <h2 className="mt-0.5 text-lg font-bold text-pe-ink tabular-nums">
                              Mã đơn {claimed.id.slice(0, 8)}
                            </h2>
                            <p className="mt-0.5 text-xs text-pe-muted tabular-nums">
                              Ngày kê: {claimed.prescribedDate ? dmy(claimed.prescribedDate) : "Chưa có"}
                            </p>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <Badge tone={holdBadgeTone}>
                              Giữ quyền duyệt: {formatCountdown(remainingHoldMs)}
                            </Badge>
                            {remainingHoldMs === 0 && (
                              <span className="text-xs font-semibold text-pe-danger">
                                Đã quá hạn giữ duyệt
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {claimed.hasImage ? (
                        <PrescriptionImageCanvas caption="Ảnh đơn gốc · Thao tác chỉ ảnh hưởng bản xem.">
                          <ApiPrescriptionImage
                            token={token}
                            prescriptionId={claimed.id}
                            scope="pharmacist"
                            alt="Ảnh đơn thuốc gốc"
                            className="max-h-96"
                          />
                        </PrescriptionImageCanvas>
                      ) : (
                        <div className="rounded-card border border-staff-border bg-staff-surface p-8 text-center text-sm text-pe-muted">
                          Hồ sơ không có ảnh đính kèm.
                        </div>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-col overflow-hidden rounded-card border border-staff-border bg-staff-surface xl:max-h-[calc(100dvh-88px)]">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-staff-border bg-staff-canvas/60 px-3.5 py-2.5">
                        <div className="flex items-center gap-2">
                          <strong className="text-sm font-bold text-pe-ink">Đối chiếu dòng thuốc</strong>
                          <span className="text-xs font-medium text-pe-muted tabular-nums">
                            {claimed.items.length} dòng
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={safetyBusy}
                          onClick={() => void runSafetyCheck(claimed, reviewLines)}
                          className="inline-flex min-h-8 items-center gap-1 rounded-full border border-staff-border bg-white px-2.5 text-xs font-semibold text-pe-teal hover:bg-pe-teal-soft disabled:opacity-50"
                        >
                          <ShieldCheck aria-hidden className="size-3.5" />
                          {safetyBusy ? "Đang kiểm tra..." : "Kiểm tra an toàn"}
                        </button>
                      </div>

                      <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
                        {alertBannerContent}

                        {activeLineId && (
                          <div className="rounded-field border border-staff-border bg-staff-canvas/60 p-3">
                            <Field label="Tìm nhanh thuốc để gán cho dòng đang chọn (↑ / ↓ / Enter / Esc)">
                              <input
                                ref={medSearchRef}
                                className="field min-h-9 py-1.5 text-sm"
                                placeholder="Gõ tên biệt dược hoặc hoạt chất..."
                                value={medSearch}
                                onChange={(e) => setMedSearch(e.target.value)}
                                onKeyDown={onOmniKeyDown}
                              />
                            </Field>
                            {medSearch.trim() && medAnswer?.query === medSearch.trim() && medResults.length === 0 && (
                              <p role="status" className="mt-2 text-sm font-semibold text-pe-danger">
                                {medAnswer.failed
                                  ? "Chưa tra được danh mục. Hãy thử lại."
                                  : "Không có trong danh mục"}
                                {!medAnswer.failed && (
                                  <span className="block text-xs font-normal text-pe-muted">
                                    Có thể danh mục viết khác. Hãy thử gõ vài chữ đầu của tên.
                                  </span>
                                )}
                              </p>
                            )}
                            {medSearch.trim() && medResults.length > 0 && (
                              <div className="mt-2 max-h-48 overflow-y-auto rounded-field border border-staff-border bg-white">
                                <table className="w-full border-collapse text-left text-xs">
                                  <thead className="sticky top-0 bg-staff-canvas text-pe-muted">
                                    <tr className="border-b border-staff-border">
                                      <th className="px-2.5 py-1.5 font-semibold">Tên thuốc</th>
                                      <th className="px-2.5 py-1.5 font-semibold">Quy cách</th>
                                      <th className="px-2.5 py-1.5 font-semibold">Phân loại</th>
                                      <th className="px-2.5 py-1.5 text-right font-semibold">Giá</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-staff-border">
                                    {medResults.map((m, idx) => (
                                      <tr
                                        key={m.id}
                                        onClick={() => applyDrugSelection(m)}
                                        className={cx(
                                          "cursor-pointer transition-colors",
                                          idx === medActiveIdx ? "bg-pe-teal-soft" : "hover:bg-staff-canvas",
                                        )}
                                      >
                                        <td className="px-2.5 py-2 font-semibold text-pe-ink">{m.name}</td>
                                        <td className="px-2.5 py-2 text-pe-muted">{m.packageSize || "—"}</td>
                                        <td className="px-2.5 py-2">
                                          <RxBadge rx={m.prescription} />
                                        </td>
                                        <td className="px-2.5 py-2 text-right font-semibold text-pe-ink tabular-nums">
                                          {money(m.price)}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        )}

                        <div className="overflow-x-auto rounded-field border border-staff-border">
                          <table className="w-full min-w-[460px] border-collapse text-left text-[13px]">
                            <thead className="sticky top-0 bg-staff-canvas">
                              <tr className="border-b border-staff-border text-xs font-semibold tracking-wide text-pe-muted uppercase">
                                <th scope="col" className="px-2.5 py-2">Trên đơn</th>
                                <th scope="col" className="px-2.5 py-2">Khớp danh mục</th>
                                <th scope="col" className="px-2.5 py-2 text-right">SL kê</th>
                                <th scope="col" className="px-2.5 py-2 text-right">SL duyệt</th>
                                <th scope="col" className="px-2.5 py-2 text-right">Tạm tính</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-staff-border">
                              {claimed.items.map((line) => {
                                const state = reviewLines[line.id] ?? initialReview(line);
                                const setDosage = (patch: Partial<DosageFields>) =>
                                  setReviewLines((prev) => ({
                                    ...prev,
                                    [line.id]: { ...(prev[line.id] ?? state), ...patch },
                                  }));
                                const isSelected = activeLineId === line.id;
                                const qtyNum = Number(state.quantity);
                                const subtotal =
                                  state.unitPrice !== null && Number.isFinite(qtyNum) && qtyNum > 0
                                    ? state.unitPrice * qtyNum
                                    : null;
                                const unmatched = needsMedicine(state);
                                const found = typeof suggestions === "string" ? [] : (suggestions[line.id] ?? []);
                                return (
                                  <Fragment key={line.id}>
                                  <tr
                                    className={cx(
                                      "h-10 align-top",
                                      unmatched ? "bg-pe-danger/10" : isSelected && "bg-pe-teal-soft/35",
                                    )}
                                  >
                                    <td className={cx("px-2.5 py-1.5", line.needsReview && "bg-pe-callout-bg")}>
                                      <p className="font-semibold text-pe-ink">{line.name}</p>
                                      <div className="mt-1 space-y-1 text-xs text-pe-muted">
                                        <input
                                          type="text"
                                          maxLength={60}
                                          aria-label={`Liều mỗi lần của ${line.name}`}
                                          placeholder="Liều mỗi lần"
                                          className="field min-h-8 px-2 py-1 text-sm"
                                          value={state.dosePerTime}
                                          onChange={(e) => setDosage({ dosePerTime: e.target.value })}
                                        />
                                        <div className="flex flex-wrap items-center gap-1">
                                          <span className="whitespace-nowrap">
                                            <input
                                              type="number"
                                              min={1}
                                              max={24}
                                              aria-label={`Số lần mỗi ngày của ${line.name}`}
                                              className="field min-h-8 w-11 px-1.5 py-1 text-sm tabular-nums"
                                              value={state.timesPerDay}
                                              onChange={(e) => setDosage({ timesPerDay: e.target.value })}
                                            />
                                            {" "}lần/ngày
                                          </span>
                                          <span className="whitespace-nowrap">
                                            <input
                                              type="number"
                                              min={1}
                                              max={365}
                                              aria-label={`Số ngày dùng của ${line.name}`}
                                              className="field min-h-8 w-11 px-1.5 py-1 text-sm tabular-nums"
                                              value={state.days}
                                              onChange={(e) => setDosage({ days: e.target.value })}
                                            />
                                            {" "}ngày
                                          </span>
                                        </div>
                                        <input
                                          type="text"
                                          maxLength={500}
                                          aria-label={`Cách dùng của ${line.name}`}
                                          placeholder="Cách dùng"
                                          className="field min-h-8 px-2 py-1 text-sm"
                                          value={state.usage}
                                          onChange={(e) => setDosage({ usage: e.target.value })}
                                        />
                                      </div>
                                    </td>
                                    <td className="px-2.5 py-1.5">
                                      <p className={cx("text-xs font-medium", unmatched ? "font-bold text-pe-danger" : "text-pe-ink")}>
                                        {state.medicineLabel ||
                                          (state.medicineId
                                            ? state.medicineId.slice(0, 8)
                                            : unmatched
                                              ? "Chưa khớp"
                                              : "Không duyệt dòng này")}
                                      </p>
                                      {state.substitute && (
                                        <p className="text-xs font-semibold text-pe-amber">{SUBSTITUTE_NOTE}</p>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setActiveLineId(line.id);
                                          setMedSearch("");
                                          medSearchRef.current?.focus();
                                        }}
                                        className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-pe-teal hover:underline"
                                      >
                                        <Search aria-hidden className="size-3" /> Tìm &amp; khớp
                                      </button>
                                    </td>
                                    <td className="px-2.5 py-1.5 text-right font-medium text-pe-muted tabular-nums">
                                      {line.requestedQuantity ?? "—"}
                                    </td>
                                    <td className="px-2.5 py-1.5 text-right">
                                      <input
                                        type="number"
                                        min={0}
                                        max={line.requestedQuantity ?? undefined}
                                        aria-label={`Số lượng duyệt cho ${line.name}`}
                                        className="field min-h-8 w-20 px-2 py-1 text-right text-sm tabular-nums"
                                        value={state.quantity}
                                        onChange={(e) =>
                                          setReviewLines((prev) => ({
                                            ...prev,
                                            [line.id]: { ...state, quantity: e.target.value },
                                          }))
                                        }
                                      />
                                    </td>
                                    <td className="px-2.5 py-1.5 text-right font-semibold whitespace-nowrap text-pe-ink tabular-nums">
                                      {subtotal !== null ? money(subtotal) : "—"}
                                    </td>
                                  </tr>
                                  {unmatched && (
                                    <tr className="border-t-0! bg-pe-danger/10">
                                      <td colSpan={5} className="px-2.5 pt-0 pb-2.5">
                                        {suggestions === "loading" && (
                                          <p className="text-xs text-pe-muted">Đang tìm thuốc gợi ý...</p>
                                        )}
                                        {suggestions === "failed" && (
                                          <p className="text-xs text-pe-muted">
                                            Chưa lấy được gợi ý. Hãy dùng ô tìm thuốc ở trên.{" "}
                                            <button
                                              type="button"
                                              className="font-semibold text-pe-teal hover:underline"
                                              onClick={() => void loadSuggestions(claimed)}
                                            >
                                              Thử lại
                                            </button>
                                          </p>
                                        )}
                                        {typeof suggestions !== "string" && found.length === 0 && (
                                          <p className="text-xs text-pe-muted">
                                            Không có gợi ý cùng hoạt chất và hàm lượng trong danh mục.
                                          </p>
                                        )}
                                        {found.length > 0 && (
                                          <ul aria-label={`Thuốc gợi ý cho ${line.name}`} className="space-y-1.5">
                                            {found.map(({ medicine, ingredients, match }) => {
                                              const exact = match === "DUNG_TEN_THUOC";
                                              return (
                                                <li
                                                  key={medicine.id}
                                                  className="flex items-start justify-between gap-2 rounded-field border border-staff-border bg-white px-2.5 py-2"
                                                >
                                                  <div className="min-w-0 text-xs text-pe-muted">
                                                    <p className="text-[13px] font-semibold text-pe-ink">{medicine.name}</p>
                                                    <p>
                                                      {ingredients
                                                        .map((i) => [i.name, i.strength].filter(Boolean).join(" "))
                                                        .join(" + ")}
                                                      {medicine.dosageForm && ` · ${medicine.dosageForm}`}
                                                    </p>
                                                    <p className={cx("font-semibold", exact ? "text-pe-success" : "text-pe-amber")}>
                                                      {exact
                                                        ? "Đúng tên thuốc"
                                                        : `Cùng hoạt chất, cùng hàm lượng. ${SUBSTITUTE_NOTE}`}
                                                    </p>
                                                  </div>
                                                  <button
                                                    type="button"
                                                    disabled={busy}
                                                    aria-label={`Chọn ${medicine.name} cho ${line.name}`}
                                                    onClick={() => applyDrugSelection(medicine, line.id, !exact)}
                                                    className="btn btn-primary min-h-8 shrink-0 px-3 py-1 text-xs"
                                                  >
                                                    Chọn
                                                  </button>
                                                </li>
                                              );
                                            })}
                                          </ul>
                                        )}
                                        <button
                                          type="button"
                                          disabled={busy}
                                          aria-label={`Không có ${line.name} tại nhà thuốc`}
                                          onClick={() => {
                                            setError("");
                                            setReviewLines((prev) => ({ ...prev, [line.id]: { ...state, quantity: "0" } }));
                                          }}
                                          className="btn btn-outline mt-2 min-h-8 px-3 py-1 text-xs"
                                        >
                                          Không có tại nhà thuốc
                                        </button>
                                      </td>
                                    </tr>
                                  )}
                                  </Fragment>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        <div>
                          <Field label="Lý do (bắt buộc khi Từ chối hoặc Khuyên đi khám)">
                            <textarea
                              rows={2}
                              maxLength={500}
                              className="field min-h-12 text-sm"
                              placeholder="Ghi lý do từ chối, khuyên đi khám hoặc lời dặn đối chiếu..."
                              value={reason}
                              onChange={(e) => setReason(e.target.value)}
                            />
                          </Field>
                        </div>
                      </div>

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
                            disabled={busy}
                            onClick={() => void decide("KHUYEN_DI_KHAM")}
                            className="btn btn-outline min-h-9 px-3 py-1.5 text-xs"
                          >
                            Khuyên đi khám
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void decide("TU_CHOI")}
                            className="btn btn-outline min-h-9 px-3 py-1.5 text-xs"
                          >
                            <MessageSquareWarning aria-hidden className="size-3.5" /> Từ chối
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void decide("DA_DUYET")}
                            className="btn btn-approve min-h-9 px-4 py-1.5 text-sm"
                          >
                            <Check aria-hidden className="size-4" /> Duyệt đơn
                          </button>
                        </div>
                      </div>
                    </div>

                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: Consultations */}
          {tab === "consultations" && (
            <div className="flex min-w-0 flex-col items-stretch gap-3 xl:flex-row xl:items-start">
              {consultQueueOpen ? (
                <aside
                  aria-label="Hàng chờ tư vấn"
                  className="w-full shrink-0 rounded-card border border-staff-border bg-staff-surface p-3 xl:w-[280px]"
                >
                  <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-staff-border pb-2">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-pe-ink">Phiên tư vấn</h2>
                      <span className="rounded-full bg-pe-teal-soft px-2 py-0.5 text-xs font-bold text-pe-teal tabular-nums">
                        {consultations.length}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConsultQueueOpen(false)}
                      aria-label="Thu gọn danh sách tư vấn"
                      className="grid size-8 place-items-center rounded-lg text-pe-muted hover:bg-staff-canvas hover:text-pe-ink"
                    >
                      <ChevronLeft aria-hidden className="size-4" />
                    </button>
                  </div>

                  {!consultations.length ? (
                    <p className="py-6 text-center text-xs text-pe-muted">Chưa có phiên tư vấn nào.</p>
                  ) : (
                    <div className="max-h-[68vh] space-y-2 overflow-y-auto pr-0.5">
                      {consultations.map((c) => {
                        const isCurrent = claimedConsult?.consultation.id === c.id;
                        return (
                          <div
                            key={c.id}
                            className={cx(
                              "rounded-field border p-3 transition-colors",
                              isCurrent
                                ? "border-2! border-pe-teal! bg-pe-teal-soft/35"
                                : "border-staff-border bg-staff-surface",
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <strong className="text-[13px] text-pe-ink tabular-nums">
                                Phiên {c.id.slice(0, 8)}
                              </strong>
                              <Badge
                                tone={
                                  c.status === "CHO"
                                    ? "amber"
                                    : c.status === "DA_DONG"
                                      ? "gray"
                                      : "teal"
                                }
                              >
                                {statusLabel("consultation", c.status)}
                              </Badge>
                            </div>
                            <p className="mt-1 text-xs text-pe-muted tabular-nums">
                              {new Date(c.createdAt).toLocaleString("vi-VN")}
                            </p>
                            {c.prescriptionId && (
                              <p className="mt-1 text-xs font-medium text-pe-teal tabular-nums">
                                Phiếu OTC: {c.prescriptionId.slice(0, 8)}
                              </p>
                            )}
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void openConsult(c)}
                              className="btn btn-primary mt-2 min-h-9 w-full py-1.5 text-xs"
                            >
                              {c.status === "CHO" ? "Nhận tư vấn" : "Mở phiên"}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </aside>
              ) : (
                <button
                  type="button"
                  onClick={() => setConsultQueueOpen(true)}
                  className="btn btn-outline min-h-10 shrink-0 self-start rounded-field px-3 py-2 text-xs"
                >
                  <ChevronRight aria-hidden className="size-4" /> Mở danh sách ({consultations.length})
                </button>
              )}

              <Card className="min-w-0 flex-1 border-staff-border shadow-none">
                {!claimedConsult ? (
                  <p className="py-12 text-center text-sm text-pe-muted">
                    Chọn một phiên tư vấn bên trái để xem tóm tắt đã được khách đồng ý chia sẻ và trao đổi.
                  </p>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-staff-border pb-3">
                      <div>
                        <h2 className="text-lg font-bold text-pe-ink tabular-nums">
                          Phiên tư vấn {claimedConsult.consultation.id.slice(0, 8)}
                        </h2>
                        <p className="text-xs text-pe-muted">
                          Trạng thái: {statusLabel("consultation", claimedConsult.consultation.status)}
                        </p>
                      </div>
                      {claimedConsult.consultation.status !== "DA_DONG" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void closeConsult()}
                          className="btn btn-outline min-h-9 px-3.5 py-1.5 text-xs"
                        >
                          Đóng phiên
                        </button>
                      )}
                    </div>

                    <div className="pharmacist-split">
                      <div className="min-w-0 space-y-2">
                        <h3 className="text-sm font-semibold text-pe-ink">Trao đổi &amp; tóm tắt chia sẻ</h3>
                        <div className="max-h-72 space-y-2 overflow-y-auto rounded-field border border-staff-border bg-staff-canvas/60 p-3">
                          {claimedConsult.messages.length === 0 ? (
                            <p className="text-xs text-pe-muted">Chưa có tin nhắn trong phiên này.</p>
                          ) : (
                            claimedConsult.messages.map((m, idx) => {
                              const isPharmacist = m.senderRole === "DUOC_SI";
                              return (
                                <div
                                  key={idx}
                                  className={cx(
                                    "rounded-field border p-2.5 text-sm",
                                    isPharmacist
                                      ? "ml-6 border-pe-teal/30 bg-pe-teal-soft/50 text-pe-ink"
                                      : "mr-6 border-staff-border bg-white text-pe-ink",
                                  )}
                                >
                                  <div className="mb-1 flex items-center justify-between gap-2 text-xs text-pe-muted">
                                    <strong className="font-semibold text-pe-ink">
                                      {isPharmacist ? "Dược sĩ" : "Khách hàng"}
                                    </strong>
                                    <span className="tabular-nums">
                                      {new Date(m.createdAt).toLocaleTimeString("vi-VN", {
                                        hour: "2-digit",
                                        minute: "2-digit",
                                      })}
                                    </span>
                                  </div>
                                  <p className="whitespace-pre-wrap">{m.content}</p>
                                </div>
                              );
                            })
                          )}
                        </div>

                        {claimedConsult.consultation.status !== "DA_DONG" && (
                          <form
                            className="flex flex-wrap gap-2"
                            onSubmit={(e) => {
                              e.preventDefault();
                              void sendConsultReply();
                            }}
                          >
                            <input
                              className="field min-h-10 min-w-0 flex-1 py-2 text-sm"
                              placeholder="Nhập phản hồi cho khách hàng..."
                              maxLength={2000}
                              value={consultReply}
                              onChange={(e) => setConsultReply(e.target.value)}
                            />
                            <button
                              type="submit"
                              disabled={busy || !consultReply.trim()}
                              className="btn btn-primary min-h-10 px-4 py-2 text-sm"
                            >
                              <Send aria-hidden className="size-4" /> Gửi tin nhắn
                            </button>
                          </form>
                        )}
                      </div>

                      <div className="min-w-0 rounded-field border border-staff-border p-3">
                      {claimedConsult.consultation.prescriptionId ? (
                        <Notice tone="teal" title="Đã lập phiếu tư vấn">
                          Mã phiếu: <code>{claimedConsult.consultation.prescriptionId}</code>. Khách hàng cần
                          xác nhận trước khi phiếu chuyển sang hàng chờ duyệt.
                        </Notice>
                      ) : claimedConsult.consultation.status !== "DA_DONG" ? (
                        <div className="space-y-3 border-t border-staff-border pt-4">
                          <h3 className="text-sm font-semibold text-pe-ink">Lập phiếu thuốc không kê đơn</h3>
                          <p className="text-xs text-pe-muted">
                            Phiếu dược sĩ chỉ thêm được thuốc không kê đơn.
                          </p>
                          <Field label="Tìm thuốc không kê đơn">
                            <input
                              className="field min-h-10 py-2 text-sm"
                              placeholder="Ví dụ: paracetamol, oresol..."
                              value={otcQuery}
                              onChange={(e) => setOtcQuery(e.target.value)}
                            />
                          </Field>
                          {otcResults.length > 0 && (
                            <ul className="max-h-44 divide-y divide-staff-border overflow-y-auto rounded-field border border-staff-border bg-white">
                              {otcResults.map((m) => (
                                <li key={m.id}>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (otcLines.some((l) => l.medicineId === m.id)) return;
                                      setOtcLines((prev) => [
                                        ...prev,
                                        { medicineId: m.id, medicineName: m.name, quantity: "1", usage: "" },
                                      ]);
                                      setOtcQuery("");
                                      setOtcResults([]);
                                    }}
                                    className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-pe-teal-soft"
                                  >
                                    <span className="font-medium text-pe-ink">{m.name}</span>
                                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-pe-teal">
                                      <Plus aria-hidden className="size-3.5" /> Thêm
                                    </span>
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                          {otcLines.map((line) => (
                            <div
                              key={line.medicineId}
                              className="grid gap-2.5 rounded-field border border-staff-border bg-staff-canvas p-3 sm:grid-cols-[1fr_90px_auto]"
                            >
                              <p className="self-center text-sm font-semibold text-pe-ink">
                                {line.medicineName}
                              </p>
                              <input
                                type="number"
                                min={1}
                                aria-label={`Số lượng cho ${line.medicineName}`}
                                className="field min-h-9 px-2 py-1 text-sm tabular-nums"
                                value={line.quantity}
                                onChange={(e) =>
                                  setOtcLines((prev) =>
                                    prev.map((x) =>
                                      x.medicineId === line.medicineId ? { ...x, quantity: e.target.value } : x,
                                    ),
                                  )
                                }
                              />
                              <button
                                type="button"
                                aria-label={`Xóa ${line.medicineName}`}
                                onClick={() =>
                                  setOtcLines((prev) => prev.filter((x) => x.medicineId !== line.medicineId))
                                }
                                className="btn btn-outline min-h-9 px-3 py-1"
                              >
                                <Trash2 aria-hidden className="size-4" />
                              </button>
                              <input
                                className="field min-h-9 px-3 py-1.5 text-sm sm:col-span-3"
                                placeholder="Cách dùng"
                                value={line.usage}
                                onChange={(e) =>
                                  setOtcLines((prev) =>
                                    prev.map((x) =>
                                      x.medicineId === line.medicineId ? { ...x, usage: e.target.value } : x,
                                    ),
                                  )
                                }
                              />
                            </div>
                          ))}
                          <button
                            type="button"
                            disabled={busy || !otcLines.length}
                            onClick={() => void issueOtcPrescription()}
                            className="btn btn-prescription min-h-11"
                          >
                            Lập phiếu tư vấn
                          </button>
                        </div>
                      ) : (
                        <p className="text-sm text-pe-muted">Phiên đã đóng.</p>
                      )}
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            </div>
          )}

          {tab === "catalog" && (
            <Card className="border-staff-border shadow-none">
              <h2 className="mb-3 text-base font-bold text-pe-ink">Tra cứu thuốc</h2>
              <div className="overflow-hidden rounded-field border border-staff-border">
                {catalogResults}
              </div>
            </Card>
          )}

          {/* TAB 3: Customer Lookup (LOOKUP) */}
          {tab === "lookup" && <BranchLookupPanel token={token} branchId={branchId} />}

          {/* TAB 4: Counter Receipts, Invoices & Shift Summary (COUNTER / INVOICE) */}
          {tab === "counter" && <BranchCounterPanel token={token} branchId={branchId} />}

          {/* TAB 5: Inter-branch Transfers (TRANSFER) */}
          {tab === "transfers" && (
            <BranchTransferPanel token={token} branchId={branchId} branches={branches} />
          )}

          {/* TAB 6: Assisted Orders (ASSIST) */}
          {tab === "assisted" && <BranchAssistedOrderPanel token={token} branchId={branchId} />}
        </div>
      </div>
    </div>
  );
}
