"use client";

import { useCallback, useState } from "react";
import { ResourceStatus } from "@/components/layout/resource-status";
import { apiListMedicines, type ApiMedicine } from "@/lib/api-client";
import { useApiResource } from "@/lib/use-api-resource";

export function MedicinePicker({ onSelect }: { onSelect: (item: ApiMedicine) => void }) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const load = useCallback(() => apiListMedicines({ q: search, page }), [search, page]);
  const result = useApiResource(search ? load : null);

  return (
    <div className="space-y-2">
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setPage(0);
          setSearch(query.trim());
          if (search === query.trim() && page === 0) result.reload();
        }}
      >
        <input
          aria-label="Tên thuốc hoặc số đăng ký"
          className="field"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          required
        />
        <button className="btn btn-outline">Tìm</button>
      </form>
      <ResourceStatus {...result} />
      {result.data?.items.length === 0 && <p>Không tìm thấy thuốc.</p>}
      <ul className="divide-y divide-pe-border">
        {result.data?.items.map((item) => (
          <li key={item.id}>
            <button type="button" className="link py-2 text-left" onClick={() => onSelect(item)}>
              {item.name}
              {item.registrationNumber ? ` · ${item.registrationNumber}` : ""}
            </button>
          </li>
        ))}
      </ul>
      {(page > 0 || result.data?.hasNext) && (
        <div className="flex gap-2">
          <button
            className="btn btn-outline"
            disabled={!page || result.loading}
            onClick={() => setPage(page - 1)}
          >
            Trang trước
          </button>
          <button
            className="btn btn-outline"
            disabled={!result.data?.hasNext}
            onClick={() => setPage(page + 1)}
          >
            Trang sau
          </button>
        </div>
      )}
    </div>
  );
}
