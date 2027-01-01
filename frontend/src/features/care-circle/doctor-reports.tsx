"use client";

import { useStore } from "@/store";
import { ApiDoctorWorkspace } from "./api-doctor-workspace";

export function DoctorReports() {
  const { apiToken } = useStore();
  return apiToken ? <ApiDoctorWorkspace key={apiToken} token={apiToken} /> : null;
}
