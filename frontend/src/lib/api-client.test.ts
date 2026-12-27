import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  apiCreateOrder,
  apiHandoffChatSession,
  apiListMedicines,
  apiUploadPrescription,
} from "./api-client";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("api-client", () => {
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
});
