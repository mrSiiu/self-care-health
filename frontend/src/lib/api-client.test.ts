import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  apiAcceptDoctorShare,
  apiClosePharmacistConsultation,
  apiCreateBranchAssistedOrder,
  apiCreateBranchTransfer,
  apiCreateOrder,
  apiGetBranchInvoice,
  apiGetBranchShiftSummary,
  apiGetDoctorPatientReport,
  apiHandoffChatSession,
  apiIssueBranchInvoice,
  apiListDoctorPatients,
  apiListMedicines,
  apiLogin,
  apiLookupBranchCustomer,
  apiReadMyPrescription,
  apiRecordBranchReceipt,
  apiSafetyCheckPharmacistPrescription,
  apiSendPharmacistConsultationMessage,
  apiSuggestMedicines,
  apiTransitionBranchTransfer,
  apiUploadPrescription,
} from "./api-client";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("api-client", () => {
  it("gọi API đọc đơn với phiên bản hiện tại, không đưa token vào URL", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ result: "KHONG_DOC_DUOC", prescription: { id: "rx-1", items: [] } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    globalThis.fetch = mockFetch;

    const reading = await apiReadMyPrescription("tok-abc", "rx-1", 0);

    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/v1/me/prescriptions/rx-1/read");
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ version: 0 }));
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer tok-abc");
    expect(reading.result).toBe("KHONG_DOC_DUOC");
  });

  it("gửi tên thuốc cần gợi ý trong body, không đưa vào URL", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify([{ name: "Thuốc giả A 5mg", items: [] }]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    globalThis.fetch = mockFetch;

    await apiSuggestMedicines("tok-ds", ["Thuốc giả A 5mg"]);

    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/v1/pharmacist/medicine-suggestions");
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ names: ["Thuốc giả A 5mg"] }));
  });

  it("gửi Authorization Bearer và Idempotency-Key khi đặt đơn", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          id: "ord-1",
          prescriptionId: "rx-1",
          branchId: "br-1",
          receipt: "TAI_QUAY",
          payment: "TAI_QUAY",
          address: null,
          status: "MOI",
          total: 50000,
          createdAt: "2026-12-27T10:00:00Z",
          items: [{ lineId: "l-1", quantity: 1, unitPrice: 50000 }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    globalThis.fetch = mockFetch;

    await apiCreateOrder("tok-abc", "idem-123", {
      prescriptionId: "rx-1",
      branchId: "br-1",
      receipt: "TAI_QUAY",
      payment: "TAI_QUAY",
      items: [{ lineId: "l-1", quantity: 1 }],
    });

    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/v1/me/orders");
    const headers = new Headers(init.headers);
    expect(headers.get("Authorization")).toBe("Bearer tok-abc");
    expect(headers.get("Idempotency-Key")).toBe("idem-123");
    expect(headers.get("Content-Type")).toBe("application/json");
  });

  it("báo mất kết nối bằng tiếng Việt khi web không nối được tới máy chủ", async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(new Response("Internal Server Error", { status: 500 }));
    await expect(apiLogin({ email: "a@example.test", password: "12345678" })).rejects.toThrow(
      "Chưa kết nối được máy chủ. Thử lại sau.",
    );
  });

  it("đọc ProblemDetail.detail khi backend trả 409 hoặc 401", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: "Đơn đã thay đổi phiên bản." }), {
        status: 409,
        headers: { "Content-Type": "application/problem+json" },
      }),
    );

    await expect(apiListMedicines({ q: "para" })).rejects.toMatchObject({
      name: "ApiError",
      status: 409,
      message: "Đơn đã thay đổi phiên bản.",
    });

    try {
      await apiListMedicines();
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
    }
  });

  it("tải ảnh đơn bằng multipart FormData trường file và không tự gán Content-Type", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: "rx-2", status: "CHO_XAC_NHAN" }), {
        status: 202,
        headers: { "Content-Type": "application/json" },
      }),
    );
    globalThis.fetch = mockFetch;

    const file = new File(["fake-png"], "don.png", { type: "image/png" });
    const res = await apiUploadPrescription("tok-xyz", file);
    expect(res).toEqual({ id: "rx-2", status: "CHO_XAC_NHAN" });

    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    const headers = new Headers(init.headers);
    expect(headers.get("Authorization")).toBe("Bearer tok-xyz");
    expect(headers.get("Content-Type")).toBeNull();
    expect(init.body).toBeInstanceOf(FormData);
    expect((init.body as FormData).get("file")).toBe(file);
  });

  it("gửi đúng payload consent=true khi chuyển tóm tắt chat", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          id: "chat-1",
          status: "HANDOFF_REQUESTED",
          version: 3,
          consultationId: "tv-1",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    globalThis.fetch = mockFetch;

    await apiHandoffChatSession("tok-1", "chat-1", { version: 2, consent: true });
    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(init.body as string)).toEqual({ version: 2, consent: true });
  });

  it("gọi đúng endpoint đối chiếu an toàn đơn thuốc cho dược sĩ", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify([
          {
            ingredientId: "ing-1",
            ingredient: "Paracetamol",
            allergy: true,
            activeMedicines: 1,
            reviewedMedicines: 2,
          },
        ]),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    globalThis.fetch = mockFetch;

    const flags = await apiSafetyCheckPharmacistPrescription("tok-p", "rx-9", {
      version: 3,
      medicineIds: ["med-1", "med-2"],
    });
    expect(flags).toHaveLength(1);
    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/v1/pharmacist/prescriptions/rx-9/safety-check");
    expect(init.method).toBe("POST");
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer tok-p");
    expect(JSON.parse(init.body as string)).toEqual({ version: 3, medicineIds: ["med-1", "med-2"] });
  });

  it("gửi tin nhắn và đóng phiên tư vấn của dược sĩ", async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            content: "Bạn uống sau ăn nhé.",
            createdAt: "2026-12-29T07:00:00Z",
            senderRole: "DUOC_SI",
          }),
          { status: 201, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    globalThis.fetch = mockFetch;

    await apiSendPharmacistConsultationMessage("tok-p", "cs-1", "Bạn uống sau ăn nhé.");
    await apiClosePharmacistConsultation("tok-p", "cs-1");

    const [msgUrl, msgInit] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(msgUrl).toBe("/api/v1/pharmacist/consultations/cs-1/messages");
    expect(msgInit.method).toBe("POST");
    expect(new Headers(msgInit.headers).get("Authorization")).toBe("Bearer tok-p");
    expect(JSON.parse(msgInit.body as string)).toEqual({ text: "Bạn uống sau ăn nhé." });

    const [closeUrl, closeInit] = mockFetch.mock.calls[1] as [string, RequestInit];
    expect(closeUrl).toBe("/api/v1/pharmacist/consultations/cs-1/close");
    expect(closeInit.method).toBe("POST");
    expect(new Headers(closeInit.headers).get("Authorization")).toBe("Bearer tok-p");
  });

  it("gọi đúng các endpoint chia sẻ và báo cáo tuân thủ cho bác sĩ", async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ id: "pt-1", name: "Nguyễn Văn A" }]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            patient: { id: "pt-1", name: "Nguyễn Văn A" },
            past30Days: { taken: 20, missed: 2, pending: 4 },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    globalThis.fetch = mockFetch;

    await apiListDoctorPatients("tok-d");
    await apiGetDoctorPatientReport("tok-d", "pt-1");
    await apiAcceptDoctorShare("tok-d", "pt-2");

    const [listUrl, listInit] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(listUrl).toBe("/api/v1/doctor/patients");
    expect(new Headers(listInit.headers).get("Authorization")).toBe("Bearer tok-d");

    const [repUrl, repInit] = mockFetch.mock.calls[1] as [string, RequestInit];
    expect(repUrl).toBe("/api/v1/doctor/patients/pt-1/report");
    expect(new Headers(repInit.headers).get("Authorization")).toBe("Bearer tok-d");

    const [accUrl, accInit] = mockFetch.mock.calls[2] as [string, RequestInit];
    expect(accUrl).toBe("/api/v1/doctor/shares/pt-2/accept");
    expect(accInit.method).toBe("POST");
    expect(new Headers(accInit.headers).get("Authorization")).toBe("Bearer tok-d");
  });

  it("gọi đúng các endpoint vận hành chi nhánh (V10) cho dược sĩ", async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            customer: { id: "c-1", name: "An", maskedPhone: "+84***001" },
            orders: [],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "rc-1",
            orderId: "ord-1",
            cash: 50000,
            transfer: 20000,
            transferReference: "TX-123",
            collectedAt: "2026-12-29T08:00:00Z",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            branchId: "br-1",
            from: "2026-12-29T00:00:00Z",
            to: "2026-12-29T23:59:59Z",
            totals: { cash: 50000, transfer: 20000, total: 70000, receipts: 1 },
            entries: [],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "tr-1",
            source: "br-1",
            destination: "br-2",
            sourceLot: "lot-1",
            medicineId: "m-1",
            batch: "B01",
            expiresOn: "2027-06-01",
            quantity: 5,
            status: "DRAFT",
            createdAt: "2026-12-29T08:00:00Z",
            dispatchedAt: null,
            receivedAt: null,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "tr-1",
            source: "br-1",
            destination: "br-2",
            sourceLot: "lot-1",
            medicineId: "m-1",
            batch: "B01",
            expiresOn: "2027-06-01",
            quantity: 5,
            status: "RECEIVED",
            createdAt: "2026-12-29T08:00:00Z",
            dispatchedAt: "2026-12-29T08:10:00Z",
            receivedAt: "2026-12-29T08:20:00Z",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "prop-1",
            branchId: "br-1",
            prescriptionId: "rx-1",
            approvedVersion: 2,
            quotedTotal: 50000,
            pickupOnly: true,
            status: "AVAILABLE",
            orderId: null,
            createdAt: "2026-12-29T08:00:00Z",
            items: [{ lineId: "l-1", quantity: 1 }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "inv-1",
            orderId: "ord-1",
            status: "PENDING",
            invoiceNumber: null,
            issuedAt: null,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "inv-1",
            orderId: "ord-1",
            status: "ISSUED",
            invoiceNumber: "HD-001",
            issuedAt: "2026-12-29T08:30:00Z",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );
    globalThis.fetch = mockFetch;

    await apiLookupBranchCustomer("tok-s", "br-1", "+84901234567");
    await apiRecordBranchReceipt("tok-s", "br-1", "ord-1", {
      cash: 50000,
      transfer: 20000,
      transferReference: "TX-123",
    });
    await apiGetBranchShiftSummary("tok-s", "br-1", {
      from: "2026-12-29T00:00:00Z",
      to: "2026-12-29T23:59:59Z",
    });
    await apiCreateBranchTransfer("tok-s", "br-1", "idem-tr", {
      destination: "br-2",
      sourceLot: "lot-1",
      quantity: 5,
    });
    await apiTransitionBranchTransfer("tok-s", "br-2", "tr-1", {
      target: "RECEIVED",
      receivedQuantity: 5,
    });
    await apiCreateBranchAssistedOrder("tok-s", "br-1", "idem-as", {
      customerId: "c-1",
      prescriptionId: "rx-1",
      approvedVersion: 2,
      items: [{ lineId: "l-1", quantity: 1 }],
    });
    await apiIssueBranchInvoice("tok-s", "br-1", "ord-1");
    await apiGetBranchInvoice("tok-s", "br-1", "ord-1");

    const [lookupUrl, lookupInit] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(lookupUrl).toBe("/api/v1/pharmacist/branches/br-1/customers/lookup");
    expect(lookupInit.method).toBe("POST");
    expect(JSON.parse(lookupInit.body as string)).toEqual({ phone: "+84901234567" });

    const [recUrl, recInit] = mockFetch.mock.calls[1] as [string, RequestInit];
    expect(recUrl).toBe("/api/v1/pharmacist/branches/br-1/orders/ord-1/receipt");
    expect(recInit.method).toBe("PUT");

    const [shiftUrl] = mockFetch.mock.calls[2] as [string, RequestInit];
    expect(shiftUrl).toContain("/api/v1/pharmacist/branches/br-1/shift-summary?");

    const [trCreateUrl, trCreateInit] = mockFetch.mock.calls[3] as [string, RequestInit];
    expect(trCreateUrl).toBe("/api/v1/pharmacist/branches/br-1/transfers");
    expect(new Headers(trCreateInit.headers).get("Idempotency-Key")).toBe("idem-tr");

    const [trPutUrl, trPutInit] = mockFetch.mock.calls[4] as [string, RequestInit];
    expect(trPutUrl).toBe("/api/v1/pharmacist/branches/br-2/transfers/tr-1/status");
    expect(trPutInit.method).toBe("PUT");

    const [asUrl, asInit] = mockFetch.mock.calls[5] as [string, RequestInit];
    expect(asUrl).toBe("/api/v1/pharmacist/branches/br-1/assisted-orders");
    expect(new Headers(asInit.headers).get("Idempotency-Key")).toBe("idem-as");

    const [invPostUrl, invPostInit] = mockFetch.mock.calls[6] as [string, RequestInit];
    expect(invPostUrl).toBe("/api/v1/pharmacist/branches/br-1/orders/ord-1/invoice");
    expect(invPostInit.method).toBe("POST");

    const [invGetUrl] = mockFetch.mock.calls[7] as [string, RequestInit];
    expect(invGetUrl).toBe("/api/v1/pharmacist/branches/br-1/orders/ord-1/invoice");
  });
});
