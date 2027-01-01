"use client";

import { Card, Notice } from "@/components/ui";

export function ResourceStatus({
  loading,
  error,
  reload,
}: {
  loading?: boolean;
  error?: string;
  reload?: () => void;
}) {
  if (loading)
    return (
      <Card>
        <p role="status">Đang tải dữ liệu…</p>
      </Card>
    );
  if (!error) return null;
  return (
    <Notice tone="danger" title="Không thể tải dữ liệu">
      <span role="alert">{error}</span>
      {reload && (
        <button className="btn btn-outline ml-3" onClick={reload}>
          Thử lại
        </button>
      )}
    </Notice>
  );
}
