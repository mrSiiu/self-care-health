"use client";

import { useStore } from "@/store";
import { ApiPharmacistWorkspace } from "./api-pharmacist-workspace";

export function PharmacistQueue() {
  const { apiToken } = useStore();
  return apiToken ? <ApiPharmacistWorkspace key={apiToken} token={apiToken} /> : null;
}
