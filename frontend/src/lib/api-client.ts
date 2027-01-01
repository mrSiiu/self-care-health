/**
 * Client gọi API backend Spring Boot (`/api/v1/*`).
 * Tuân thủ hợp đồng trong `docs/backend-api.md` và các controller thực tế của `backend/`.
 * Không lưu token, transcript hoặc ảnh đơn vào URL, log hay analytics.
 */

export type BackendRole = "NGUOI_DUNG" | "DUOC_SI" | "BAC_SI" | "ADMIN";

export interface ApiActor {
  id: string;
  role: BackendRole;
  verified: boolean;
}

export interface ApiSessionResponse {
  token: string;
  expiresIn: number;
  user: ApiActor;
}

export interface ApiMedicine {
  id: string;
  name: string;
  slug: string;
  registrationNumber: string | null;
  dosageForm: string | null;
  packageSize: string | null;
  prescription: boolean;
  price: number | null;
}

export interface ApiMedicinePage {
  items: ApiMedicine[];
  page: number;
  hasNext: boolean;
}

export interface ApiMedicineSuggestion {
  medicine: ApiMedicine;
  ingredients: { name: string; strength: string | null }[];
  match: "DUNG_TEN_THUOC" | "CUNG_HOAT_CHAT";
}

export interface ApiMedicineSuggestions {
  name: string;
  items: ApiMedicineSuggestion[];
}

export interface ApiIngredient {
  id: string;
  name: string;
  strength: string | null;
}

export interface ApiSaleUnit {
  code: string;
  name: string;
  factor: number;
  price: number;
}

export interface ApiMedicineDetail {
  medicine: ApiMedicine;
  ingredients: ApiIngredient[];
  units: ApiSaleUnit[];
}

export interface ApiBranch {
  id: string;
  name: string;
  address: string | null;
  hours: string | null;
}

export type BackendRxType = "DON_BAC_SI" | "PHIEU_DUOC_SI";
export type BackendRxStatus =
  | "DANG_DOC"
  | "CHO_XAC_NHAN"
  | "CHO_DUYET"
  | "DA_DUYET"
  | "TU_CHOI"
  | "KHUYEN_DI_KHAM";

export interface ApiPrescriptionLine {
  id: string;
  /** Null khi AI không đọc được tên. */
  name: string | null;
  medicineId: string | null;
  requestedQuantity: number | null;
  approvedQuantity: number;
  usage: string | null;
  dosePerTime?: string | null;
  timesPerDay?: number | null;
  days?: number | null;
  /** 0–1, null khi dòng nhập tay. */
  confidence?: number | null;
  /** Tọa độ khung chữ trên ảnh, định dạng do dịch vụ đọc đơn quy định. */
  boundingBox?: unknown;
  edited?: boolean;
  needsReview?: boolean;
}

export interface ApiPrescriptionView {
  id: string;
  status: BackendRxStatus;
  type: BackendRxType;
  prescribedDate: string | null;
  version: number;
  reason: string | null;
  hasImage: boolean;
  items: ApiPrescriptionLine[];
}

export interface ApiPrescriptionListEntry {
  id: string;
  type: BackendRxType;
  status: BackendRxStatus;
  createdAt: string;
  version: number;
}

export interface ApiPharmacistQueueEntry {
  id: string;
  createdAt: string;
  type: BackendRxType;
  version: number;
}

export interface ApiPrescriptionDraft {
  version: number;
  prescribedDate: string | null;
  items: {
    /** Mã dòng đã có. Bỏ trống thì backend tạo dòng nhập tay mới. */
    id?: string;
    name: string;
    quantity: number;
    usage: string;
    dosePerTime?: string | null;
    timesPerDay?: number | null;
    days?: number | null;
  }[];
}

export type BackendDecisionStatus = "DA_DUYET" | "TU_CHOI" | "KHUYEN_DI_KHAM";

export interface ApiPrescriptionDecision {
  version: number;
  status: BackendDecisionStatus;
  reason?: string;
  /** Bỏ trường hoặc gửi null thì giữ giá trị cũ. */
  items?: {
    lineId: string;
    medicineId: string | null;
    quantity: number;
    dosePerTime?: string | null;
    timesPerDay?: number | null;
    days?: number | null;
    usage?: string | null;
  }[];
}

export interface ApiDose {
  id: string;
  scheduleId: string;
  lineId: string;
  medicine: string;
  dueAt: string;
  status: "CHO" | "DA_UONG" | "BO_LO";
  takenAt: string | null;
  dosePerTime: string | null;
  usage: string | null;
}

export interface ApiConsultation {
  id: string;
  status: string;
  prescriptionId: string | null;
  createdAt: string;
}

export interface ApiConsultationMessage {
  content: string;
  createdAt: string;
  senderRole?: string;
}

export interface ApiSafetyFlag {
  ingredientId: string;
  ingredient: string;
  allergy: boolean;
  activeMedicines: number;
  reviewedMedicines: number;
}

export interface ApiDoctorPatient {
  id: string;
  name: string;
}

export interface ApiDoctorAdherence {
  taken: number;
  missed: number;
  pending: number;
}

export interface ApiDoctorPatientReport {
  patient: ApiDoctorPatient;
  past30Days: ApiDoctorAdherence;
}

export interface ApiConsultationView {
  consultation: ApiConsultation;
  messages: ApiConsultationMessage[];
}

export interface ApiConsultationPrescriptionDraft {
  items: { medicineId: string; quantity: number; usage: string }[];
}

export type BackendReceipt = "TAI_QUAY" | "GIAO_HANG";
export type BackendPayment = "TAI_QUAY" | "ONLINE";

export interface ApiOrderRequest {
  approvedVersion?: number;
  expectedTotal?: number;
  prescriptionId: string;
  branchId: string;
  receipt: BackendReceipt;
  payment: BackendPayment;
  address?: string;
  items: { lineId: string; quantity: number; unitCode?: string | null }[];
}

export interface ApiOrderLine {
  lineId: string;
  unitCode: string | null;
  unitFactor: number;
  baseQuantity: number;
  quantity: number;
  unitPrice: number;
}

export interface ApiOrderHeader {
  id: string;
  prescriptionId: string;
  branchId: string;
  receipt: BackendReceipt;
  payment: BackendPayment;
  address: string | null;
  status: string;
  total: number;
  createdAt: string;
}

export interface ApiOrderView extends ApiOrderHeader {
  items: ApiOrderLine[];
}

export interface ApiChatSession {
  id: string;
  status: "OPEN" | "HANDOFF_REQUESTED" | "CLOSED";
  version: number;
  consultationId: string | null;
}

export interface ApiIntakeState {
  topic: "general" | "symptom_intake" | "prescription_help" | "medicine_usage" | "cabinet_overlap";
  answers: Record<string, string>;
  turn_count: number;
}

export interface ApiIntakeChoice {
  id: string;
  label: string;
}

export interface ApiIntakeSummary {
  label: string;
  value: string;
}

export interface ApiIntakeTurn {
  outcome: "ASK" | "INFO" | "HANDOFF" | "URGENT_GUIDANCE";
  code: string;
  message: string;
  disclaimer: string;
  choices: ApiIntakeChoice[];
  state: ApiIntakeState;
  summary: ApiIntakeSummary[];
  handoff_recommended: boolean;
  handoff_reason: string | null;
}

export interface ApiChatResult {
  session: ApiChatSession;
  turn: ApiIntakeTurn | null;
}

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const API_BASE = "/api/v1";

function defaultMessageForStatus(status: number): string {
  switch (status) {
    case 400:
      return "Yêu cầu chưa hợp lệ. Vui lòng kiểm tra lại thông tin.";
    case 401:
      return "Phiên đăng nhập không hợp lệ hoặc đã hết hạn.";
    case 403:
      return "Tài khoản không có quyền thực hiện thao tác này.";
    case 404:
      return "Không tìm thấy dữ liệu yêu cầu.";
    case 409:
      return "Dữ liệu đã thay đổi hoặc không đủ điều kiện. Vui lòng tải lại.";
    case 502:
    case 503:
    case 504:
      return "Chưa kết nối được máy chủ. Thử lại sau.";
    default:
      return "Đã có lỗi xảy ra. Vui lòng thử lại sau.";
  }
}

async function parseErrorMessage(res: Response): Promise<string> {
  try {
    const contentType = res.headers.get("content-type") ?? "";
    if (contentType.includes("json")) {
      const body = (await res.json()) as { detail?: unknown; message?: unknown; title?: unknown };
      if (typeof body.detail === "string" && body.detail.trim()) return body.detail;
      if (typeof body.message === "string" && body.message.trim()) return body.message;
      if (typeof body.title === "string" && body.title.trim()) return body.title;
    } else if (res.status >= 500) {
      // Máy chủ luôn báo lỗi bằng JSON; chữ thường là do web không nối được tới máy chủ
      return defaultMessageForStatus(503);
    } else {
      const text = await res.text();
      if (text.trim() && text.length < 300) return text.trim();
    }
  } catch {
    /* Dùng thông báo mặc định theo mã HTTP */
  }
  return defaultMessageForStatus(res.status);
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  token?: string | null;
  json?: unknown;
  body?: BodyInit;
  idempotencyKey?: string;
}

async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const headers = new Headers(opts.headers);
  if (opts.token) {
    headers.set("Authorization", `Bearer ${opts.token}`);
  }
  if (opts.idempotencyKey) {
    headers.set("Idempotency-Key", opts.idempotencyKey);
  }
  let body: BodyInit | undefined = opts.body;
  if (opts.json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(opts.json);
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...opts,
      headers,
      body,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(503, "Chưa kết nối được máy chủ. Thử lại sau.");
  }

  if (!res.ok) {
    throw new ApiError(res.status, await parseErrorMessage(res));
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

// ---------- Health ----------
export async function apiCheckHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/health`, { cache: "no-store" });
    return res.ok;
  } catch {
    return false;
  }
}

// ---------- Auth ----------
export function apiRegister(input: { email: string; password: string; name: string }) {
  return request<ApiActor>("/auth/register", { method: "POST", json: input });
}

export function apiLogin(input: { email: string; password: string }) {
  return request<ApiSessionResponse>("/auth/login", { method: "POST", json: input });
}

export function apiLogout(token: string) {
  return request<void>("/auth/logout", { method: "POST", token });
}

// ---------- Catalog & Branches ----------
export function apiListMedicines(params: { q?: string; prescription?: boolean; page?: number } = {}) {
  const qs = new URLSearchParams();
  if (params.q?.trim()) qs.set("q", params.q.trim());
  if (params.prescription !== undefined) qs.set("prescription", String(params.prescription));
  if (params.page !== undefined) qs.set("page", String(params.page));
  const query = qs.toString();
  return request<ApiMedicinePage>(`/medicines${query ? `?${query}` : ""}`);
}

export function apiGetMedicine(slug: string) {
  return request<ApiMedicineDetail>(`/medicines/${encodeURIComponent(slug)}`);
}

export function apiListBranches() {
  return request<ApiBranch[]>("/branches");
}

// ---------- Customer Prescriptions ----------
export function apiUploadPrescription(token: string, file: File) {
  const form = new FormData();
  form.set("file", file);
  return request<{ id: string; status: BackendRxStatus }>("/me/prescriptions", {
    method: "POST",
    token,
    body: form,
  });
}

export function apiListMyPrescriptions(token: string, page = 0) {
  return request<ApiPrescriptionListEntry[]>(`/me/prescriptions?page=${page}`, { token });
}

export function apiGetMyPrescription(token: string, id: string) {
  return request<ApiPrescriptionView>(`/me/prescriptions/${encodeURIComponent(id)}`, { token });
}

export function apiEditMyPrescription(token: string, id: string, draft: ApiPrescriptionDraft) {
  return request<void>(`/me/prescriptions/${encodeURIComponent(id)}/items`, {
    method: "PUT",
    token,
    json: draft,
  });
}

/** Nhờ AI đọc ảnh đơn. Có thể chờ khoảng 30 giây. */
export function apiReadMyPrescription(token: string, id: string, version: number) {
  return request<{ result: "DA_DOC" | "KHONG_DOC_DUOC"; prescription: ApiPrescriptionView }>(
    `/me/prescriptions/${encodeURIComponent(id)}/read`,
    { token, method: "POST", json: { version } },
  );
}

export function apiConfirmMyPrescription(token: string, id: string, version: number) {
  return request<void>(`/me/prescriptions/${encodeURIComponent(id)}/confirm`, {
    method: "POST",
    token,
    json: { version },
  });
}

export async function apiFetchPrescriptionImage(
  token: string,
  id: string,
  scope: "me" | "pharmacist",
): Promise<Blob> {
  const path =
    scope === "pharmacist"
      ? `/pharmacist/prescriptions/${encodeURIComponent(id)}/image`
      : `/me/prescriptions/${encodeURIComponent(id)}/image`;
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new ApiError(res.status, await parseErrorMessage(res));
  }
  return res.blob();
}

// ---------- Pharmacist Prescriptions ----------
export function apiListPharmacistQueue(token: string) {
  return request<ApiPharmacistQueueEntry[]>("/pharmacist/prescriptions?status=CHO_DUYET", { token });
}

export function apiClaimPharmacistPrescription(token: string, id: string) {
  return request<ApiPrescriptionView>(`/pharmacist/prescriptions/${encodeURIComponent(id)}/claim`, {
    method: "POST",
    token,
  });
}

export function apiDecidePharmacistPrescription(
  token: string,
  id: string,
  decision: ApiPrescriptionDecision,
) {
  return request<void>(`/pharmacist/prescriptions/${encodeURIComponent(id)}/decision`, {
    method: "POST",
    token,
    json: decision,
  });
}

/** Kết quả theo đúng thứ tự tên gửi lên. Tên thuốc nằm trong body, không nằm trong URL. */
export function apiSuggestMedicines(token: string, names: string[]) {
  return request<ApiMedicineSuggestions[]>("/pharmacist/medicine-suggestions", {
    method: "POST",
    token,
    json: { names },
  });
}

export function apiSafetyCheckPharmacistPrescription(
  token: string,
  id: string,
  payload: { version: number; medicineIds: string[] },
) {
  return request<ApiSafetyFlag[]>(
    `/pharmacist/prescriptions/${encodeURIComponent(id)}/safety-check`,
    {
      method: "POST",
      token,
      json: payload,
    },
  );
}

// ---------- Pharmacist Consultations ----------
export function apiListPharmacistConsultations(token: string) {
  return request<ApiConsultation[]>("/pharmacist/consultations", { token });
}

export function apiGetPharmacistConsultation(token: string, id: string) {
  return request<ApiConsultationView>(`/pharmacist/consultations/${encodeURIComponent(id)}`, {
    token,
  });
}

export function apiClaimPharmacistConsultation(token: string, id: string) {
  return request<ApiConsultationView>(`/pharmacist/consultations/${encodeURIComponent(id)}/claim`, {
    method: "POST",
    token,
  });
}

export function apiSendPharmacistConsultationMessage(token: string, id: string, text: string) {
  return request<ApiConsultationMessage>(
    `/pharmacist/consultations/${encodeURIComponent(id)}/messages`,
    {
      method: "POST",
      token,
      json: { text },
    },
  );
}

export function apiClosePharmacistConsultation(token: string, id: string) {
  return request<void>(`/pharmacist/consultations/${encodeURIComponent(id)}/close`, {
    method: "POST",
    token,
  });
}

export function apiIssueConsultationPrescription(
  token: string,
  id: string,
  draft: ApiConsultationPrescriptionDraft,
) {
  return request<{ id: string }>(`/pharmacist/consultations/${encodeURIComponent(id)}/prescription`, {
    method: "POST",
    token,
    json: draft,
  });
}

// ---------- Doctor Sharing & Reports ----------
export function apiListDoctorPatients(token: string) {
  return request<ApiDoctorPatient[]>("/doctor/patients", { token });
}

export function apiGetDoctorPatientReport(token: string, patientId: string) {
  return request<ApiDoctorPatientReport>(
    `/doctor/patients/${encodeURIComponent(patientId)}/report`,
    { token },
  );
}

export function apiAcceptDoctorShare(token: string, patientId: string) {
  return request<void>(`/doctor/shares/${encodeURIComponent(patientId)}/accept`, {
    method: "POST",
    token,
  });
}

// ---------- Orders ----------
export function apiCreateOrder(token: string, idempotencyKey: string, payload: ApiOrderRequest) {
  return request<ApiOrderView>("/me/orders", {
    method: "POST",
    token,
    idempotencyKey,
    json: payload,
  });
}

export function apiListMyOrders(token: string, page = 0) {
  return request<ApiOrderHeader[]>(`/me/orders?page=${page}`, { token });
}

export function apiGetMyOrder(token: string, id: string) {
  return request<ApiOrderView>(`/me/orders/${encodeURIComponent(id)}`, { token });
}

export function apiCancelMyOrder(token: string, id: string) {
  return request<void>(`/me/orders/${encodeURIComponent(id)}/cancel`, {
    method: "POST",
    token,
  });
}

// ---------- AI Chat ----------
export function apiCreateChatSession(token: string) {
  return request<ApiChatSession>("/chat/sessions", { method: "POST", token });
}

export function apiGetChatSession(token: string, id: string) {
  return request<ApiChatResult>(`/chat/sessions/${encodeURIComponent(id)}`, { token });
}

export function apiSendChatMessage(
  token: string,
  id: string,
  payload: { version: number; message?: string; choiceId?: string | null },
) {
  return request<ApiChatResult>(`/chat/sessions/${encodeURIComponent(id)}/messages`, {
    method: "POST",
    token,
    json: {
      version: payload.version,
      message: payload.message ?? "",
      choiceId: payload.choiceId ?? null,
    },
  });
}

export function apiHandoffChatSession(
  token: string,
  id: string,
  payload: { version: number; consent: boolean },
) {
  return request<ApiChatSession>(`/chat/sessions/${encodeURIComponent(id)}/handoff`, {
    method: "POST",
    token,
    json: payload,
  });
}

// ---------- Pharmacist Branch Operations (V10) ----------
export interface ApiBranchCustomer {
  id: string;
  name: string;
  maskedPhone: string;
}

export interface ApiBranchPastOrder {
  id: string;
  createdAt: string;
  status: string;
  total: number;
  products: string[];
}

export interface ApiBranchCustomerLookup {
  customer: ApiBranchCustomer;
  orders: ApiBranchPastOrder[];
}

export interface ApiCounterPayment {
  cash: number;
  transfer: number;
  transferReference?: string | null;
}

export interface ApiCounterReceipt {
  id: string;
  orderId: string;
  cash: number;
  transfer: number;
  transferReference: string | null;
  collectedAt: string;
}

export interface ApiShiftTotals {
  cash: number;
  transfer: number;
  total: number;
  receipts: number;
}

export interface ApiShiftEntry {
  id: string;
  orderId: string;
  cash: number;
  transfer: number;
  collectedAt: string;
}

export interface ApiShiftSummary {
  branchId: string;
  from: string;
  to: string;
  totals: ApiShiftTotals;
  entries: ApiShiftEntry[];
}

export interface ApiAssistedOrderItem {
  lineId: string;
  quantity: number;
  unitCode?: string | null;
}

export interface ApiAssistedOrderDraft {
  customerId: string;
  prescriptionId: string;
  approvedVersion: number;
  items: ApiAssistedOrderItem[];
}

export interface ApiAssistedOrderProposal {
  id: string;
  branchId: string;
  prescriptionId: string;
  approvedVersion: number;
  quotedTotal: number;
  pickupOnly: boolean;
  status: string;
  orderId: string | null;
  createdAt: string;
  items: ApiAssistedOrderItem[];
}

export interface ApiInvoice {
  id: string;
  orderId: string;
  status: "PENDING" | "RETRYABLE" | "ISSUED" | string;
  invoiceNumber: string | null;
  issuedAt: string | null;
}

export type ApiTransferState = "DRAFT" | "IN_TRANSIT" | "RECEIVED" | "CANCELLED";

export interface ApiTransferDraft {
  destination: string;
  sourceLot: string;
  quantity: number;
}

export interface ApiTransferTransition {
  target: ApiTransferState;
  receivedQuantity?: number | null;
}

export interface ApiTransfer {
  id: string;
  source: string;
  destination: string;
  sourceLot: string;
  medicineId: string;
  batch: string;
  expiresOn: string;
  quantity: number;
  status: ApiTransferState;
  createdAt: string;
  dispatchedAt: string | null;
  receivedAt: string | null;
}

export function apiLookupBranchCustomer(token: string, branchId: string, phone: string) {
  return request<ApiBranchCustomerLookup>(
    `/pharmacist/branches/${encodeURIComponent(branchId)}/customers/lookup`,
    { method: "POST", token, json: { phone } },
  );
}

export function apiRecordBranchReceipt(
  token: string,
  branchId: string,
  orderId: string,
  payment: ApiCounterPayment,
) {
  return request<ApiCounterReceipt>(
    `/pharmacist/branches/${encodeURIComponent(branchId)}/orders/${encodeURIComponent(orderId)}/receipt`,
    { method: "PUT", token, json: payment },
  );
}

export function apiGetBranchShiftSummary(
  token: string,
  branchId: string,
  params: { from: string; to: string; page?: number },
) {
  const qs = new URLSearchParams({
    from: params.from,
    to: params.to,
    page: String(params.page ?? 0),
  });
  return request<ApiShiftSummary>(
    `/pharmacist/branches/${encodeURIComponent(branchId)}/shift-summary?${qs.toString()}`,
    { token },
  );
}

export function apiCreateBranchAssistedOrder(
  token: string,
  branchId: string,
  idempotencyKey: string,
  draft: ApiAssistedOrderDraft,
) {
  return request<ApiAssistedOrderProposal>(
    `/pharmacist/branches/${encodeURIComponent(branchId)}/assisted-orders`,
    { method: "POST", token, idempotencyKey, json: draft },
  );
}

export function apiIssueBranchInvoice(token: string, branchId: string, orderId: string) {
  return request<ApiInvoice>(
    `/pharmacist/branches/${encodeURIComponent(branchId)}/orders/${encodeURIComponent(orderId)}/invoice`,
    { method: "POST", token },
  );
}

export function apiGetBranchInvoice(token: string, branchId: string, orderId: string) {
  return request<ApiInvoice>(
    `/pharmacist/branches/${encodeURIComponent(branchId)}/orders/${encodeURIComponent(orderId)}/invoice`,
    { token },
  );
}

export async function apiDownloadBranchInvoicePdf(
  token: string,
  branchId: string,
  orderId: string,
): Promise<Blob> {
  const path = `/pharmacist/branches/${encodeURIComponent(branchId)}/orders/${encodeURIComponent(orderId)}/invoice/pdf`;
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new ApiError(res.status, await parseErrorMessage(res));
  }
  return res.blob();
}

export function apiListBranchTransfers(token: string, branchId: string, page = 0) {
  return request<ApiTransfer[]>(
    `/pharmacist/branches/${encodeURIComponent(branchId)}/transfers?page=${page}`,
    { token },
  );
}

export function apiCreateBranchTransfer(
  token: string,
  branchId: string,
  idempotencyKey: string,
  draft: ApiTransferDraft,
) {
  return request<ApiTransfer>(
    `/pharmacist/branches/${encodeURIComponent(branchId)}/transfers`,
    { method: "POST", token, idempotencyKey, json: draft },
  );
}

export function apiTransitionBranchTransfer(
  token: string,
  branchId: string,
  transferId: string,
  input: ApiTransferTransition,
) {
  return request<ApiTransfer>(
    `/pharmacist/branches/${encodeURIComponent(branchId)}/transfers/${encodeURIComponent(transferId)}/status`,
    { method: "PUT", token, json: input },
  );
}

export interface ApiProfileEdit {
  name: string;
  zone: string;
  allergyNote: string | null;
  conditions: string | null;
}

export interface ApiProfile extends ApiProfileEdit {
  email: string;
}

export interface ApiAllergy {
  ingredientId: string;
  ingredient: string;
  note: string | null;
}

export interface ApiDashboard {
  nextDose: { id: string; medicine: string; dueAt: string } | null;
  pendingPrescriptions: number;
  activeOrders: number;
  cabinetItems: number;
}

export interface ApiCabinetEdit {
  remaining: number;
  expiresOn: string | null;
  status: "DANG_DUNG" | "DU_TRU" | "DA_HET";
}

export interface ApiCabinetEntry extends ApiCabinetEdit {
  id: string;
  medicineId: string;
  name: string;
}

export interface ApiCabinet {
  items: ApiCabinetEntry[];
  overlaps: { ingredientId: string; ingredient: string; medicines: number }[];
}

export interface ApiShare {
  doctorId: string;
  name: string;
  status: string;
  consentedAt: string | null;
  revokedAt: string | null;
}

export interface ApiAdminUser {
  id: string;
  name: string;
  email: string;
  role: BackendRole;
  verified: boolean;
  locked: boolean;
}

export type ApiMedicineEdit = Omit<ApiMedicine, "id">;

export const apiGetProfile = (token: string) => request<ApiProfile>("/me/profile", { token });
export const apiEditProfile = (token: string, json: ApiProfileEdit) =>
  request<ApiProfile>("/me/profile", { token, method: "PUT", json });
export const apiListAllergies = (token: string) => request<ApiAllergy[]>("/me/allergies", { token });
export const apiSetAllergy = (token: string, id: string, note: string) =>
  request<void>(`/me/allergies/${encodeURIComponent(id)}`, { token, method: "PUT", json: { note } });
export const apiRemoveAllergy = (token: string, id: string) =>
  request<void>(`/me/allergies/${encodeURIComponent(id)}`, { token, method: "DELETE" });

export const apiGetDashboard = (token: string) => request<ApiDashboard>("/me/dashboard", { token });
export const apiGetCabinet = (token: string) => request<ApiCabinet>("/me/cabinet", { token });
export const apiAddCabinetEntry = (token: string, json: ApiCabinetEdit & { medicineId: string }) =>
  request<{ id: string }>("/me/cabinet", { token, method: "POST", json });
export const apiEditCabinetEntry = (token: string, id: string, json: ApiCabinetEdit) =>
  request<void>(`/me/cabinet/${encodeURIComponent(id)}`, { token, method: "PUT", json });
export const apiRemoveCabinetEntry = (token: string, id: string) =>
  request<void>(`/me/cabinet/${encodeURIComponent(id)}`, { token, method: "DELETE" });

export const apiListDoses = (token: string, from: string, to: string) =>
  request<ApiDose[]>(`/me/doses?${new URLSearchParams({ from, to })}`, { token });
export const apiTakeDose = (token: string, id: string) =>
  request<ApiDose>(`/me/doses/${encodeURIComponent(id)}/taken`, { token, method: "POST" });
export const apiCreateSchedule = (token: string, id: string, json: {
  lineId: string; start: string; days: number; times: string[];
}) => request<{ id: string }>(`/me/prescriptions/${encodeURIComponent(id)}/schedule`, {
  token, method: "POST", json,
});

export const apiListShares = (token: string) => request<ApiShare[]>("/me/shares", { token });
export const apiInviteDoctor = (token: string, doctorId: string) =>
  request<void>("/me/shares", { token, method: "POST", json: { doctorId } });
export const apiRevokeDoctor = (token: string, doctorId: string) =>
  request<void>(`/me/shares/${encodeURIComponent(doctorId)}`, { token, method: "DELETE" });

export const apiListConsultations = (token: string, page = 0) =>
  request<ApiConsultation[]>(`/me/consultations?page=${page}`, { token });
export const apiOpenConsultation = (token: string, text: string) =>
  request<ApiConsultationView>("/me/consultations", { token, method: "POST", json: { text } });
export const apiGetConsultation = (token: string, id: string) =>
  request<ApiConsultationView>(`/me/consultations/${encodeURIComponent(id)}`, { token });
export const apiSendConsultationMessage = (token: string, id: string, text: string) =>
  request<ApiConsultationMessage>(`/me/consultations/${encodeURIComponent(id)}/messages`, {
    token, method: "POST", json: { text },
  });

export const apiListAdminUsers = (token: string, page = 0) =>
  request<ApiAdminUser[]>(`/admin/users?page=${page}`, { token });
export const apiLockAdminUser = (token: string, id: string, locked: boolean) =>
  request<void>(`/admin/users/${encodeURIComponent(id)}/lock`, { token, method: "PUT", json: { locked } });
export const apiSaveMedicine = (token: string, json: ApiMedicineEdit, id?: string) =>
  id ? request<void>(`/admin/medicines/${encodeURIComponent(id)}`, { token, method: "PUT", json })
     : request<{ id: string }>("/admin/medicines", { token, method: "POST", json });

export interface ApiCartGroupKey {
  prescriptionId: string;
  approvedVersion: number;
  branchId: string;
  receipt: BackendReceipt;
  payment: BackendPayment;
}

export interface ApiCartLine extends ApiCartGroupKey {
  lineId: string;
  medicineId: string;
  name: string;
  quantity: number;
  unitCode: string | null;
  unitFactor: number;
  unitPrice: number | null;
  eligible: boolean;
}

export interface ApiCartOffer {
  prescriptionId: string;
  approvedVersion: number;
  lineId: string;
  medicineId: string;
  name: string;
  remainingBaseQuantity: number;
}

export interface ApiCartGroup {
  key: ApiCartGroupKey;
  lines: ApiCartLine[];
  total: number;
}

export interface ApiCart {
  checkoutGroups: ApiCartGroup[];
  pendingPrescriptions: { prescriptionId: string; version: number; status: BackendRxStatus }[];
  assistedOffers: ApiCartOffer[];
}

export const apiGetCart = (token: string) => request<ApiCart>("/me/cart", { token });
export const apiSelectCartLine = (token: string, id: string, json: ApiCartGroupKey & {
  quantity: number; unitCode?: string | null;
}) => request<void>(`/me/cart/items/${encodeURIComponent(id)}`, { token, method: "PUT", json });
export const apiRemoveCartLine = (token: string, id: string) =>
  request<void>(`/me/cart/items/${encodeURIComponent(id)}`, { token, method: "DELETE" });

export const apiListAssistedOrders = (token: string, page = 0) =>
  request<ApiAssistedOrderProposal[]>(`/me/assisted-orders?page=${page}`, { token });
export const apiAcceptAssistedOrder = (token: string, id: string, json: {
  receipt: BackendReceipt; payment: BackendPayment; address?: string;
}) => request<ApiOrderView>(`/me/assisted-orders/${encodeURIComponent(id)}/accept`, {
  token, method: "POST", json,
});

export function apiErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Không thể thực hiện yêu cầu. Vui lòng thử lại.";
}
export const apiListOtcOptions = (token: string, medicineId: string) =>
  request<ApiCartOffer[]>(`/me/cart/options/${encodeURIComponent(medicineId)}`, { token });

export interface ApiOrderQuote { total: number; pickupOnly: boolean; }

export const apiQuoteOrder = (token: string, json: Pick<ApiOrderRequest, "prescriptionId" | "branchId" | "receipt" | "payment" | "items"> & {
  approvedVersion: number;
}) => request<ApiOrderQuote>("/me/orders/quote", { token, method: "POST", json });
export interface ApiAddressDraft { recipient: string; phone: string; address: string; }
export interface ApiAddress extends ApiAddressDraft { id: string; }
export interface ApiAppointmentDraft { place: string; note: string; date: string; }
export interface ApiAppointment extends ApiAppointmentDraft { id: string; }

export const apiListAddresses = (token: string) => request<ApiAddress[]>("/me/addresses", { token });
export const apiSaveAddress = (token: string, json: ApiAddressDraft, id?: string) =>
  request<ApiAddress>(id ? `/me/addresses/${encodeURIComponent(id)}` : "/me/addresses", { token, json, method: id ? "PUT" : "POST" });
export const apiRemoveAddress = (token: string, id: string) =>
  request<void>(`/me/addresses/${encodeURIComponent(id)}`, { token, method: "DELETE" });

export const apiListAppointments = (token: string) => request<ApiAppointment[]>("/me/appointments", { token });
export const apiAddAppointment = (token: string, json: ApiAppointmentDraft) =>
  request<ApiAppointment>("/me/appointments", { token, json, method: "POST" });
export const apiRemoveAppointment = (token: string, id: string) =>
  request<void>(`/me/appointments/${encodeURIComponent(id)}`, { token, method: "DELETE" });
