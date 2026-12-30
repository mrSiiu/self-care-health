"use client";

import { useEffect, useRef, useState } from "react";
import { images } from "@/assets/images";
import { SafeImage } from "@/components/media/safe-image";
import { Badge, Card, Empty, Notice, RxStatusBadge } from "@/components/ui";
import {
  AlertTriangle,
  CalendarClock,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  FileText,
  LayoutDashboard,
  LogOut,
  Pill,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Stethoscope,
  UserPlus,
  Users,
} from "@/components/ui/icons";
import { ApiDoctorWorkspace } from "@/features/care-circle/api-doctor-workspace";
import {
  DemoFollowUpTab,
  DemoHealthRecordTab,
} from "@/features/care-circle/demo-doctor-clinical-tabs";
import {
  DemoConsultationWorkspace,
  DemoTemplatesTab,
  INITIAL_CLINICAL_TEMPLATES,
  type ClinicalTemplate,
} from "@/features/care-circle/demo-doctor-consultation";
import {
  DemoDoctorDashboardQueue,
  type DemoQueuePatient,
} from "@/features/care-circle/demo-doctor-dashboard";
import {
  DemoAnalyticsOverview,
  DemoTelehealthRoom,
} from "@/features/care-circle/demo-doctor-telehealth";
import { cx, dmy } from "@/lib/utils";
import { PROFILE, getMedicine } from "@/mocks";
import { useStore } from "@/store";
import type { SideEffectReport } from "@/types";

type DoctorTab =
  | "queue"
  | "consult"
  | "telehealth"
  | "records"
  | "followups"
  | "templates"
  | "reports"
  | "patients"
  | "invitations";
type StatusTab = "new" | "replied" | "all";
type SeverityFilter = "all" | SideEffectReport["level"];

const LEVEL = {
  mild: ["Nhẹ", "gray"],
  moderate: ["Vừa", "amber"],
  severe: ["Nặng", "danger"],
} as const;
const RANK = { severe: 0, moderate: 1, mild: 2 };

export function DoctorReports() {
  const { authMode, apiToken } = useStore();
  if (authMode === "api" && apiToken) {
    return <ApiDoctorWorkspace token={apiToken} />;
  }
  return <DemoDoctorWorkspace />;
}

interface DemoPatient {
  id: string;
  name: string;
  subtitle: string;
  allergies: string[];
}

function DemoDoctorWorkspace() {
  const { account, signOut, reports: all, followers, reminders, prescriptions, appointments, patch, notify } = useStore();
  const [railTab, setRailTab] = useState<DoctorTab>("queue");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [panelOpen, setPanelOpen] = useState(true);
  const [consultPatient, setConsultPatient] = useState<DemoQueuePatient | null>(null);
  const [telePatient, setTelePatient] = useState<DemoQueuePatient | null>(null);
  const [templates, setTemplates] = useState<ClinicalTemplate[]>(INITIAL_CLINICAL_TEMPLATES);
  const [activeTemplate, setActiveTemplate] = useState<ClinicalTemplate | null>(null);
  const [consultKey, setConsultKey] = useState(0);
  const [patientSearch, setPatientSearch] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>("demo-bn-01");
  const [inviteId, setInviteId] = useState("");
  const [inviteError, setInviteError] = useState("");

  const [tab, setTab] = useState<StatusTab>("new");
  const [severity, setSeverity] = useState<SeverityFilter>("all");
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  const quickSearchRef = useRef<HTMLInputElement>(null);
  const [quickQuery, setQuickQuery] = useState("");
  const [quickOpen, setQuickOpen] = useState(false);

  const doctorShare = followers.find((f) => f.kind === "doctor" && f.name === account?.name);
  const sharedReports = !!doctorShare?.shares.sideEffects;
  const sharedSchedule = !!doctorShare?.shares.schedule;
  const sharedRx = !!doctorShare?.shares.prescriptions;

  const demoPatients: DemoPatient[] =
    sharedSchedule || sharedRx || sharedReports
      ? [
          {
            id: "demo-bn-01",
            name: PROFILE.name,
            subtitle: PROFILE.school,
            allergies: PROFILE.allergies,
          },
        ]
      : [];

  const filteredPatients = demoPatients.filter((p) => {
    const q = patientSearch.trim().toLowerCase();
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
  });

  const activePatient =
    demoPatients.find((p) => p.id === selectedPatientId) ?? null;

  const reports = all.filter((r) => sharedReports || r.patient !== PROFILE.name);
  const newCount = reports.filter((r) => r.status === "new").length;

  const reportList = reports
    .filter((r) => (tab === "all" ? true : r.status === tab))
    .filter((r) => (severity === "all" ? true : r.level === severity))
    .sort((a, b) => RANK[a.level] - RANK[b.level]);

  const curReport = reports.find((r) => r.id === selectedReportId) ?? reportList[0] ?? null;
  const curReportId = curReport?.id ?? null;
  const curMed = curReport ? getMedicine(curReport.slug) : undefined;
  const matchingRx = curReport
    ? prescriptions.find(
        (p) => p.patient === curReport.patient && p.lines.some((l) => l.slug === curReport.slug),
      )
    : undefined;
  const matchingLine = matchingRx?.lines.find((l) => l.slug === curReport?.slug);
  const isSevereOpen = !!curReport && curReport.level === "severe" && curReport.status === "new";

  const qLower = quickQuery.trim().toLowerCase();
  const quickPatients = qLower
    ? demoPatients.filter(
        (p) => p.name.toLowerCase().includes(qLower) || p.id.toLowerCase().includes(qLower),
      )
    : [];
  const quickReports = qLower
    ? reports.filter(
        (r) =>
          r.patient.toLowerCase().includes(qLower) ||
          r.id.toLowerCase().includes(qLower) ||
          r.symptom.toLowerCase().includes(qLower) ||
          (getMedicine(r.slug)?.name ?? "").toLowerCase().includes(qLower),
      )
    : [];

  // Ctrl+K focuses top bar quick search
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

  // Ctrl+Enter submits reply when a report is open and reply is non-empty
  useEffect(() => {
    if (!curReportId || curReport?.status !== "new" || !replyText.trim() || railTab !== "reports") {
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        patch((s) => ({
          reports: s.reports.map((x) =>
            x.id === curReportId ? { ...x, status: "replied", reply: replyText.trim() } : x,
          ),
        }));
        setReplyText("");
        notify("Đã gửi trả lời");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [curReport?.status, curReportId, notify, patch, railTab, replyText]);

  function openPatientReport(id: string) {
    setSelectedPatientId(id);
    setRailTab("patients");
  }

  function backToPatientList() {
    setSelectedPatientId(null);
    setPanelOpen(true);
    setRailTab("patients");
  }

  function selectReport(id: string) {
    setSelectedReportId(id);
    setReplyText("");
    setRailTab("reports");
  }

  function submitReply() {
    if (!curReportId || !replyText.trim()) return;
    patch((s) => ({
      reports: s.reports.map((x) =>
        x.id === curReportId ? { ...x, status: "replied", reply: replyText.trim() } : x,
      ),
    }));
    setReplyText("");
    notify("Đã gửi trả lời");
  }

  function handleDemoInviteSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteId.trim()) return;
    setInviteError(
      "Chế độ minh họa không kết nối backend. Đăng nhập bằng tài khoản API để chấp nhận lời mời thật qua POST /doctor/shares/{patientId}/accept.",
    );
  }

  // Adherence metrics computed from demo reminders
  const takenCount = reminders.filter((r) => r.today === "taken").length;
  const skippedCount = reminders.filter((r) => r.today === "skipped").length;
  const pendingCount = reminders.filter((r) => r.today === "pending").length;
  const totalRem = reminders.length;
  const takenPct = totalRem > 0 ? Math.round((takenCount / totalRem) * 100) : 0;
  const skippedPct = totalRem > 0 ? Math.round((skippedCount / totalRem) * 100) : 0;
  const pendingPct = totalRem > 0 ? Math.max(0, 100 - takenPct - skippedPct) : 0;
  const patientRx = prescriptions.filter((p) => p.mine);

  const navItems: {
    id: DoctorTab;
    short: string;
    label: string;
    count: number;
    Icon: typeof Users;
  }[] = [
    { id: "queue", short: "Tổng quan", label: "Tổng quan Ca khám", count: 5, Icon: LayoutDashboard },
    { id: "consult", short: "Khám bệnh", label: "Khám bệnh & Kê đơn", count: 0, Icon: ClipboardCheck },
    { id: "telehealth", short: "Video call", label: "Tư vấn Khám từ xa", count: 3, Icon: Camera },
    { id: "records", short: "EMR", label: "Hồ sơ Bệnh án (EMR)", count: 0, Icon: FileText },
    { id: "followups", short: "Lịch hẹn", label: "Lịch hẹn & Ca trực", count: appointments.length, Icon: CalendarClock },
    { id: "templates", short: "Đơn mẫu", label: "Phác đồ & Đơn mẫu", count: templates.length, Icon: Pill },
    { id: "reports", short: "Thống kê", label: "Thống kê & Phản ánh", count: newCount, Icon: Stethoscope },
    { id: "patients", short: "Chia sẻ", label: "Bệnh nhân & Báo cáo", count: demoPatients.length, Icon: Users },
    { id: "invitations", short: "Lời mời", label: "Lời mời chia sẻ", count: 0, Icon: UserPlus },
  ];

  return (
    <div className="pharmacist-shell">
      {/* Top Bar (64px desktop grid row) */}
      <header className="pharmacist-topbar">
        <div className="flex min-w-0 items-center gap-2.5">
          <h1 className="truncate text-base font-bold text-pe-ink lg:sr-only 2xl:not-sr-only">
            Bàn làm việc bác sĩ
          </h1>
          <span className="hidden items-center gap-1 rounded-full bg-pe-success-soft px-2.5 py-0.5 text-xs font-semibold text-pe-success sm:inline-flex">
            <ShieldCheck aria-hidden className="size-3.5" /> Chia sẻ có đồng ý
          </span>
        </div>

        {/* Ctrl+K quick patient & report lookup */}
        <div className="relative min-w-[200px] max-w-sm flex-1">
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
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setQuickOpen(false);
                quickSearchRef.current?.blur();
              }
            }}
            placeholder="Tìm bệnh nhân hoặc phản ánh (Ctrl+K)"
            aria-label="Tìm nhanh bệnh nhân đang chia sẻ hoặc phản ánh"
            aria-keyshortcuts="Control+K Meta+K"
            className="field min-h-9 rounded-lg border-staff-border py-1 pr-3 pl-8 text-xs"
          />
          {quickOpen && quickQuery.trim() && (
            <div className="absolute right-0 left-0 z-30 mt-1 max-h-64 overflow-y-auto rounded-field border border-staff-border bg-white shadow-elevated">
              {!quickPatients.length && !quickReports.length ? (
                <p className="px-3 py-2 text-xs text-pe-muted">Không tìm thấy kết quả khớp từ khóa.</p>
              ) : (
                <ul className="divide-y divide-staff-border text-xs">
                  {quickPatients.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setQuickQuery("");
                          setQuickOpen(false);
                          openPatientReport(p.id);
                        }}
                        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-pe-teal-soft"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-pe-ink">{p.name}</p>
                          <p className="text-pe-muted tabular-nums">Bệnh nhân · {p.id}</p>
                        </div>
                        <span className="shrink-0 font-semibold text-pe-teal">Xem báo cáo</span>
                      </button>
                    </li>
                  ))}
                  {quickReports.map((r) => (
                    <li key={r.id}>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setQuickQuery("");
                          setQuickOpen(false);
                          selectReport(r.id);
                        }}
                        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-pe-teal-soft"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-pe-ink">{r.patient}</p>
                          <p className="truncate text-pe-muted">
                            Phản ánh · {getMedicine(r.slug)?.name ?? "Thuốc ngoài danh mục"} · {r.id}
                          </p>
                        </div>
                        <Badge tone={LEVEL[r.level][1]}>{LEVEL[r.level][0]}</Badge>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Badge tone="amber">Chờ trả lời: {newCount}</Badge>
          <Badge tone="amber">Dữ liệu minh họa</Badge>
          <div className="hidden items-center gap-2 border-l border-staff-border pl-2 sm:flex">
            <SafeImage src={images.doctor_avatar} alt="" round className="size-8 shrink-0" sizes="32px" />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-xs font-bold text-pe-ink">
                {account?.name ?? "Bác sĩ phụ trách"}
              </p>
              <p className="truncate text-xs text-pe-muted tabular-nums">
                {account?.license ?? "Chưa cập nhật CCHN"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => notify("Đã làm mới dữ liệu minh họa.")}
            aria-label="Tải lại danh sách"
            title="Tải lại"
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

      {/* Mobile horizontal nav */}
      <div
        role="group"
        aria-label="Điều hướng bàn làm việc bác sĩ"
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

      {/* Staff Portal Layout: Full-height Dark Navy Sidebar (240px / 64px) + Scrolling Content */}
      <div className="pharmacist-shell-body">
        <aside
          aria-label="Điều hướng nghiệp vụ bác sĩ"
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

        <div className="pharmacist-content space-y-3">
          {/* TAB 1: Bệnh nhân & Báo cáo — Split-View 38% / 62% */}
          {railTab === "patients" && (
            <div
              className={cx(
                panelOpen ? "pharmacist-split" : "flex flex-col items-stretch gap-3 lg:flex-row",
              )}
            >
              {panelOpen ? (
                <aside
                  aria-label="Danh sách bệnh nhân chia sẻ"
                  className={cx(
                    "space-y-2.5 rounded-card border border-staff-border bg-staff-surface p-3",
                    activePatient && "hidden lg:block",
                  )}
                >
                  <div className="flex items-center justify-between gap-2 border-b border-staff-border pb-2">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-pe-ink">Bệnh nhân đã chia sẻ</h2>
                      <span className="rounded-full bg-pe-teal-soft px-2 py-0.5 text-xs font-bold text-pe-teal tabular-nums">
                        {demoPatients.length}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPanelOpen(false)}
                      aria-label="Thu gọn danh sách bệnh nhân"
                      title="Thu gọn danh sách"
                      className="hidden size-8 place-items-center rounded-lg text-pe-muted hover:bg-staff-canvas hover:text-pe-ink lg:grid"
                    >
                      <ChevronLeft aria-hidden className="size-4" />
                    </button>
                  </div>

                  <div className="relative">
                    <Search
                      aria-hidden
                      className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-pe-muted"
                    />
                    <input
                      className="field min-h-9 rounded-lg border-staff-border py-1.5 pr-2.5 pl-8 text-xs"
                      placeholder="Tìm theo tên hoặc mã..."
                      value={patientSearch}
                      onChange={(e) => setPatientSearch(e.target.value)}
                    />
                  </div>

                  {!filteredPatients.length ? (
                    <p className="py-6 text-center text-xs text-pe-muted">
                      {demoPatients.length === 0
                        ? "Chưa có bệnh nhân nào bật chia sẻ hồ sơ."
                        : "Không tìm thấy người bệnh phù hợp."}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {filteredPatients.map((p) => {
                        const active = selectedPatientId === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => openPatientReport(p.id)}
                            aria-pressed={active}
                            className={cx(
                              "flex w-full items-center justify-between gap-2 rounded-field border px-3 py-2.5 text-left transition-colors",
                              active
                                ? "border-2! border-pe-teal! bg-pe-teal-soft/35"
                                : "border-staff-border bg-staff-surface hover:border-pe-teal/55",
                            )}
                          >
                            <span className="min-w-0">
                              <strong className="block truncate text-[13px] font-bold text-pe-ink">
                                {p.name}
                              </strong>
                              <span className="block text-xs text-pe-muted tabular-nums">
                                Mã {p.id}
                              </span>
                            </span>
                            <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-pe-teal">
                              Xem báo cáo <ChevronRight aria-hidden className="size-3.5" />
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
                  onClick={() => setPanelOpen(true)}
                  className="btn btn-outline min-h-10 shrink-0 self-start rounded-field px-3 py-2 text-xs"
                >
                  <ChevronRight aria-hidden className="size-4" /> Mở danh sách ({demoPatients.length})
                </button>
              )}

              <div className="min-w-0 flex-1 space-y-3">
                {activePatient && (
                  <button
                    type="button"
                    onClick={backToPatientList}
                    className="btn btn-outline min-h-9 px-3 py-1 text-xs lg:hidden"
                  >
                    <ChevronLeft aria-hidden className="size-4" /> Quay lại danh sách bệnh nhân
                  </button>
                )}

                {!activePatient ? (
                  <Empty title="Chọn bệnh nhân để xem báo cáo theo dõi">
                    <p>Người bệnh có thể cấp quyền tại mục Người thân và bác sĩ.</p>
                  </Empty>
                ) : (
                  <>
                    <div className="rounded-card border border-staff-border bg-staff-surface p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold tracking-wide text-pe-muted uppercase">
                            Báo cáo theo dõi · Dữ liệu minh họa
                          </p>
                          <h2 className="mt-0.5 text-xl font-bold text-pe-ink">{activePatient.name}</h2>
                          <p className="mt-0.5 text-xs text-pe-muted">{activePatient.subtitle}</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Badge tone={activePatient.allergies.length ? "danger" : "gray"}>
                            {activePatient.allergies.length
                              ? `Dị ứng: ${activePatient.allergies.join(", ")}`
                              : "Không ghi dị ứng"}
                          </Badge>
                          <Badge tone="amber">Dữ liệu minh họa</Badge>
                        </div>
                      </div>
                    </div>

                    {sharedSchedule ? (
                      <>
                        <div className="grid gap-3 sm:grid-cols-3">
                          <div className="flex items-center gap-3 rounded-card border border-staff-border bg-staff-surface p-4">
                            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-pe-success-soft text-pe-success">
                              <CheckCircle2 aria-hidden className="size-5" />
                            </span>
                            <div>
                              <p className="text-xs font-medium text-pe-muted">Đã uống</p>
                              <p className="text-2xl font-bold text-pe-success tabular-nums">
                                {takenCount}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 rounded-card border border-staff-border bg-staff-surface p-4">
                            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-pe-danger-soft text-pe-danger">
                              <AlertTriangle aria-hidden className="size-5" />
                            </span>
                            <div>
                              <p className="text-xs font-medium text-pe-muted">Bỏ lỡ</p>
                              <p className="text-2xl font-bold text-pe-danger tabular-nums">
                                {skippedCount}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 rounded-card border border-staff-border bg-staff-surface p-4">
                            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-pe-amber-soft text-pe-amber">
                              <Clock aria-hidden className="size-5" />
                            </span>
                            <div>
                              <p className="text-xs font-medium text-pe-muted">Đang chờ</p>
                              <p className="text-2xl font-bold text-pe-ink tabular-nums">
                                {pendingCount}
                              </p>
                            </div>
                          </div>
                        </div>

                        <Card className="border-staff-border p-4 shadow-none">
                          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-pe-ink">
                              Phân bố liều minh họa (hôm nay)
                            </h3>
                            <span className="text-xs text-pe-muted tabular-nums">
                              Tổng: {totalRem} liều
                            </span>
                          </div>
                          {totalRem > 0 ? (
                            <div className="space-y-2.5">
                              <div
                                className="flex h-4 w-full overflow-hidden rounded-full bg-staff-canvas"
                                role="img"
                                aria-label={`Đã uống ${takenPct}%, bỏ lỡ ${skippedPct}%, đang chờ ${pendingPct}%`}
                              >
                                {takenPct > 0 && (
                                  <div
                                    className="h-full bg-staff-approve"
                                    style={{ width: `${takenPct}%` }}
                                  />
                                )}
                                {skippedPct > 0 && (
                                  <div
                                    className="h-full bg-pe-danger"
                                    style={{ width: `${skippedPct}%` }}
                                  />
                                )}
                                {pendingPct > 0 && (
                                  <div
                                    className="h-full bg-pe-amber-accent"
                                    style={{ width: `${pendingPct}%` }}
                                  />
                                )}
                              </div>
                              <div className="flex flex-wrap gap-4 text-xs text-pe-body tabular-nums">
                                <span>Đã uống: {takenCount} ({takenPct}%)</span>
                                <span>Bỏ lỡ: {skippedCount} ({skippedPct}%)</span>
                                <span>Đang chờ: {pendingCount} ({pendingPct}%)</span>
                              </div>
                            </div>
                          ) : (
                            <p className="text-xs text-pe-muted">Chưa có liều nhắc nào.</p>
                          )}
                        </Card>
                      </>
                    ) : (
                      <Notice tone="tint" title="Chưa bật chia sẻ lịch uống">
                        Người bệnh chưa chia sẻ lịch uống thuốc với bác sĩ.
                      </Notice>
                    )}

                    {sharedRx && (
                      <Card className="border-staff-border p-4 shadow-none">
                        <h3 className="mb-3 text-sm font-bold text-pe-ink">
                          Đơn thuốc đang chia sẻ
                        </h3>
                        {!patientRx.length ? (
                          <p className="text-xs text-pe-muted">Chưa có đơn thuốc nào.</p>
                        ) : (
                          <div className="overflow-x-auto rounded-field border border-staff-border">
                            <table className="w-full min-w-[480px] border-collapse text-left text-[13px]">
                              <thead className="bg-staff-canvas">
                                <tr className="border-b border-staff-border text-xs font-semibold tracking-wide text-pe-muted uppercase">
                                  <th scope="col" className="px-2.5 py-2">Mã đơn</th>
                                  <th scope="col" className="px-2.5 py-2">Bác sĩ / Cơ sở</th>
                                  <th scope="col" className="px-2.5 py-2">Ngày kê</th>
                                  <th scope="col" className="px-2.5 py-2">Trạng thái</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-staff-border">
                                {patientRx.map((p) => (
                                  <tr key={p.id} className="h-10">
                                    <td className="px-2.5 py-1.5 font-semibold text-pe-ink tabular-nums">
                                      {p.id}
                                    </td>
                                    <td className="px-2.5 py-1.5 text-pe-body">
                                      {p.doctor} · {p.clinic}
                                    </td>
                                    <td className="px-2.5 py-1.5 text-pe-muted tabular-nums">
                                      {dmy(p.date)}
                                    </td>
                                    <td className="px-2.5 py-1.5">
                                      <RxStatusBadge status={p.status} />
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </Card>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* 7 Main Doctor Portal Modules (Dữ liệu minh họa) */}
          {railTab === "queue" && (
            <DemoDoctorDashboardQueue
              onStartExam={(p) => {
                setConsultPatient(p);
                setActiveTemplate(null);
                setConsultKey((k) => k + 1);
                setRailTab("consult");
              }}
              onOpenTelehealth={(p) => {
                setTelePatient(p);
                setRailTab("telehealth");
              }}
              onOpenRecords={() => setRailTab("records")}
              onOpenPrescribe={() => {
                setActiveTemplate(null);
                setConsultKey((k) => k + 1);
                setRailTab("consult");
              }}
              onOpenFollowUps={() => setRailTab("followups")}
            />
          )}

          {railTab === "consult" && (
            <DemoConsultationWorkspace
              key={consultKey}
              patient={consultPatient}
              templates={templates}
              initialTemplate={activeTemplate}
            />
          )}

          {railTab === "telehealth" && (
            <DemoTelehealthRoom
              patient={telePatient}
              onOpenConsultation={() => {
                setConsultPatient(telePatient);
                setActiveTemplate(null);
                setConsultKey((k) => k + 1);
                setRailTab("consult");
              }}
            />
          )}

          {railTab === "records" && (
            <DemoHealthRecordTab
              onOpenPrescribe={() => {
                setActiveTemplate(null);
                setConsultKey((k) => k + 1);
                setRailTab("consult");
              }}
            />
          )}

          {railTab === "templates" && (
            <DemoTemplatesTab
              templates={templates}
              onAddTemplate={(tpl) => setTemplates((prev) => [tpl, ...prev])}
              onApplyTemplate={(tpl) => {
                setActiveTemplate(tpl);
                setConsultKey((k) => k + 1);
                setRailTab("consult");
              }}
            />
          )}

          {railTab === "followups" && <DemoFollowUpTab sharedSchedule={sharedSchedule} />}

          {/* TAB 2: Lời mời chia sẻ */}
          {railTab === "invitations" && (
            <div className="space-y-3">
              {inviteError && (
                <Notice tone="amber" title="Chưa thể chấp nhận trong chế độ minh họa">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>{inviteError}</span>
                    <button
                      type="button"
                      onClick={backToPatientList}
                      className="btn btn-outline min-h-8 px-2.5 py-1 text-xs"
                    >
                      Quay lại danh sách bệnh nhân
                    </button>
                  </div>
                </Notice>
              )}

              <Card className="border-staff-border p-4 shadow-none">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-pe-ink">Chấp nhận lời mời chia sẻ</h2>
                  <Badge tone="amber">Dữ liệu minh họa</Badge>
                </div>
                <p className="mt-1 text-xs text-pe-muted">
                  Bác sĩ nhập mã người gửi để chấp nhận lời mời khi kết nối API thật (
                  <code>POST /doctor/shares/&#123;patientId&#125;/accept</code>). Danh sách lời mời
                  đang chờ chỉ hiển thị khi có API tương ứng.
                </p>

                <form onSubmit={handleDemoInviteSubmit} className="mt-3 flex flex-wrap items-end gap-2">
                  <label className="min-w-[240px] flex-1">
                    <span className="mb-1 block text-xs font-semibold text-pe-ink">
                      Mã bệnh nhân gửi lời mời (UUID)
                    </span>
                    <input
                      className="field min-h-10 rounded-lg border-staff-border py-2 text-sm tabular-nums"
                      placeholder="Nhập UUID bệnh nhân..."
                      value={inviteId}
                      onChange={(e) => setInviteId(e.target.value)}
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={!inviteId.trim()}
                    className="btn btn-primary min-h-10 px-4 py-2 text-sm"
                  >
                    <UserPlus aria-hidden className="size-4" /> Chấp nhận lời mời
                  </button>
                </form>
              </Card>

              <Card className="border-staff-border p-4 shadow-none">
                <h3 className="mb-3 text-sm font-bold text-pe-ink">
                  Bệnh nhân đang cấp quyền ({demoPatients.length})
                </h3>
                {!demoPatients.length ? (
                  <Empty title="Chưa có bệnh nhân nào đang chia sẻ hồ sơ" />
                ) : (
                  <div className="overflow-x-auto rounded-field border border-staff-border">
                    <table className="w-full min-w-[460px] border-collapse text-left text-[13px]">
                      <thead className="bg-staff-canvas">
                        <tr className="border-b border-staff-border text-xs font-semibold tracking-wide text-pe-muted uppercase">
                          <th scope="col" className="px-2.5 py-2">Bệnh nhân</th>
                          <th scope="col" className="px-2.5 py-2">Mã hồ sơ</th>
                          <th scope="col" className="px-2.5 py-2 text-right">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-staff-border">
                        {demoPatients.map((p) => (
                          <tr key={p.id} className="h-10 hover:bg-staff-canvas/45">
                            <td className="px-2.5 py-1.5 font-semibold text-pe-ink">{p.name}</td>
                            <td className="px-2.5 py-1.5 text-pe-muted tabular-nums">{p.id}</td>
                            <td className="px-2.5 py-1.5 text-right">
                              <button
                                type="button"
                                onClick={() => openPatientReport(p.id)}
                                className="text-xs font-semibold text-pe-teal hover:underline"
                              >
                                Xem báo cáo
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* TAB: Thống kê Chuyên môn & Phản ánh dùng thuốc (Dữ liệu minh họa) — Split-View 38% / 62% */}
          {railTab === "reports" && (
            <div className="space-y-3">
              <DemoAnalyticsOverview pendingFeedback={newCount} />
              <div className="pharmacist-split">
              {/* Left 38%: Queue + Patient Context & Warnings */}
              <div className="space-y-3">
                <div className="rounded-card border border-staff-border bg-staff-surface p-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-pe-ink">Phản ánh dùng thuốc</h2>
                    <Badge tone="amber">Dữ liệu minh họa</Badge>
                  </div>

                  <div className="mb-2 flex flex-wrap gap-1.5" role="group" aria-label="Lọc trạng thái">
                    {(
                      [
                        ["new", "Chờ trả lời"],
                        ["replied", "Đã trả lời"],
                        ["all", "Tất cả"],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setTab(id)}
                        className={cx(
                          "inline-flex min-h-8 items-center rounded-full px-2.5 text-xs font-semibold transition-colors",
                          tab === id
                            ? "bg-pe-teal text-white"
                            : "bg-staff-canvas text-pe-body hover:bg-pe-teal-soft hover:text-pe-teal",
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="mb-2.5 flex flex-wrap gap-1" role="group" aria-label="Lọc mức độ">
                    {(
                      [
                        ["all", "Tất cả"],
                        ["severe", "Nặng"],
                        ["moderate", "Vừa"],
                        ["mild", "Nhẹ"],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSeverity(id)}
                        className={cx(
                          "inline-flex min-h-7 items-center rounded-full px-2 text-xs font-semibold transition-colors",
                          severity === id
                            ? id === "severe"
                              ? "bg-pe-danger text-white"
                              : id === "moderate"
                                ? "bg-pe-amber text-white"
                                : "bg-pe-teal-dark text-white"
                            : "border border-staff-border bg-white text-pe-muted hover:text-pe-ink",
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {!reportList.length ? (
                    <p className="py-5 text-center text-xs text-pe-muted">
                      Không có phản ánh ở bộ lọc này.
                    </p>
                  ) : (
                    <div className="max-h-72 space-y-2 overflow-y-auto pr-0.5">
                      {reportList.map((r) => {
                        const isCur = r.id === curReport?.id;
                        const severeDot = r.level === "severe" && r.status === "new";
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => selectReport(r.id)}
                            aria-pressed={isCur}
                            className={cx(
                              "w-full rounded-field border px-3 py-2 text-left transition-colors",
                              isCur
                                ? "border-2! border-pe-teal! bg-pe-teal-soft/35"
                                : "border-staff-border bg-staff-surface hover:border-pe-teal/55",
                            )}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="flex min-w-0 items-center gap-1.5">
                                {severeDot && (
                                  <span
                                    aria-label="Mức nặng"
                                    className="size-2 shrink-0 rounded-full bg-pe-danger"
                                  />
                                )}
                                <strong className="truncate text-[13px] font-bold text-pe-ink">
                                  {r.patient}
                                </strong>
                              </span>
                              <Badge tone={LEVEL[r.level][1]}>{LEVEL[r.level][0]}</Badge>
                            </div>
                            <p className="mt-0.5 truncate text-xs text-pe-body">
                              {getMedicine(r.slug)?.name ?? "Thuốc ngoài danh mục"}
                            </p>
                            <p className="mt-0.5 text-xs text-pe-muted tabular-nums">
                              {r.id} · Từ {dmy(r.since)}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {curReport && (
                  <>
                    <div
                      className={cx(
                        "rounded-card border bg-staff-surface p-4",
                        isSevereOpen ? "border-2! border-pe-danger!" : "border-staff-border",
                      )}
                    >
                      {isSevereOpen && (
                        <div className="mb-3 flex items-center gap-2 rounded-field border border-pe-danger/20 bg-pe-danger-soft px-3 py-2 text-xs font-bold text-pe-danger">
                          <AlertTriangle aria-hidden className="size-4 shrink-0" />
                          <span>Cảnh báo mức nặng — ưu tiên đánh giá sớm</span>
                        </div>
                      )}
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold tracking-wide text-pe-muted uppercase">
                            Ngữ cảnh bệnh nhân · <span className="tabular-nums">{curReport.id}</span>
                          </p>
                          <h3 className="mt-0.5 text-lg font-bold text-pe-ink">{curReport.patient}</h3>
                          <p className="mt-0.5 text-xs text-pe-muted tabular-nums">
                            Thuốc: {curMed?.name ?? "Ngoài danh mục"} · Từ {dmy(curReport.since)}
                          </p>
                        </div>
                        <Badge tone={LEVEL[curReport.level][1]}>
                          Mức độ: {LEVEL[curReport.level][0]}
                        </Badge>
                      </div>
                    </div>

                    {(matchingLine || (matchingRx?.allergies.length ?? 0) > 0) && (
                      <div className="safety-callout my-0!">
                        <p className="text-sm font-bold text-pe-callout-ink">
                          Cảnh báo đã ghi nhận
                        </p>
                        <div className="mt-1.5 space-y-1 text-sm leading-6 text-pe-callout-ink">
                          {matchingLine && <p>Đơn đang ghi: {matchingLine.usage}.</p>}
                          {matchingRx && matchingRx.allergies.length > 0 && (
                            <p>Dị ứng ghi nhận: {matchingRx.allergies.join(", ")}.</p>
                          )}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Right 62%: Report content & reply */}
              <div className="min-w-0">
                {!curReport ? (
                  <Empty title="Không có phản ánh nào ở bộ lọc này">
                    <p>Hãy chuyển trạng thái hoặc mức độ để xem thêm phản ánh.</p>
                  </Empty>
                ) : (
                  <div className="flex flex-col overflow-hidden rounded-card border border-staff-border bg-staff-surface">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-staff-border bg-staff-canvas/60 px-3.5 py-2.5">
                      <strong className="text-sm font-bold text-pe-ink">
                        Nội dung phản ánh &amp; Phản hồi
                      </strong>
                      <Badge tone={curReport.status === "new" ? "amber" : "teal"}>
                        {curReport.status === "new" ? "Chờ trả lời" : "Đã trả lời"}
                      </Badge>
                    </div>

                    <div className="space-y-4 p-4">
                      <div>
                        <p className="mb-1 text-xs font-semibold tracking-wide text-pe-muted uppercase">
                          Triệu chứng ghi nhận
                        </p>
                        <p className="max-w-[70ch] text-base leading-[1.6] font-normal text-pe-ink">
                          {curReport.symptom}
                        </p>
                      </div>

                      {curReport.reply ? (
                        <Notice title="Bạn đã trả lời (Dữ liệu minh họa)">
                          <span className="max-w-[70ch] text-base leading-[1.6]">
                            {curReport.reply}
                          </span>
                        </Notice>
                      ) : (
                        <label className="block border-t border-staff-border pt-4">
                          <span className="mb-1.5 block text-xs font-semibold text-pe-ink">
                            Phản hồi người bệnh (chế độ minh họa)
                          </span>
                          <textarea
                            rows={5}
                            className="field min-h-12 text-sm"
                            placeholder="Ghi hướng dẫn theo dõi hoặc hẹn tái khám..."
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                          />
                        </label>
                      )}
                    </div>

                    {curReport.status === "new" && (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-staff-border bg-staff-canvas/85 px-3.5 py-2.5">
                        <span className="hidden text-xs text-pe-muted sm:inline">
                          Phím tắt:{" "}
                          <kbd className="rounded border border-staff-border bg-white px-1.5 py-0.5 font-semibold text-pe-ink">
                            Ctrl+Enter
                          </kbd>{" "}
                          gửi
                        </span>
                        <button
                          type="button"
                          className="btn btn-primary min-h-9 px-4 py-1.5 text-sm"
                          disabled={!replyText.trim()}
                          onClick={submitReply}
                        >
                          <Send aria-hidden className="size-4" /> Gửi phản hồi
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
