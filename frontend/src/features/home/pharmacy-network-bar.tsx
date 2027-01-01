"use client";

import { MapPin } from "@/components/ui/icons";
import { apiListBranches } from "@/lib/api-client";
import { useApiResource } from "@/lib/use-api-resource";
import { container } from "./container";

export function PharmacyNetworkBar() {
  const branches = useApiResource(apiListBranches);
  return (
    <section aria-label="Chi nhánh nhà thuốc" className="bg-pe-teal py-6 text-white">
      <div className={container}>
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <MapPin /> Chi nhánh nhà thuốc
        </h2>
        {branches.loading && <p role="status">Đang tải chi nhánh…</p>}
        {branches.error && (
          <p role="alert">
            {branches.error}{" "}
            <button className="underline" onClick={branches.reload}>
              Thử lại
            </button>
          </p>
        )}
        {branches.data?.length === 0 && <p>Chưa có chi nhánh.</p>}
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {branches.data?.map((branch) => (
            <li key={branch.id} className="rounded-card bg-white/10 p-3">
              <strong>{branch.name}</strong>
              <p>{branch.address}</p>
              <p>{branch.hours}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
