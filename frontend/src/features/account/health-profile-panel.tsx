"use client";

import { useState } from "react";
import { IdCard, Users } from "@/components/ui/icons";
import { Followers } from "@/features/care-circle/followers";
import { EmergencyCard } from "@/features/profile/emergency-card";
import { cx } from "@/lib/utils";

type TabId = "the-khan-cap" | "chia-se";

export function HealthProfilePanel() {
  const [tab, setTab] = useState<TabId>("the-khan-cap");

  return (
    <div className="space-y-5">
      <div
        role="tablist"
        aria-label="Hồ sơ sức khỏe và chia sẻ"
        className="no-print flex flex-wrap gap-2 rounded-card border border-pe-border bg-white p-2 shadow-card"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "the-khan-cap"}
          onClick={() => setTab("the-khan-cap")}
          className={cx(
            "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
            tab === "the-khan-cap"
              ? "bg-pe-teal text-white"
              : "text-pe-muted hover:bg-pe-surface hover:text-pe-ink",
          )}
        >
          <IdCard aria-hidden className="size-4" /> Thẻ sức khỏe khẩn cấp
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "chia-se"}
          onClick={() => setTab("chia-se")}
          className={cx(
            "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
            tab === "chia-se"
              ? "bg-pe-teal text-white"
              : "text-pe-muted hover:bg-pe-surface hover:text-pe-ink",
          )}
        >
          <Users aria-hidden className="size-4" /> Người thân &amp; Bác sĩ
        </button>
      </div>

      {tab === "the-khan-cap" ? <EmergencyCard /> : <Followers />}
    </div>
  );
}
