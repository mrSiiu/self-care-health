"use client";

import { useCallback, useState } from "react";
import { ResourceStatus } from "@/components/layout/resource-status";
import { Card, Field, PageHeader } from "@/components/ui";
import { apiErrorMessage, apiInviteDoctor, apiListShares, apiRevokeDoctor } from "@/lib/api-client";
import { statusLabel } from "@/lib/status-labels";
import { useApiResource } from "@/lib/use-api-resource";
import { useStore } from "@/store";

export function Followers() {
  const { apiToken } = useStore();
  return apiToken ? <Shares key={apiToken} token={apiToken} /> : null;
}

function Shares({ token }: { token: string }) {
  const load = useCallback(() => apiListShares(token), [token]);
  const shares = useApiResource(load);
  const [id, setId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function change(doctorId: string, revoke = false) {
    setBusy(true);
    setError("");
    try {
      if (revoke) await apiRevokeDoctor(token, doctorId);
      else {
        await apiInviteDoctor(token, doctorId.trim());
        setId("");
      }
      shares.reload();
    } catch (failure) {
      setError(apiErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHeader title="Chia sẻ với bác sĩ" />
      <Card>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void change(id);
          }}
        >
          <Field label="Mã tài khoản bác sĩ">
            <input
              className="field"
              required
              maxLength={36}
              value={id}
              onChange={(e) => setId(e.target.value)}
            />
          </Field>
          <button className="btn btn-primary" disabled={busy}>
            Mời bác sĩ
          </button>
        </form>
        {error && (
          <p role="alert" className="text-pe-danger">
            {error}
          </p>
        )}
      </Card>
      <ResourceStatus {...shares} />
      {shares.data?.length === 0 && <p>Chưa chia sẻ hồ sơ.</p>}
      <ul className="mt-3 space-y-3">
        {shares.data?.map((share) => (
          <Card key={share.doctorId} className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong>{share.name}</strong>
              <p>{statusLabel("share", share.status)}</p>
            </div>
            {!share.revokedAt && (
              <button
                className="btn btn-outline"
                disabled={busy}
                onClick={() => void change(share.doctorId, true)}
              >
                Rút đồng ý
              </button>
            )}
          </Card>
        ))}
      </ul>
    </>
  );
}
