"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { images } from "@/assets/images";
import { SafeImage } from "@/components/media/safe-image";
import { Badge, Card, Empty, Notice } from "@/components/ui";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  HeartPulse,
  LogOut,
  RotateCcw,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
} from "@/components/ui/icons";
import {
  ApiError,
  apiAcceptDoctorShare,
  apiGetDoctorPatientReport,
  apiListDoctorPatients,
  type ApiDoctorPatient,
  type ApiDoctorPatientReport,
} from "@/lib/api-client";
import { cx } from "@/lib/utils";
import { useStore } from "@/store";

type DoctorTab = "patients" | "invitations";

export function ApiDoctorWorkspace({ token }: { token: string }) {
  const { account, signOut } = useStore();
  const [tab, setTab] = useState<DoctorTab>("patients");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [panelOpen, setPanelOpen] = useState(true);

  const quickSearchRef = useRef<HTMLInputElement>(null);
  const reportReqRef = useRef(0);
  const [quickQuery, setQuickQuery] = useState("");
  const [quickOpen, setQuickOpen] = useState(false);

  const [patients, setPatients] = useState<ApiDoctorPatient[]>([]);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [report, setReport] = useState<ApiDoctorPatientReport | null>(null);
  const [reportLoadedAt, setReportLoadedAt] = useState<string | null>(null);
  const [reportBusy, setReportBusy] = useState(false);
  const [reportError, setReportError] = useState("");

  const [invitePatientId, setInvitePatientId] = useState("");
  const [acceptBusy, setAcceptBusy] = useState(false);
  const [listBusy, setListBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refreshPatients = useCallback(async () => {
    setListBusy(true);
    setError("");
    try {
      const items = await apiListDoctorPatients(token);
      setPatients(items);
      return items;
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không tải được danh sách bệnh nhân.");
      return [] as ApiDoctorPatient[];
    } finally {
      setListBusy(false);
    }
  }, [token]);

  const loadReport = useCallback(
    async (patientId: string) => {
      const reqId = ++reportReqRef.current;
      setTab("patients");
      setSelectedId(patientId);
      setReport(null);
      setReportLoadedAt(null);
      setReportBusy(true);
      setReportError("");
      setError("");
      try {
        const data = await apiGetDoctorPatientReport(token, patientId);
        if (reqId !== reportReqRef.current) return;
        setReport(data);
        setReportLoadedAt(
          new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
        );
      } catch (err) {
        if (reqId !== reportReqRef.current) return;
        setReport(null);
        setReportLoadedAt(null);
        if (err instanceof ApiError && (err.status === 403 || err.status === 404)) {
          setSelectedId(null);
          setPanelOpen(true);
          setError(
            "Quyền chia sẻ hồ sơ đã bị thu hồi hoặc không còn hiệu lực. Đã quay về danh sách bệnh nhân.",
          );
          void refreshPatients();
        } else {
          setReportError(err instanceof ApiError ? err.message : "Không tải được báo cáo tuân thủ.");
        }
      } finally {
        if (reqId === reportReqRef.current) {
          setReportBusy(false);
        }
      }
    },
    [refreshPatients, token],
  );

  useEffect(() => {
    let active = true;
    apiListDoctorPatients(token)
      .then((items) => {
        if (!active) return;
        setPatients(items);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : "Không tải được danh sách bệnh nhân.");
      });
    return () => {
      active = false;
    };
  }, [token]);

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

  async function handleAcceptShare(e: React.FormEvent) {
    e.preventDefault();
    const id = invitePatientId.trim();
    if (!id) return;
    setAcceptBusy(true);
    setError("");
    setNotice("");
    try {
      await apiAcceptDoctorShare(token, id);
      setInvitePatientId("");
      setNotice("Đã chấp nhận lời mời chia sẻ hồ sơ.");
      const updated = await refreshPatients();
      if (updated.some((p) => p.id === id)) {
        await loadReport(id);
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Không chấp nhận được lời mời. Kiểm tra lại mã người gửi lời mời.",
      );
    } finally {
      setAcceptBusy(false);
    }
  }

  function backToPatientList() {
    reportReqRef.current += 1;
    setTab("patients");
    setSelectedId(null);
    setReport(null);
    setReportLoadedAt(null);
    setReportBusy(false);
    setReportError("");
    setPanelOpen(true);
  }

  const filtered = patients.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
  });

  const quickResults = patients.filter((p) => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return false;
    return p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
  });

  const stats = report?.past30Days ?? { taken: 0, missed: 0, pending: 0 };
  const totalDoses = stats.taken + stats.missed + stats.pending;
  const takenPct = totalDoses > 0 ? Math.round((stats.taken / totalDoses) * 100) : 0;
  const missedPct = totalDoses > 0 ? Math.round((stats.missed / totalDoses) * 100) : 0;
  const pendingPct = totalDoses > 0 ? Math.max(0, 100 - takenPct - missedPct) : 0;

  const navItems: {
    id: DoctorTab;
    label: string;
    short: string;
    count: number;
    Icon: typeof Users;
  }[] = [
    { id: "patients", label: "Bệnh nhân & Báo cáo", short: "Bệnh nhân", count: patients.length, Icon: Users },
    { id: "invitations", label: "Lời mời chia sẻ", short: "Lời mời", count: 0, Icon: UserPlus },
  ];

  const isSplitReport = !panelOpen;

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

        {/* Ctrl+K quick patient lookup */}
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
            placeholder="Tìm nhanh bệnh nhân đang chia sẻ (Ctrl+K)"
            aria-label="Tìm nhanh bệnh nhân đang chia sẻ"
            aria-keyshortcuts="Control+K Meta+K"
            className="field min-h-9 rounded-lg border-staff-border py-1 pr-3 pl-8 text-xs"
          />
          {quickOpen && quickQuery.trim() && (
            <div className="absolute right-0 left-0 z-30 mt-1 max-h-60 overflow-y-auto rounded-field border border-staff-border bg-white shadow-elevated">
              {!quickResults.length ? (
                <p className="px-3 py-2 text-xs text-pe-muted">Không có bệnh nhân khớp từ khóa.</p>
              ) : (
                <ul className="divide-y divide-staff-border text-xs">
                  {quickResults.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setQuickQuery("");
                          setQuickOpen(false);
                          void loadReport(p.id);
                        }}
                        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-pe-teal-soft"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-pe-ink">{p.name}</p>
                          <p className="text-pe-muted tabular-nums">Mã {p.id.slice(0, 8)}</p>
                        </div>
                        <span className="shrink-0 font-semibold text-pe-teal">Xem báo cáo</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Badge tone="teal">Bệnh nhân: {patients.length}</Badge>
          <div className="hidden items-center gap-2 border-l border-staff-border pl-2 xl:flex">
            <SafeImage src={images.doctor_avatar} alt="" round className="size-8 shrink-0" sizes="32px" />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-xs font-bold text-pe-ink">
                {account?.name ?? "Bác sĩ phụ trách"}
              </p>
              <p className="truncate text-xs text-pe-muted">Chia sẻ có đồng ý</p>
            </div>
          </div>
          <button
            type="button"
            disabled={listBusy}
            onClick={() => void refreshPatients()}
            aria-label="Làm mới danh sách bệnh nhân"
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
        aria-label="Điều hướng bàn làm việc bác sĩ"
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
            <div className="shrink-0">
              <Notice tone="danger" title="Không thể thực hiện">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>{error}</span>
                  <div className="flex flex-wrap gap-2">
                    {tab === "invitations" && (
                      <button
                        type="button"
                        onClick={backToPatientList}
                        className="btn btn-outline min-h-8 px-2.5 py-1 text-xs"
                      >
                        Quay lại danh sách bệnh nhân
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={listBusy}
                      onClick={() => void refreshPatients()}
                      className="btn btn-outline min-h-8 px-2.5 py-1 text-xs"
                    >
                      Thử lại
                    </button>
                  </div>
                </div>
              </Notice>
            </div>
          )}
          {notice && (
            <div className="shrink-0">
              <Notice tone="teal">{notice}</Notice>
            </div>
          )}

          {/* TAB 1: Patients & 30-day Adherence Reports — Split-View 38% / 62% */}
          {tab === "patients" && (
            <div
              className={cx(
                panelOpen
                  ? "pharmacist-split"
                  : "flex flex-col items-stretch gap-3 lg:flex-row",
              )}
            >
              {panelOpen ? (
                <aside
                  aria-label="Danh sách bệnh nhân chia sẻ"
                  className={cx(
                    "flex min-h-0 w-full flex-col gap-2.5 rounded-card border border-staff-border bg-staff-surface p-3",
                    selectedId && "hidden lg:flex",
                  )}
                >
                  <div className="flex shrink-0 items-center justify-between gap-2 border-b border-staff-border pb-2">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-pe-ink">Bệnh nhân đã chia sẻ</h2>
                      <span className="rounded-full bg-pe-teal-soft px-2 py-0.5 text-xs font-bold text-pe-teal tabular-nums">
                        {patients.length}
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

                  <div className="relative shrink-0">
                    <Search
                      aria-hidden
                      className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-pe-muted"
                    />
                    <input
                      className="field min-h-9 rounded-lg border-staff-border py-1.5 pr-2.5 pl-8 text-xs"
                      placeholder="Tìm theo tên hoặc mã..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>

                  {listBusy ? (
                    <p className="py-6 text-center text-xs text-pe-muted">Đang tải danh sách...</p>
                  ) : !filtered.length ? (
                    <p className="py-6 text-center text-xs text-pe-muted">
                      {patients.length === 0
                        ? "Chưa có bệnh nhân nào đang chia sẻ hồ sơ."
                        : "Không tìm thấy người bệnh phù hợp."}
                    </p>
                  ) : (
                    <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-0.5">
                      {filtered.map((p) => {
                        const active = selectedId === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => void loadReport(p.id)}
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
                                Mã {p.id.slice(0, 8)}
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
                  <ChevronRight aria-hidden className="size-4" /> Mở danh sách ({patients.length})
                </button>
              )}

              <div className="min-h-0 min-w-0 flex-1 space-y-3 overflow-y-auto pr-0.5">
                {selectedId && (
                  <button
                    type="button"
                    onClick={backToPatientList}
                    className="btn btn-outline min-h-9 px-3 py-1 text-xs lg:hidden"
                  >
                    <ChevronLeft aria-hidden className="size-4" /> Quay lại danh sách bệnh nhân
                  </button>
                )}

                {!selectedId ? (
                  <Card className="border-staff-border py-14 text-center shadow-none">
                    <HeartPulse aria-hidden className="mx-auto size-8 text-pe-muted" />
                    <p className="mt-3 text-sm font-medium text-pe-ink">
                      Chọn người bệnh để xem báo cáo 30 ngày
                    </p>
                    <p className="mt-1 text-xs text-pe-muted">
                      Mỗi lượt xem báo cáo được ghi vào nhật ký truy cập hồ sơ bệnh nhân.
                    </p>
                  </Card>
                ) : reportBusy ? (
                  <Card className="border-staff-border py-14 text-center shadow-none">
                    <p className="text-sm text-pe-muted">Đang tải báo cáo theo dõi 30 ngày...</p>
                  </Card>
                ) : reportError ? (
                  <Notice tone="danger" title="Không tải được báo cáo">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>{reportError}</span>
                      <button
                        type="button"
                        onClick={() => void loadReport(selectedId)}
                        className="btn btn-outline min-h-9 px-3 py-1 text-xs"
                      >
                        <RotateCcw aria-hidden className="size-3.5" /> Thử lại
                      </button>
                    </div>
                  </Notice>
                ) : report ? (
                  <div
                    className={cx(
                      "grid items-start gap-3",
                      isSplitReport && "xl:grid-cols-[38fr_62fr]",
                    )}
                  >
                    {/* PatientContextCard + Audit notice */}
                    <div className="space-y-3">
                      <div className="rounded-card border border-staff-border bg-staff-surface p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold tracking-wide text-pe-muted uppercase">
                              Hồ sơ bệnh nhân · 30 ngày
                            </p>
                            <h2 className="mt-0.5 text-xl font-bold text-pe-ink">
                              {report.patient.name}
                            </h2>
                            <p className="mt-1 break-all text-xs text-pe-muted tabular-nums">
                              Mã: {report.patient.id}
                            </p>
                            {reportLoadedAt && (
                              <p className="mt-0.5 text-xs text-pe-muted tabular-nums">
                                Cập nhật lúc {reportLoadedAt}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => void loadReport(report.patient.id)}
                            className="btn btn-outline min-h-9 px-3 py-1 text-xs"
                          >
                            <RotateCcw aria-hidden className="size-3.5" /> Tải lại
                          </button>
                        </div>
                      </div>

                      <Notice tone="tint" title="Nhật ký truy cập">
                        Lượt xem báo cáo này đã được ghi nhận vào nhật ký truy cập hồ sơ bệnh nhân.
                      </Notice>
                    </div>

                    {/* 30-day Adherence KPIs + Distribution Bar */}
                    <div className="space-y-3">
                      <div className="grid gap-3 sm:grid-cols-3">
                        <div className="flex items-center gap-3 rounded-card border border-staff-border bg-staff-surface p-4">
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-pe-success-soft text-pe-success">
                            <CheckCircle2 aria-hidden className="size-5" />
                          </span>
                          <div>
                            <p className="text-xs font-medium text-pe-muted">Đã uống</p>
                            <p className="text-2xl font-bold text-pe-success tabular-nums">
                              {stats.taken}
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
                              {stats.missed}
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
                              {stats.pending}
                            </p>
                          </div>
                        </div>
                      </div>

                      <Card className="border-staff-border p-4 shadow-none">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-pe-ink">
                            Phân bố liều trong 30 ngày
                          </h3>
                          <span className="text-xs font-medium text-pe-muted tabular-nums">
                            Tổng cộng: {totalDoses} liều
                          </span>
                        </div>

                        {totalDoses === 0 ? (
                          <Empty title="Chưa có liều nhắc nào trong 30 ngày qua" />
                        ) : (
                          <div className="space-y-3">
                            <div
                              className="flex h-4 w-full overflow-hidden rounded-full bg-staff-canvas"
                              role="img"
                              aria-label={`Đã uống ${takenPct}%, bỏ lỡ ${missedPct}%, đang chờ ${pendingPct}%`}
                            >
                              {takenPct > 0 && (
                                <div
                                  className="h-full bg-staff-approve"
                                  style={{ width: `${takenPct}%` }}
                                />
                              )}
                              {missedPct > 0 && (
                                <div
                                  className="h-full bg-pe-danger"
                                  style={{ width: `${missedPct}%` }}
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
                              <span className="inline-flex items-center gap-1.5">
                                <span
                                  aria-hidden
                                  className="size-2.5 rounded-full bg-staff-approve"
                                />
                                Đã uống: {stats.taken} ({takenPct}%)
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <span aria-hidden className="size-2.5 rounded-full bg-pe-danger" />
                                Bỏ lỡ: {stats.missed} ({missedPct}%)
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <span
                                  aria-hidden
                                  className="size-2.5 rounded-full bg-pe-amber-accent"
                                />
                                Đang chờ: {stats.pending} ({pendingPct}%)
                              </span>
                            </div>
                          </div>
                        )}
                      </Card>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          )}

          {/* TAB 2: Share Invitations */}
          {tab === "invitations" && (
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-0.5">
              <Card className="border-staff-border p-4 shadow-none">
                <h2 className="text-base font-bold text-pe-ink">Chấp nhận lời mời chia sẻ</h2>
                <p className="mt-1 text-xs text-pe-muted">
                  Bản backend hiện tại chấp nhận lời mời theo mã người gửi (
                  <code>POST /doctor/shares/&#123;patientId&#125;/accept</code>). Danh sách lời mời
                  đang chờ sẽ hiển thị khi có API tương ứng.
                </p>

                <form onSubmit={handleAcceptShare} className="mt-3 flex flex-wrap items-end gap-2">
                  <label className="min-w-[240px] flex-1">
                    <span className="mb-1 block text-xs font-semibold text-pe-ink">
                      Mã bệnh nhân gửi lời mời (UUID)
                    </span>
                    <input
                      className="field min-h-10 rounded-lg border-staff-border py-2 text-sm tabular-nums"
                      placeholder="Nhập UUID bệnh nhân..."
                      value={invitePatientId}
                      onChange={(e) => setInvitePatientId(e.target.value)}
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={acceptBusy || !invitePatientId.trim()}
                    className="btn btn-primary min-h-10 px-4 py-2 text-sm"
                  >
                    <UserPlus aria-hidden className="size-4" />
                    {acceptBusy ? "Đang xác nhận..." : "Chấp nhận lời mời"}
                  </button>
                </form>
              </Card>

              <Card className="border-staff-border p-4 shadow-none">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-pe-ink">
                    Bệnh nhân đã có quyền xem ({patients.length})
                  </h3>
                </div>
                {!patients.length ? (
                  <Empty title="Chưa có bệnh nhân nào đang chia sẻ hồ sơ" />
                ) : (
                  <div className="overflow-x-auto rounded-field border border-staff-border">
                    <table className="w-full min-w-[460px] border-collapse text-left text-[13px]">
                      <thead className="bg-staff-canvas">
                        <tr className="border-b border-staff-border text-xs font-semibold tracking-wide text-pe-muted uppercase">
                          <th scope="col" className="px-2.5 py-2">
                            Bệnh nhân
                          </th>
                          <th scope="col" className="px-2.5 py-2">
                            Mã hồ sơ
                          </th>
                          <th scope="col" className="px-2.5 py-2 text-right">
                            Thao tác
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-staff-border">
                        {patients.map((p) => (
                          <tr key={p.id} className="h-10 hover:bg-staff-canvas/45">
                            <td className="px-2.5 py-1.5 font-semibold text-pe-ink">{p.name}</td>
                            <td className="px-2.5 py-1.5 text-pe-muted tabular-nums">{p.id}</td>
                            <td className="px-2.5 py-1.5 text-right">
                              <button
                                type="button"
                                onClick={() => void loadReport(p.id)}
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
        </div>
      </div>
    </div>
  );
}
