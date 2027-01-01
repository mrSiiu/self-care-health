"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { ResourceStatus } from "@/components/layout/resource-status";
import { Card, PageHeader, RxBadge } from "@/components/ui";
import { apiListMedicines } from "@/lib/api-client";
import { useApiResource } from "@/lib/use-api-resource";

export function RegCheck() {
  const [value, setValue] = useState("");
  const [query, setQuery] = useState("");
  const load = useCallback(async () => {
    const matches = [];
    for (let page = 0; ; page += 1) {
      const result = await apiListMedicines({ q: query, page });
      matches.push(
        ...result.items.filter((item) => item.registrationNumber?.toUpperCase() === query.toUpperCase()),
      );
      if (!result.hasNext) return matches;
    }
  }, [query]);
  const result = useApiResource(query ? load : null);
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader
        title="Kiểm tra số đăng ký"
        desc="Đối chiếu số đăng ký in trên bao bì với danh mục thuốc."
      />
      <Card>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setQuery(value.trim());
            if (value.trim() === query) result.reload();
          }}
        >
          <input
            aria-label="Số đăng ký"
            className="field"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            required
            maxLength={64}
          />
          <button className="btn btn-primary">Kiểm tra</button>
        </form>
      </Card>
      <ResourceStatus {...result} />
      {result.data?.length === 0 && <p>Không tìm thấy số đăng ký này trong danh mục.</p>}
      {result.data?.map((item) => (
        <Card key={item.id}>
          <RxBadge rx={item.prescription} />{" "}
          <Link className="link" href={`/medicines/${item.slug}`}>
            {item.name}
          </Link>
          <p>
            {item.registrationNumber} · {[item.dosageForm, item.packageSize].filter(Boolean).join(" · ")}
          </p>
        </Card>
      ))}
    </div>
  );
}
