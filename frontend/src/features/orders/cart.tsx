"use client";

import { useStore } from "@/store";
import { ApiCheckout } from "@/features/orders/api-checkout";

export function Cart({ initialPrescriptionId = "" }: { initialPrescriptionId?: string } = {}) {
  const { apiToken } = useStore();
  return apiToken ? <ApiCheckout key={apiToken} token={apiToken} initialPrescriptionId={initialPrescriptionId} /> : null;
}
