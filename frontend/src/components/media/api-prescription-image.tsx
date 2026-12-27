"use client";

import { useEffect, useState } from "react";
import { apiFetchPrescriptionImage } from "@/lib/api-client";
import { cx } from "@/lib/utils";

/**
 * Hiển thị ảnh đơn thuốc riêng tư qua Authorization header + blob URL tạm thời.
 * Không bao giờ đưa token vào URL của thẻ <img>.
 */
export function ApiPrescriptionImage({
  token,
  prescriptionId,
  scope,
  alt,
  className,
}: {
  token: string;
  prescriptionId: string;
  scope: "me" | "pharmacist";
  alt: string;
  className?: string;
}) {
  const [state, setState] = useState<{ url: string | null; error: string | null; key: string }>({
    url: null,
    error: null,
    key: "",
  });
  const key = `${scope}:${prescriptionId}`;

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    apiFetchPrescriptionImage(token, prescriptionId, scope)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setState({ url: objectUrl, error: null, key });
      })
      .catch((err: unknown) => {
        if (!active) return;
        setState({
          url: null,
          error: err instanceof Error ? err.message : "Không tải được ảnh đơn thuốc.",
          key,
        });
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [token, prescriptionId, scope, key]);

  const loading = state.key !== key;
  const src = state.key === key ? state.url : null;
  const error = state.key === key ? state.error : null;

  if (error) {
    return (
      <div
        className={cx(
          "grid place-items-center rounded-field border border-pe-border bg-pe-surface p-4 text-center text-sm text-pe-danger",
          className,
        )}
      >
        {error}
      </div>
    );
  }

  if (loading || !src) {
    return (
      <div
        className={cx(
          "grid place-items-center rounded-field border border-pe-border bg-pe-surface p-4 text-sm text-pe-muted",
          className,
        )}
      >
        Đang tải ảnh đơn thuốc...
      </div>
    );
  }

  return (
    // Blob URL cục bộ được tạo từ fetch có xác thực, không qua next/image optimizer
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={cx("w-full rounded-field border border-pe-border bg-pe-surface object-contain", className)}
    />
  );
}
