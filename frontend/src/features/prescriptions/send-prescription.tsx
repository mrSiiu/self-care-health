"use client";

import { images } from "@/assets/images";
import Link from "next/link";
import { Camera, Check, FileCheck2, FileUp, Plus, Trash2 } from "@/components/ui/icons";
import { useEffect, useRef, useState } from "react";
import { SafeImage } from "@/components/media/safe-image";
import { Badge, Card, Field, Notice, PageHeader } from "@/components/ui";
import { DEMO_TODAY, PROFILE, SAMPLE_OCR } from "@/mocks";
import { newId } from "@/lib/id";
import {
  ACCEPTED_IMAGES,
  MAX_UPLOAD_MB,
  compressImage,
  savePrescriptionImage,
} from "@/lib/prescription-images";
import { ApiSendPrescription } from "@/features/prescriptions/api-send-prescription";
import { useStore } from "@/store";
import { allergyHits, cx, dmy, matchMedicine } from "@/lib/utils";

type Photo = { kind: "sample" } | { kind: "upload"; blob: Blob; url: string };

interface Row {
  key: string;
  name: string;
  strength: string;
  usage: string;
  qty: string;
  unit: string;
  confidence?: number;
  box?: { x: number; y: number; w: number; h: number };
  ok: boolean;
}

const blank = (): Row => ({
  key: newId("d"),
  name: "",
  strength: "",
  usage: "",
  qty: "",
  unit: "viên",
  ok: false,
});
const sample = (): Row[] =>
  SAMPLE_OCR.map(({ name, strength, usage, qty, unit, confidence, box }, i) => ({
    key: `m${i}`,
    name,
    strength,
    usage,
    qty: String(qty),
    unit,
    confidence,
    box,
    ok: false,
  }));
const complete = (r: Row) => !!(r.name.trim() && r.usage.trim() && Number(r.qty) > 0);

export function SendPrescription() {
  const { authMode, apiToken } = useStore();
  if (authMode === "api" && apiToken) {
    return <ApiSendPrescription token={apiToken} />;
  }
  return <DemoSendPrescription />;
}

function DemoSendPrescription() {
  const { sendPrescription, notify } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [focus, setFocus] = useState<string | null>(null);
  const [doctor, setDoctor] = useState("");
  const [clinic, setClinic] = useState("");
  const [date, setDate] = useState(DEMO_TODAY);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [dragging, setDragging] = useState(false);

  const activeStep = sent ? 3 : photo ? 2 : 1;
  const stepper = (
    <ol className="mb-6 grid gap-2 rounded-card border border-pe-border bg-white p-3 shadow-card sm:grid-cols-3">
      {[
        { step: 1, label: "Tải ảnh đơn thuốc" },
        { step: 2, label: "Nhập & đối chiếu dòng thuốc" },
        { step: 3, label: "Chờ dược sĩ duyệt" },
      ].map((item) => {
        const done = activeStep > item.step;
        const current = activeStep === item.step;
        return (
          <li
            key={item.step}
            className={cx(
              "flex items-center gap-2.5 rounded-field px-3 py-2 text-xs font-semibold sm:text-sm",
              current
                ? "bg-pe-teal-soft text-pe-teal"
                : done
                  ? "text-pe-success"
                  : "text-pe-muted",
            )}
          >
            <span
              className={cx(
                "grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold",
                current
                  ? "bg-pe-teal text-white"
                  : done
                    ? "bg-pe-success text-white"
                    : "bg-pe-surface text-pe-muted",
              )}
            >
              {done ? <Check aria-hidden className="size-3.5" /> : item.step}
            </span>
            <span>{item.label}</span>
          </li>
        );
      })}
    </ol>
  );

  const isSample = photo?.kind === "sample";
  const previewUrl = photo?.kind === "upload" ? photo.url : null;
  useEffect(() => {
    if (previewUrl) return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);
  const set = (key: string, p: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ok: false, ...p } : r)));
  const focused = rows.find((r) => r.key === focus);
  const okCount = rows.filter((r) => r.ok).length;
  const ready = rows.length > 0 && okCount === rows.length && doctor.trim() && clinic.trim() && date;

  function loadSample() {
    setPhoto({ kind: "sample" });
    setRows(sample());
    setDoctor("BS. Lê Thu Hà");
    setClinic("Phòng khám Hô hấp Minh Họa");
    setDate(DEMO_TODAY);
    setError("");
  }

  async function pick(file?: File) {
    if (!file) return;
    if (!ACCEPTED_IMAGES.includes(file.type))
      return setError("Chưa hỗ trợ loại file này. Hãy chọn ảnh JPG, PNG hoặc WebP.");
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024)
      return setError(`Ảnh nặng hơn ${MAX_UPLOAD_MB} MB. Hãy chụp lại hoặc chọn ảnh nhỏ hơn.`);
    try {
      const blob = await compressImage(file);
      setPhoto({ kind: "upload", blob, url: URL.createObjectURL(blob) });
      if (photo?.kind === "upload") {
        // Chụp lại tờ đơn: giữ phần đã nhập, chỉ cần so lại với ảnh mới
        setRows((rs) => rs.map((r) => ({ ...r, ok: false })));
      } else {
        setRows([blank()]);
        setDoctor("");
        setClinic("");
        setDate(DEMO_TODAY);
      }
      setError("");
    } catch {
      setError("Không mở được ảnh này. Hãy thử ảnh JPG hoặc PNG khác.");
    }
  }

  async function send() {
    if (!photo) return;
    let imageId: string | undefined;
    if (photo.kind === "upload") {
      setBusy(true);
      try {
        imageId = await savePrescriptionImage(photo.blob);
      } catch {
        return notify("Chưa lưu được ảnh đơn. Hãy thử gửi lại.");
      } finally {
        setBusy(false);
      }
    }
    sendPrescription({
      patient: PROFILE.name,
      mine: true,
      allergies: PROFILE.allergies,
      doctor: doctor.trim(),
      clinic: clinic.trim(),
      date,
      sentAt: `${dmy(DEMO_TODAY)}, ${new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`,
      imageId,
      lines: rows.map((r) => ({
        name: r.name.trim(),
        strength: r.strength.trim(),
        usage: r.usage.trim(),
        qty: Number(r.qty),
        unit: r.unit.trim() || "viên",
        slug: matchMedicine(r.name, r.strength)?.slug,
      })),
    });
    setSent(true);
    window.scrollTo({ top: 0 });
  }

  if (sent)
    return (
      <Card className="mx-auto max-w-2xl py-12 text-center">
        <FileCheck2 aria-hidden className="mx-auto size-14 text-pe-teal" strokeWidth={1.5} />
        <h1 className="mt-4 text-[28px] leading-[1.25] font-bold tracking-[-0.25px] text-pe-ink sm:text-[32px] sm:leading-[1.22] lg:text-[36px]">Đã gửi đơn cho dược sĩ</h1>
        <p className="mx-auto mt-3 max-w-md text-pe-muted">
          Đơn nằm trong ví đơn thuốc với trạng thái chờ duyệt. Thuốc kê đơn chỉ mua được sau khi dược sĩ
          duyệt.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/prescriptions" className="btn btn-teal">
            Xem ví đơn thuốc
          </Link>
          <button
            className="btn btn-outline"
            onClick={() => {
              setSent(false);
              setPhoto(null);
              setRows([]);
            }}
          >
            Gửi đơn khác
          </button>
        </div>
      </Card>
    );

  return (
    <>
      <PageHeader
        title="Gửi đơn thuốc"
        desc="Chụp rõ cả tờ đơn. Bạn so từng dòng với ảnh gốc, sau đó dược sĩ kiểm tra lại lần nữa."
      >
        <Badge tone="amber">Dữ liệu minh họa</Badge>
      </PageHeader>
      {stepper}
      <input
        ref={fileRef}
        type="file"
        accept={ACCEPTED_IMAGES.join(",")}
        className="hidden"
        onChange={(e) => {
          void pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {!photo ? (
        <div className="grid items-start gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void pick(e.dataTransfer.files?.[0]);
            }}
            className={cx(
              "rounded-card border-2 border-dashed p-8 text-center transition-colors sm:p-10",
              dragging
                ? "border-pe-teal bg-pe-teal-soft/70"
                : "border-pe-teal/45 bg-pe-teal-soft/25",
            )}
          >
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-white text-pe-teal shadow-card">
              <FileUp aria-hidden className="size-7" />
            </span>
            <h2 className="mt-4 text-xl font-bold text-pe-ink">Kéo thả hoặc chọn ảnh đơn thuốc</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-pe-muted">
              Hỗ trợ JPG, PNG hoặc WebP tối đa {MAX_UPLOAD_MB} MB. Chưa có ảnh? Bạn có thể thử ngay bằng đơn
              mẫu minh họa.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                className="btn btn-primary h-11 rounded-full px-6"
                onClick={() => fileRef.current?.click()}
              >
                <Camera aria-hidden className="size-5" /> Chụp hoặc chọn ảnh
              </button>
              <button
                type="button"
                className="btn btn-outline h-11 rounded-full px-5"
                onClick={loadSample}
              >
                Thử với đơn mẫu
              </button>
            </div>
            {error && (
              <p role="alert" className="mt-4 font-medium text-pe-danger">
                {error}
              </p>
            )}
          </div>

          <Card className="space-y-4">
            <h2 className="text-lg font-bold text-pe-ink">Hướng dẫn chụp đơn rõ nét</h2>
            <SafeImage
              src={images.step_upload}
              alt="Ví dụ ảnh chụp đơn thuốc rõ nét trên bàn"
              className="aspect-[16/9] rounded-xl"
            />
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-pe-muted">
              <li>Đặt đơn trên mặt phẳng, đủ sáng, không bóng tay.</li>
              <li>Thấy đủ tên bác sĩ, ngày kê và mọi dòng thuốc.</li>
              <li>Đơn viết tay khó đọc thì bạn nhập lại bằng tay.</li>
            </ul>
            <Link href="/prescriptions" className="inline-block text-sm font-semibold text-pe-teal hover:underline">
              Xem ví đơn thuốc &rarr;
            </Link>
          </Card>
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.15fr]">
          <div className="lg:sticky lg:top-24">
            <div className="relative">
              <SafeImage
                src={photo.kind === "upload" ? photo.url : images.step_upload}
                alt="Ảnh đơn gốc"
                className={isSample ? "aspect-[3/2] shadow-card" : "aspect-[3/4] shadow-card"}
                imgClassName={isSample ? "" : "!object-contain"}
                preload
              />
              {isSample && focused?.box && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute rounded-md border-[3px] border-pe-coral bg-pe-danger/10 transition-all duration-200"
                  style={{
                    left: `${focused.box.x}%`,
                    top: `${focused.box.y}%`,
                    width: `${focused.box.w}%`,
                    height: `${focused.box.h}%`,
                  }}
                />
              )}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-pe-muted">
                {isSample ? "Chọn một dòng để thấy vị trí trên ảnh." : "Ảnh đơn gốc của bạn"}
              </p>
              <button className="btn btn-quiet" onClick={() => fileRef.current?.click()}>
                <Camera aria-hidden className="size-5" /> Đổi ảnh
              </button>
            </div>
          </div>

          <div className="grid gap-5">
            {isSample ? (
              <Notice title="Kết quả đọc mẫu">
                Đây là dữ liệu dựng sẵn cho ảnh mẫu, chưa phải mô hình đọc đơn thật.
              </Notice>
            ) : (
              <Notice tone="amber" title="Nhập lại các dòng trên đơn">
                Bản minh họa chưa nối mô hình đọc ảnh, nên ảnh của bạn cần nhập bằng tay.
              </Notice>
            )}
            {error && (
              <p role="alert" className="font-medium text-pe-danger">
                {error}
              </p>
            )}

            {rows.map((r, i) => {
              const med = matchMedicine(r.name, r.strength);
              const hits = allergyHits(med?.slug, PROFILE.allergies, r.name);
              const unsure = r.confidence !== undefined && r.confidence < 85;
              return (
                <div
                  key={r.key}
                  onFocus={() => setFocus(r.key)}
                  onClick={() => setFocus(r.key)}
                  className={cx(
                    "rounded-card border-2 bg-white p-5 shadow-card",
                    focus === r.key
                      ? "border-pe-coral"
                      : r.ok
                        ? "border-pe-teal"
                        : "border-transparent",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-semibold">Dòng {i + 1}</h2>
                    <div className="flex items-center gap-2">
                      {r.confidence !== undefined && (
                        <Badge tone={unsure ? "amber" : "gray"}>
                          {unsure ? `Chữ khó đọc, rõ ${r.confidence}%` : `Đọc rõ ${r.confidence}%`}
                        </Badge>
                      )}
                      <button
                        className="grid size-10 place-items-center rounded-field text-pe-muted hover:bg-pe-teal-soft"
                        aria-label={`Xóa dòng ${i + 1}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setRows((rs) => rs.filter((x) => x.key !== r.key));
                        }}
                      >
                        <Trash2 aria-hidden className="size-5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-6">
                    <Field label="Tên thuốc" className="sm:col-span-4">
                      <input
                        className="field"
                        value={r.name}
                        onChange={(e) => set(r.key, { name: e.target.value })}
                      />
                    </Field>
                    <Field label="Hàm lượng" className="sm:col-span-2">
                      <input
                        className="field"
                        value={r.strength}
                        onChange={(e) => set(r.key, { strength: e.target.value })}
                      />
                    </Field>
                    <Field label="Cách dùng ghi trên đơn" className="sm:col-span-6">
                      <input
                        className="field"
                        value={r.usage}
                        onChange={(e) => set(r.key, { usage: e.target.value })}
                      />
                    </Field>
                    <Field label="Số lượng" className="sm:col-span-2">
                      <input
                        className="field"
                        inputMode="numeric"
                        value={r.qty}
                        onChange={(e) => set(r.key, { qty: e.target.value.replace(/\D/g, "") })}
                      />
                    </Field>
                    <Field label="Đơn vị" className="sm:col-span-2">
                      <input
                        className="field"
                        value={r.unit}
                        onChange={(e) => set(r.key, { unit: e.target.value })}
                      />
                    </Field>
                    <button
                      disabled={!complete(r)}
                      aria-pressed={r.ok}
                      onClick={() => set(r.key, { ok: !r.ok })}
                      className={cx("btn self-end px-3 sm:col-span-2", r.ok ? "btn-teal" : "btn-outline")}
                    >
                      <Check aria-hidden className="size-5" /> {r.ok ? "Đã khớp" : "Khớp với đơn"}
                    </button>
                  </div>
                  {complete(r) && !med && (
                    <p className="mt-3 text-pe-muted">
                      Chưa khớp với danh mục. Xem lại tên và hàm lượng; nếu đơn ghi đúng như vậy, dược sĩ sẽ
                      tự kiểm tra.
                    </p>
                  )}
                  {hits.length > 0 && (
                    <div className="mt-4">
                      <Notice tone="danger" title={`Hồ sơ của bạn ghi dị ứng ${hits.join(", ")}`}>
                        Chưa dùng thuốc này. Báo ngay cho bác sĩ kê đơn hoặc dược sĩ.
                      </Notice>
                    </div>
                  )}
                </div>
              );
            })}
            <button
              className="btn btn-quiet justify-self-start"
              onClick={() => setRows((r) => [...r, blank()])}
            >
              <Plus aria-hidden className="size-5" /> Thêm dòng còn thiếu
            </button>

            <Card>
              <h2 className="text-xl font-semibold">Thông tin đơn</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Bác sĩ kê đơn">
                  <input className="field" value={doctor} onChange={(e) => setDoctor(e.target.value)} />
                </Field>
                <Field label="Ngày kê đơn">
                  <input
                    type="date"
                    max={DEMO_TODAY}
                    className="field"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </Field>
                <Field label="Nơi khám" className="sm:col-span-2">
                  <input className="field" value={clinic} onChange={(e) => setClinic(e.target.value)} />
                </Field>
              </div>
              <p className="mt-5 text-pe-muted">
                Chỉ sửa cho đúng với tờ đơn. Muốn đổi thuốc hoặc đổi liều, hãy hỏi bác sĩ kê đơn.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <button className="btn btn-primary" disabled={!ready || busy} onClick={send}>
                  Gửi đơn cho dược sĩ
                </button>
                <p aria-live="polite">
                  Đã khớp {okCount}/{rows.length} dòng
                  {ready ? "" : ". Khớp hết các dòng và điền đủ thông tin để gửi"}.
                </p>
              </div>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
