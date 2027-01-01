"use client";

import { useState } from "react";
import { ResourceStatus } from "@/components/layout/resource-status";
import { Card, Field, PageHeader } from "@/components/ui";
import { apiEditProfile, apiErrorMessage, type ApiProfile } from "@/lib/api-client";
import { useStore } from "@/store";

export function PersonalInfoPanel() {
  const { profile, apiToken, apiUser, notify } = useStore();
  if (!apiToken || !apiUser || !profile.data) return <ResourceStatus {...profile} />;
  return (
    <ProfileForm
      key={apiToken}
      token={apiToken}
      profile={profile.data}
      id={apiUser.id}
      onSaved={() => {
        profile.reload();
        notify("Đã lưu hồ sơ");
      }}
    />
  );
}

function ProfileForm({
  token,
  profile,
  id,
  onSaved,
}: {
  token: string;
  profile: ApiProfile;
  id: string;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(profile);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiEditProfile(token, {
        name: form.name.trim(),
        zone: form.zone.trim(),
        allergyNote: form.allergyNote,
        conditions: form.conditions,
      });
      onSaved();
    } catch (failure) {
      setError(apiErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHeader title="Thông tin cá nhân" />
      <Card>
        <form onSubmit={save} className="grid gap-3">
          <Field label="Mã tài khoản">
            <input className="field" value={id} readOnly />
          </Field>
          <Field label="Email">
            <input className="field" value={profile.email} readOnly />
          </Field>
          <Field label="Họ tên">
            <input
              className="field"
              value={form.name}
              maxLength={100}
              required
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>
          <Field label="Múi giờ (IANA)">
            <input
              className="field"
              value={form.zone}
              maxLength={40}
              required
              onChange={(e) => setForm({ ...form, zone: e.target.value })}
            />
          </Field>
          <Field label="Ghi chú dị ứng">
            <textarea
              className="field"
              maxLength={2000}
              value={form.allergyNote ?? ""}
              onChange={(e) => setForm({ ...form, allergyNote: e.target.value })}
            />
          </Field>
          <Field label="Bệnh nền">
            <textarea
              className="field"
              maxLength={2000}
              value={form.conditions ?? ""}
              onChange={(e) => setForm({ ...form, conditions: e.target.value })}
            />
          </Field>
          {error && (
            <p role="alert" className="text-pe-danger">
              {error}
            </p>
          )}
          <button disabled={busy} className="btn btn-primary justify-self-start">
            Lưu hồ sơ
          </button>
        </form>
      </Card>
    </>
  );
}
