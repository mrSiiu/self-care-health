"use client";

import { useStore } from "@/store";
import { ApiSendPrescription } from "./api-send-prescription";

export function SendPrescription() {
  const { apiToken } = useStore();
  return apiToken ? <ApiSendPrescription key={apiToken} token={apiToken} /> : null;
}
