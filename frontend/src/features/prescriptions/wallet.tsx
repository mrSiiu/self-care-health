"use client";

import { useStore } from "@/store";
import { ApiWallet } from "./api-wallet";

export function Wallet() {
  const { apiToken } = useStore();
  return apiToken ? <ApiWallet key={apiToken} token={apiToken} /> : null;
}
