"use client";

import { useCallback, useState } from "react";
import { ResourceStatus } from "@/components/layout/resource-status";
import { Card, PageHeader } from "@/components/ui";
import { apiErrorMessage, apiListAdminUsers, apiLockAdminUser } from "@/lib/api-client";
import { useApiResource } from "@/lib/use-api-resource";
import { mapBackendRole, useStore } from "@/store";
import { ROLES } from "@/config/nav";

export function AdminAccounts() {
  const { apiToken, account } = useStore();
  return apiToken && account ? <Accounts key={apiToken} token={apiToken} ownId={account.id} /> : null;
}

function Accounts({ token, ownId }: { token: string; ownId: string }) {
  const [page, setPage] = useState(0);
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const load = useCallback(() => apiListAdminUsers(token, page), [token, page]);
  const users = useApiResource(load);

  async function setLocked(id: string, locked: boolean) {
    setPending(id);
    setError("");
    try {
      await apiLockAdminUser(token, id, locked);
      users.reload();
    } catch (failure) {
      setError(apiErrorMessage(failure));
    } finally {
      setPending("");
    }
  }
  return (
    <>
      <PageHeader title="Quản lý tài khoản" />
      <ResourceStatus {...users} />
      {error && (
        <p role="alert" className="text-pe-danger">
          {error}
        </p>
      )}
      {users.data?.length === 0 && <p>Không có tài khoản ở trang này.</p>}
      <div className="grid gap-3">
        {users.data?.map((user) => (
          <Card key={user.id} className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <strong>{user.name}</strong>
              <p>{user.email}</p>
              <p>
                {ROLES[mapBackendRole(user.role)].label} · {user.locked ? "Đã khóa" : "Hoạt động"}
              </p>
            </div>
            {user.id !== ownId && (
              <button
                className="btn btn-outline"
                disabled={!!pending}
                onClick={() => void setLocked(user.id, !user.locked)}
              >
                {user.locked ? "Mở khóa" : "Khóa tài khoản"}
              </button>
            )}
          </Card>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button
          className="btn btn-outline"
          disabled={!page || users.loading}
          onClick={() => setPage(page - 1)}
        >
          Trang trước
        </button>
        <span>Trang {page + 1}</span>
        <button className="btn btn-outline" disabled={!users.data?.length} onClick={() => setPage(page + 1)}>
          Trang sau
        </button>
      </div>
    </>
  );
}
