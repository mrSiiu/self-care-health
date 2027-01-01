"use client";

import { useStore } from "@/store";
import { ApiOrders } from "./api-orders";

export function Orders() {
  const { apiToken } = useStore();
  return apiToken ? <ApiOrders key={apiToken} token={apiToken} /> : null;
}
