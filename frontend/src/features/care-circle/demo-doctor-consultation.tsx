"use client";

import { useState } from "react";
import { Badge, Card, Empty, Notice, RxBadge } from "@/components/ui";
import {
  AlertTriangle,
  Check,
  Info,
  Pill,
  Plus,
  Search,
  Trash2,
} from "@/components/ui/icons";
import { newId } from "@/lib/id";
import { allergyHits, cx, dmy, duplicateIngredients } from "@/lib/utils";
import { DEMO_TODAY, PROFILE, getMedicine } from "@/mocks";
import { useStore } from "@/store";
import type { Medicine, Prescription } from "@/types";
import type { DemoQueuePatient } from "./demo-doctor-dashboard";

export interface ClinicalTemplate {
  id: string;
  name: string;
  icdCode: string;
  icdLabel: string;
  labs: string[];
  lines: { slug: string; qty: number; usage: string }[];
  note: string;
}

export const INITIAL_CLINICAL_TEMPLATES: ClinicalTemplate[] = [
  {
    id: "tpl-viem-hong",
    name: "Viêm họng cấp",
    icdCode: "J02.9",
    icdLabel: "Viêm họng cấp, không đặc hiệu",
    labs: ["Công thức máu", "Test cúm A/B"],
    lines: [
      { slug: "paracetamol-500", qty: 10, usage: "Sáng 1 viên - Trưa 1 viên - Tối 1 viên khi sốt/đau" },
      { slug: "nuoc-muoi-sinh-ly", qty: 1, usage: "Súc họng, rửa mũi sáng và tối" },
    ],
    note: "Uống nhiều nước ấm, nghỉ ngơi. Tái khám nếu sốt cao > 39°C hoặc khó nuốt.",
  },
  {
    id: "tpl-gerd",
    name: "Trào ngược / Viêm dạ dày",
    icdCode: "K21",
    icdLabel: "Bệnh trào ngược dạ dày - thực quản",
    labs: ["Nội soi dạ dày (nếu cần)"],
    lines: [
      { slug: "omeprazole-20", qty: 14, usage: "Uống 1 viên trước bữa sáng 30 phút" },
    ],
    note: "Tránh đồ cay nóng, cà phê, không nằm ngay sau ăn 2–3 giờ.",
  },
  {
    id: "tpl-viem-mui",
    name: "Viêm mũi dị ứng",
    icdCode: "J30.4",
    icdLabel: "Viêm mũi dị ứng, không đặc hiệu",
    labs: [],
    lines: [
      { slug: "cetirizine-10", qty: 10, usage: "Uống 1 viên vào buổi tối" },
      { slug: "nuoc-muoi-sinh-ly", qty: 2, usage: "Rửa mũi sáng và tối" },
    ],
    note: "Hạn chế tiếp xúc bụi phấn, giữ ấm đường hô hấp khi thời tiết thay đổi.",
  },
  {
    id: "tpl-bu-nuoc",
    name: "Hỗ trợ cảm / Bù nước",
    icdCode: "R50.9",
    icdLabel: "Sốt, không đặc hiệu",
    labs: ["Test cúm A/B"],
    lines: [
      { slug: "oresol", qty: 5, usage: "Pha đúng tỷ lệ ghi trên gói, uống rải rác trong ngày" },
      { slug: "vitamin-c-500", qty: 10, usage: "Uống 1 viên sau ăn sáng" },
    ],
    note: "Theo dõi nhiệt độ mỗi 4–6 giờ và lượng nước tiểu.",
  },
];

const ICD10_OPTIONS = [
  { code: "J02.9", label: "Viêm họng cấp, không đặc hiệu" },
  { code: "I10", label: "Tăng huyết áp vô căn (nguyên phát)" },
  { code: "E11", label: "Đái tháo đường type 2" },
  { code: "K21", label: "Bệnh trào ngược dạ dày - thực quản" },
  { code: "K29.7", label: "Viêm dạ dày, không đặc hiệu" },
  { code: "J30.4", label: "Viêm mũi dị ứng, không đặc hiệu" },
  { code: "R50.9", label: "Sốt, không đặc hiệu" },
  { code: "R51", label: "Đau đầu" },
];

const LAB_OPTIONS = [
  "Công thức máu",
  "Test cúm A/B",
  "Đường huyết đói",
  "Siêu âm bụng",
  "X-quang ngực",
  "Nội soi dạ dày (nếu cần)",
];

interface DraftLine {
  slug: string;
  name: string;
  form: string;
  unit: string;
  qty: string;
  usage: string;
}

/** Module 2: Trang Khám bệnh & Kê đơn Điện tử (3 cột: 28% / 47% / 25% — Dữ liệu minh họa) */
export function DemoConsultationWorkspace({
  patient,
  templates,
  initialTemplate,
}: {
  patient: DemoQueuePatient | null;
  templates: ClinicalTemplate[];
  initialTemplate: ClinicalTemplate | null;
}) {
  const { account, cabinet, prescriptions, visibleMedicines, patch, notify } = useStore();

  const patientName = patient?.name ?? "Lê Thị B";
  const patientMeta = patient ? `${patient.gender} · ${patient.age} tuổi` : "Nữ · 34 tuổi";
  const allergies = patient?.id === "bn-01" ? PROFILE.allergies : [];

  // Column 1: Vitals & Clinical Exam
  const [pulse, setPulse] = useState("82");
  const [bp, setBp] = useState(patient?.abnormal ? "158/96" : "115/75");
  const [temp, setTemp] = useState("38.2");
  const [weight, setWeight] = useState("52");
  const [chiefComplaint, setChiefComplaint] = useState(
    patient?.reason ?? "Đau rát họng, sốt nhẹ",
  );
  const [examNote, setExamNote] = useState("Họng đỏ, amidan sưng nhẹ, không có giả mạc.");

  // Column 2: Diagnosis, E-Rx & Labs
  const [icdQuery, setIcdQuery] = useState("");
  const [diagnosis, setDiagnosis] = useState(
    initialTemplate
      ? { code: initialTemplate.icdCode, label: initialTemplate.icdLabel }
      : { code: "J02.9", label: "Viêm họng cấp, không đặc hiệu" },
  );
  const [drugQuery, setDrugQuery] = useState("");
  const [draftLines, setDraftLines] = useState<DraftLine[]>(() => {
    if (initialTemplate) {
      return initialTemplate.lines
        .map((l) => {
          const med = getMedicine(l.slug);
          if (!med) return null;
          return {
            slug: med.slug,
            name: med.name,
            form: med.form,
            unit: med.unit,
            qty: String(l.qty),
            usage: l.usage,
          };
        })
        .filter((x): x is DraftLine => x !== null);
    }
    const para = getMedicine("paracetamol-500");
    return para
      ? [
          {
            slug: para.slug,
            name: para.name,
            form: para.form,
            unit: para.unit,
            qty: "10",
            usage: "Sáng 1v - Trưa 1v - Tối 1v",
          },
        ]
      : [];
  });
  const [selectedLabs, setSelectedLabs] = useState<string[]>(
    initialTemplate?.labs ?? ["Công thức máu"],
  );

  // Column 3: Advice, Follow-up & Actions
  const [followUp, setFollowUp] = useState("Sau 5 ngày");
  const [advice, setAdvice] = useState(
    initialTemplate?.note ?? "Uống nhiều nước ấm, theo dõi nhiệt độ. Tái khám nếu sốt kéo dài.",
  );
  const [issuedId, setIssuedId] = useState<string | null>(null);

  const activeCabinet = cabinet.filter((c) => c.status === "in_use");
  const allergyConflicts = [
    ...new Set(draftLines.flatMap((l) => allergyHits(l.slug, allergies, l.name))),
  ];
  const duplicateConflicts = duplicateIngredients([
    ...activeCabinet.map((c) => ({ slug: c.slug, status: "in_use" as const })),
    ...draftLines.map((l) => ({ slug: l.slug, status: "in_use" as const })),
  ]).filter((d) => draftLines.some((l) => getMedicine(l.slug)?.ingredients.includes(d.ingredient)));

  const canIssue = draftLines.length > 0 && allergyConflicts.length === 0;

  const drugMatches = drugQuery.trim()
    ? visibleMedicines.filter((m) =>
        [m.name, m.regNo, ...m.ingredients].some((v) =>
          v.toLocaleLowerCase("vi").includes(drugQuery.trim().toLocaleLowerCase("vi")),
        ),
      )
    : [];

  const icdMatches = icdQuery.trim()
    ? ICD10_OPTIONS.filter(
        (x) =>
          x.code.toLowerCase().includes(icdQuery.trim().toLowerCase()) ||
          x.label.toLowerCase().includes(icdQuery.trim().toLowerCase()),
      )
    : [];

  function applyTemplate(tpl: ClinicalTemplate) {
    setDiagnosis({ code: tpl.icdCode, label: tpl.icdLabel });
    setSelectedLabs(tpl.labs);
    setAdvice(tpl.note);
    setDraftLines(
      tpl.lines
        .map((l) => {
          const med = getMedicine(l.slug);
          if (!med) return null;
          return {
            slug: med.slug,
            name: med.name,
            form: med.form,
            unit: med.unit,
            qty: String(l.qty),
            usage: l.usage,
          };
        })
        .filter((x): x is DraftLine => x !== null),
    );
    setIssuedId(null);
    notify(`Đã áp dụng phác đồ mẫu: ${tpl.name}`);
  }

  function addMedicine(m: Medicine) {
    if (draftLines.some((l) => l.slug === m.slug)) return;
    setDraftLines((prev) => [
      ...prev,
      { slug: m.slug, name: m.name, form: m.form, unit: m.unit, qty: "10", usage: "" },
    ]);
    setDrugQuery("");
    setIssuedId(null);
  }

  function toggleLab(lab: string) {
    setSelectedLabs((prev) =>
      prev.includes(lab) ? prev.filter((x) => x !== lab) : [...prev, lab],
    );
  }

  function signAndSend() {
    if (!canIssue) return;
    const id = newId("DT-BS-").slice(0, 11).toUpperCase();
    const nowTime = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
    const created: Prescription = {
      id,
      kind: "doctor_prescription",
      patient: patientName,
      mine: patient?.id === "bn-01" || !patient,
      allergies,
      doctor: account?.name ?? "BS. Phụ trách",
      clinic: "Phòng khám Minh Họa",
      date: DEMO_TODAY,
      sentAt: `${dmy(DEMO_TODAY)}, ${nowTime}`,
      status: "pending_review",
      note: `[${diagnosis.code}] ${diagnosis.label} · Tái khám: ${followUp}. ${advice}`.trim(),
      lines: draftLines.map((l) => ({
        name: l.name,
        slug: l.slug,
        strength: l.form,
        usage: l.usage.trim() || "Theo chỉ dẫn bác sĩ",
        qty: Math.max(1, Number(l.qty) || 1),
        unit: l.unit,
      })),
    };
    patch((s) => ({ prescriptions: [created, ...s.prescriptions] }));
    setIssuedId(id);
    notify(`Đã ký số & gửi đơn ${id} sang hàng chờ dược sĩ (dữ liệu minh họa).`);
  }

  return (
    <div className="grid items-start gap-3 xl:grid-cols-[28fr_47fr_25fr]">
      {/* CỘT 1: BỆNH ÁN & SINH HIỆU (28%) */}
      <section className="space-y-3 rounded-card border border-staff-border bg-staff-surface p-3.5">
        <div className="border-b border-staff-border pb-2.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="text-xs font-semibold tracking-wide text-pe-muted uppercase">
              Cột 1 · Bệnh án &amp; Sinh hiệu
            </span>
            <Badge tone="amber">Dữ liệu minh họa</Badge>
          </div>
          <h2 className="mt-1 text-base font-bold text-pe-ink">
            {patientName} <span className="font-normal text-pe-muted">({patientMeta})</span>
          </h2>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Badge tone={allergies.length ? "danger" : "gray"}>
              Dị ứng: {allergies.length ? allergies.join(", ") : "Không"}
            </Badge>
            <Badge tone="gray">Thai kỳ: Không</Badge>
          </div>
        </div>

        <div>
          <h3 className="mb-2 text-xs font-bold tracking-wide text-pe-muted uppercase">Sinh hiệu</h3>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs">
              <span className="mb-0.5 block font-medium text-pe-body">Mạch (l/ph)</span>
              <input
                className="field min-h-9 rounded-lg border-staff-border px-2.5 py-1 text-xs font-semibold tabular-nums"
                value={pulse}
                onChange={(e) => setPulse(e.target.value)}
              />
            </label>
            <label className="text-xs">
              <span className="mb-0.5 block font-medium text-pe-body">HA (mmHg)</span>
              <input
                className="field min-h-9 rounded-lg border-staff-border px-2.5 py-1 text-xs font-semibold tabular-nums"
                value={bp}
                onChange={(e) => setBp(e.target.value)}
              />
            </label>
            <label className="text-xs">
              <span className="mb-0.5 block font-medium text-pe-body">Nhiệt độ (°C)</span>
              <input
                className="field min-h-9 rounded-lg border-staff-border px-2.5 py-1 text-xs font-semibold tabular-nums"
                value={temp}
                onChange={(e) => setTemp(e.target.value)}
              />
            </label>
            <label className="text-xs">
              <span className="mb-0.5 block font-medium text-pe-body">Cân nặng (kg)</span>
              <input
                className="field min-h-9 rounded-lg border-staff-border px-2.5 py-1 text-xs font-semibold tabular-nums"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
              />
            </label>
          </div>
        </div>

        <div className="space-y-2.5 border-t border-staff-border pt-2.5">
          <h3 className="text-xs font-bold tracking-wide text-pe-muted uppercase">
            Bệnh sử &amp; Khám lâm sàng
          </h3>
          <label className="block text-xs">
            <span className="mb-1 block font-semibold text-pe-ink">Lý do khám</span>
            <textarea
              rows={2}
              className="field min-h-12 text-xs"
              value={chiefComplaint}
              onChange={(e) => setChiefComplaint(e.target.value)}
            />
          </label>
          <label className="block text-xs">
            <span className="mb-1 block font-semibold text-pe-ink">Khám thực thể</span>
            <textarea
              rows={4}
              className="field min-h-16 text-xs"
              value={examNote}
              onChange={(e) => setExamNote(e.target.value)}
            />
          </label>
        </div>
      </section>

      {/* CỘT 2: CHẨN ĐOÁN & Y LỆNH (47%) */}
      <section className="space-y-3 rounded-card border border-staff-border bg-staff-surface p-3.5">
        <div className="border-b border-staff-border pb-2">
          <span className="text-xs font-semibold tracking-wide text-pe-muted uppercase">
            Cột 2 · Chẩn đoán &amp; Y lệnh
          </span>
        </div>

        {/* 1. Chẩn đoán ICD-10 */}
        <div className="space-y-2">
          <h3 className="text-xs font-bold tracking-wide text-pe-ink uppercase">
            1. Chẩn đoán (ICD-10)
          </h3>
          <div className="flex flex-wrap items-center gap-2 rounded-field border border-pe-teal/25 bg-pe-teal-soft/50 px-3 py-2 text-xs">
            <strong className="text-pe-teal tabular-nums">[{diagnosis.code}]</strong>
            <span className="font-semibold text-pe-ink">{diagnosis.label}</span>
          </div>
          <div className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-pe-muted"
            />
            <input
              className="field min-h-9 rounded-lg border-staff-border py-1 pr-3 pl-8 text-xs"
              placeholder="Đổi mã ICD-10 (VD: J02.9, I10, K21)..."
              value={icdQuery}
              onChange={(e) => setIcdQuery(e.target.value)}
            />
            {icdMatches.length > 0 && (
              <ul className="absolute right-0 left-0 z-20 mt-1 max-h-40 overflow-y-auto rounded-field border border-staff-border bg-white text-xs shadow-elevated">
                {icdMatches.map((item) => (
                  <li key={item.code}>
                    <button
                      type="button"
                      onClick={() => {
                        setDiagnosis(item);
                        setIcdQuery("");
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-pe-teal-soft"
                    >
                      <strong className="text-pe-teal tabular-nums">{item.code}</strong>
                      <span className="text-pe-ink">{item.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* 2. Đơn thuốc điện tử */}
        <div className="space-y-2 border-t border-staff-border pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold tracking-wide text-pe-ink uppercase">
              2. Đơn thuốc điện tử ({draftLines.length})
            </h3>
            <select
              aria-label="Áp dụng đơn thuốc mẫu"
              defaultValue=""
              onChange={(e) => {
                const found = templates.find((t) => t.id === e.target.value);
                if (found) applyTemplate(found);
                e.currentTarget.value = "";
              }}
              className="field min-h-8 w-auto rounded-lg border-staff-border py-1 pr-6 pl-2 text-xs font-semibold text-pe-teal"
            >
              <option value="">+ Áp dụng đơn mẫu</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.icdCode})
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-pe-muted"
            />
            <input
              className="field min-h-9 rounded-lg border-staff-border py-1 pr-3 pl-8 text-xs"
              placeholder="+ Tìm thuốc theo tên hoặc hoạt chất..."
              value={drugQuery}
              onChange={(e) => setDrugQuery(e.target.value)}
            />
            {drugQuery.trim() && (
              <div className="absolute right-0 left-0 z-20 mt-1 max-h-48 overflow-y-auto rounded-field border border-staff-border bg-white shadow-elevated">
                {!drugMatches.length ? (
                  <p className="px-3 py-2 text-xs text-pe-muted">Không có thuốc khớp từ khóa.</p>
                ) : (
                  <ul className="divide-y divide-staff-border text-xs">
                    {drugMatches.map((m) => (
                      <li key={m.slug}>
                        <button
                          type="button"
                          onClick={() => addMedicine(m)}
                          className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-pe-teal-soft"
                        >
                          <span className="truncate font-semibold text-pe-ink">{m.name}</span>
                          <span className="flex shrink-0 items-center gap-1.5">
                            <RxBadge rx={m.rx} />
                            <Plus aria-hidden className="size-3.5 text-pe-teal" />
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {!draftLines.length ? (
            <Empty title="Chưa có thuốc trong đơn">
              <p>Áp dụng đơn mẫu hoặc tìm thuốc ở ô phía trên.</p>
            </Empty>
          ) : (
            <div className="space-y-2">
              {draftLines.map((line) => (
                <div
                  key={line.slug}
                  className="grid gap-1.5 rounded-field border border-staff-border bg-staff-canvas/45 p-2.5 sm:grid-cols-[1fr_76px_auto]"
                >
                  <div className="min-w-0 self-center">
                    <p className="truncate text-xs font-bold text-pe-ink">{line.name}</p>
                    <p className="text-xs text-pe-muted">{line.form}</p>
                  </div>
                  <input
                    type="number"
                    min={1}
                    aria-label={`Số lượng cho ${line.name}`}
                    className="field min-h-8 px-2 py-1 text-right text-xs font-semibold tabular-nums"
                    value={line.qty}
                    onChange={(e) =>
                      setDraftLines((prev) =>
                        prev.map((x) => (x.slug === line.slug ? { ...x, qty: e.target.value } : x)),
                      )
                    }
                  />
                  <button
                    type="button"
                    aria-label={`Xóa ${line.name}`}
                    onClick={() => setDraftLines((prev) => prev.filter((x) => x.slug !== line.slug))}
                    className="btn btn-outline min-h-8 px-2 py-1"
                  >
                    <Trash2 aria-hidden className="size-3.5" />
                  </button>
                  <input
                    className="field min-h-8 px-2.5 py-1 text-xs sm:col-span-3"
                    placeholder="Liều dùng (VD: Sáng 1v - Trưa 1v - Tối 1v)"
                    value={line.usage}
                    onChange={(e) =>
                      setDraftLines((prev) =>
                        prev.map((x) => (x.slug === line.slug ? { ...x, usage: e.target.value } : x)),
                      )
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 3. Chỉ định xét nghiệm */}
        <div className="space-y-2 border-t border-staff-border pt-3">
          <h3 className="text-xs font-bold tracking-wide text-pe-ink uppercase">
            3. Chỉ định xét nghiệm / Cận lâm sàng
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {LAB_OPTIONS.map((lab) => {
              const active = selectedLabs.includes(lab);
              return (
                <button
                  key={lab}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleLab(lab)}
                  className={cx(
                    "inline-flex min-h-8 items-center gap-1 rounded-full px-2.5 text-xs font-semibold transition-colors",
                    active
                      ? "bg-pe-teal text-white"
                      : "border border-staff-border bg-white text-pe-body hover:bg-pe-teal-soft hover:text-pe-teal",
                  )}
                >
                  {active ? <Check aria-hidden className="size-3" /> : <Plus aria-hidden className="size-3" />}
                  {lab}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* CỘT 3: HỖ TRỢ LÂM SÀNG & KẾT THÚC (25%) */}
      <section className="space-y-3 rounded-card border border-staff-border bg-staff-surface p-3.5">
        <div className="border-b border-staff-border pb-2">
          <span className="text-xs font-semibold tracking-wide text-pe-muted uppercase">
            Cột 3 · Hỗ trợ lâm sàng &amp; Kết thúc
          </span>
        </div>

        {/* Hồ sơ cũ / XN */}
        <div className="space-y-1.5">
          <h3 className="text-xs font-bold tracking-wide text-pe-ink uppercase">Hồ sơ cũ / XN</h3>
          <ul className="space-y-1 text-xs text-pe-body">
            {prescriptions.slice(0, 3).map((rx) => (
              <li
                key={rx.id}
                className="flex items-center justify-between gap-2 rounded bg-staff-canvas/60 px-2.5 py-1.5 tabular-nums"
              >
                <span className="truncate font-medium text-pe-ink">{rx.id}</span>
                <span className="shrink-0 text-pe-muted">{dmy(rx.date)}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Cảnh báo CDSS */}
        <div className="space-y-1.5 border-t border-staff-border pt-2.5">
          <h3 className="text-xs font-bold tracking-wide text-pe-ink uppercase">Cảnh báo CDSS</h3>
          {allergyConflicts.length > 0 && (
            <Notice tone="danger" title={`Cần xử lý — Dị ứng: ${allergyConflicts.join(", ")}`}>
              Không thể ký số &amp; gửi đơn khi còn thuốc trùng dị ứng.
            </Notice>
          )}
          {duplicateConflicts.map((d) => (
            <div key={d.ingredient} className="safety-callout my-0!">
              <p className="flex items-center gap-1 text-xs font-bold text-pe-callout-ink">
                <AlertTriangle aria-hidden className="size-3.5 shrink-0" />
                Cần đối chiếu — Trùng: {d.ingredient}
              </p>
              <p className="mt-0.5 text-xs text-pe-callout-ink">{d.names.join(" và ")}.</p>
            </div>
          ))}
          {allergyConflicts.length === 0 && duplicateConflicts.length === 0 && (
            <div className="flex items-start gap-2 rounded-field border border-pe-teal/25 bg-pe-teal-soft px-2.5 py-2 text-xs text-pe-teal-dark">
              <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>Không phát hiện dị ứng hay trùng hoạt chất trên dữ liệu minh họa.</span>
            </div>
          )}
        </div>

        {/* Lời dặn & tái khám */}
        <div className="space-y-2 border-t border-staff-border pt-2.5">
          <h3 className="text-xs font-bold tracking-wide text-pe-ink uppercase">
            Lời dặn &amp; Tái khám
          </h3>
          <label className="block text-xs">
            <span className="mb-1 block font-medium text-pe-body">Hẹn tái khám</span>
            <select
              className="field min-h-9 rounded-lg border-staff-border py-1 text-xs"
              value={followUp}
              onChange={(e) => setFollowUp(e.target.value)}
            >
              <option value="Sau 5 ngày">Sau 5 ngày</option>
              <option value="Sau 7 ngày">Sau 7 ngày</option>
              <option value="Sau 2 tuần">Sau 2 tuần</option>
              <option value="Không hẹn">Không hẹn</option>
            </select>
          </label>
          <textarea
            rows={3}
            className="field min-h-14 text-xs"
            value={advice}
            onChange={(e) => setAdvice(e.target.value)}
            placeholder="Nhập lời dặn cho người bệnh..."
          />
        </div>

        {issuedId && (
          <Notice tone="teal" title={`Đã gửi đơn ${issuedId}`}>
            Đơn đã đẩy sang hàng chờ duyệt của dược sĩ (dữ liệu minh họa).
          </Notice>
        )}

        <div className="space-y-2 border-t border-staff-border pt-3">
          <button
            type="button"
            disabled={!draftLines.length}
            onClick={() => notify("Đã lưu nháp bệnh án & đơn thuốc (dữ liệu minh họa).")}
            className="btn btn-outline min-h-9 w-full py-1.5 text-xs"
          >
            Lưu nháp
          </button>
          <button
            type="button"
            disabled={!canIssue}
            onClick={signAndSend}
            className="btn btn-approve min-h-10 w-full py-2 text-xs"
          >
            <Check aria-hidden className="size-4" /> KÝ SỐ &amp; GỬI ĐƠN
          </button>
        </div>
      </section>
    </div>
  );
}

/** Module 6: Trang Phác đồ & Đơn thuốc Mẫu (Dữ liệu minh họa) */
export function DemoTemplatesTab({
  templates,
  onAddTemplate,
  onApplyTemplate,
}: {
  templates: ClinicalTemplate[];
  onAddTemplate: (tpl: ClinicalTemplate) => void;
  onApplyTemplate: (tpl: ClinicalTemplate) => void;
}) {
  const { notify } = useStore();
  const [name, setName] = useState("");
  const [icdCode, setIcdCode] = useState("J02.9");
  const [note, setNote] = useState("");

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const icd = ICD10_OPTIONS.find((x) => x.code === icdCode) ?? ICD10_OPTIONS[0];
    onAddTemplate({
      id: newId("tpl-"),
      name: name.trim(),
      icdCode: icd.code,
      icdLabel: icd.label,
      labs: [],
      lines: [{ slug: "paracetamol-500", qty: 10, usage: "Theo chỉ dẫn bác sĩ" }],
      note: note.trim() || "Theo dõi triệu chứng và tái khám khi cần.",
    });
    setName("");
    setNote("");
    notify("Đã thêm phác đồ mẫu trong phiên minh họa.");
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-2">
        {templates.map((tpl) => (
          <Card key={tpl.id} className="border-staff-border p-4 shadow-none">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-staff-border pb-2.5">
              <div>
                <h2 className="text-base font-bold text-pe-ink">{tpl.name}</h2>
                <p className="text-xs text-pe-muted tabular-nums">
                  ICD-10: <strong>{tpl.icdCode}</strong> · {tpl.icdLabel}
                </p>
              </div>
              <Badge tone="amber">Dữ liệu minh họa</Badge>
            </div>

            <div className="mt-3 space-y-2 text-xs">
              <div>
                <p className="mb-1 font-semibold text-pe-ink">Đơn thuốc chuẩn:</p>
                <ul className="space-y-1 text-pe-body">
                  {tpl.lines.map((l) => (
                    <li key={l.slug}>
                      <strong>{getMedicine(l.slug)?.name ?? l.slug}</strong> (SL: {l.qty}) —{" "}
                      {l.usage}
                    </li>
                  ))}
                </ul>
              </div>
              {tpl.labs.length > 0 && (
                <p className="text-pe-body">
                  <strong className="text-pe-ink">Cận lâm sàng gợi ý:</strong>{" "}
                  {tpl.labs.join(", ")}
                </p>
              )}
              <p className="text-pe-muted">{tpl.note}</p>
            </div>

            <button
              type="button"
              onClick={() => onApplyTemplate(tpl)}
              className="btn btn-primary mt-3 min-h-9 w-full py-1.5 text-xs"
            >
              <Pill aria-hidden className="size-3.5" /> Áp dụng vào Khám &amp; Kê đơn
            </button>
          </Card>
        ))}
      </div>

      <Card className="border-staff-border p-4 shadow-none">
        <h3 className="mb-2.5 text-sm font-bold text-pe-ink">Tạo nhanh phác đồ mẫu (phiên minh họa)</h3>
        <form onSubmit={handleCreate} className="grid gap-2 sm:grid-cols-3">
          <input
            className="field min-h-9 py-1.5 text-xs"
            placeholder="Tên phác đồ / mặt bệnh..."
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <select
            className="field min-h-9 py-1.5 text-xs"
            value={icdCode}
            onChange={(e) => setIcdCode(e.target.value)}
          >
            {ICD10_OPTIONS.map((x) => (
              <option key={x.code} value={x.code}>
                {x.code} — {x.label}
              </option>
            ))}
          </select>
          <input
            className="field min-h-9 py-1.5 text-xs"
            placeholder="Lời dặn mặc định..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={!name.trim()}
              className="btn btn-outline min-h-9 px-4 py-1.5 text-xs"
            >
              <Plus aria-hidden className="size-3.5" /> Lưu mẫu mới
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
