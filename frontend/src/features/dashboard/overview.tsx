"use client";

import Link from "next/link";
import { useCallback } from "react";
import { ResourceStatus } from "@/components/layout/resource-status";
import { Card, PageHeader } from "@/components/ui";
import { apiGetDashboard } from "@/lib/api-client";
import { useApiResource } from "@/lib/use-api-resource";
import { useStore } from "@/store";

export function Overview() {
  const { apiToken } = useStore();
  const load = useCallback(() => apiGetDashboard(apiToken!), [apiToken]);
  const dashboard = useApiResource(apiToken ? load : null);
  if (!dashboard.data) return <ResourceStatus {...dashboard} />;

  const { nextDose, pendingPrescriptions, activeOrders, cabinetItems } = dashboard.data;
  return (
    <>
      <PageHeader title="Tổng quan" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <Link className="link" href="/reminders">
            Liều tiếp theo
          </Link>
          <p>
            {nextDose
              ? `${nextDose.medicine} · ${new Date(nextDose.dueAt).toLocaleString("vi-VN")}`
              : "Chưa có liều sắp tới"}
          </p>
        </Card>
        <Card>
          <Link className="link" href="/prescriptions">
            Đơn thuốc đang xử lý
          </Link>
          <p>{pendingPrescriptions}</p>
        </Card>
        <Card>
          <Link className="link" href="/orders">
            Đơn đặt đang mở
          </Link>
          <p>{activeOrders}</p>
        </Card>
        <Card>
          <Link className="link" href="/cabinet">
            Mục tủ thuốc đang dùng
          </Link>
          <p>{cabinetItems}</p>
        </Card>
      </div>
    </>
  );
}
