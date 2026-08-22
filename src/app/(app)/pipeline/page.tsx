"use client";

import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import { PIPELINE_ORDER, STATUS_META } from "@/lib/constants";
import type { Company, LeadStatus } from "@/lib/types";
import { useCallback, useEffect, useMemo, useState } from "react";

export default function PipelinePage() {
  const supabase = useMemo(() => createClient(), []);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [dragging, setDragging] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("companies")
      .select("*, industries(id, name)")
      .in("status", PIPELINE_ORDER)
      .order("updated_at", { ascending: false })
      .limit(300);
    setCompanies((data ?? []) as Company[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  const columns = useMemo(() => {
    const map: Record<string, Company[]> = {};
    for (const status of PIPELINE_ORDER) map[status] = [];
    for (const c of companies) {
      if (map[c.status]) map[c.status].push(c);
    }
    return map;
  }, [companies]);

  async function moveCompany(id: string, status: LeadStatus) {
    setCompanies((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
    await supabase.from("companies").update({ status }).eq("id", id);
  }

  if (loading) return <p className="text-sm text-ink-500">Loading pipeline…</p>;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-medium text-ink-900">Pipeline</h1>
        <p className="text-sm text-ink-500">Drag a card to move it to a new stage.</p>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4">
        {PIPELINE_ORDER.map((status) => (
          <div
            key={status}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const id = e.dataTransfer.getData("text/plain");
              if (id) moveCompany(id, status);
              setDragging(null);
            }}
            className="w-64 shrink-0 rounded-2xl border border-border bg-surface/60 p-3"
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <Badge color={STATUS_META[status].color}>{STATUS_META[status].label}</Badge>
              <span className="text-xs text-ink-500">{columns[status]?.length ?? 0}</span>
            </div>
            <div className="space-y-2">
              {columns[status]?.map((c) => (
                <div
                  key={c.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", c.id);
                    setDragging(c.id);
                  }}
                  onDragEnd={() => setDragging(null)}
                  className={`cursor-grab rounded-xl border border-border bg-surface p-3 text-sm shadow-soft active:cursor-grabbing ${
                    dragging === c.id ? "opacity-50" : ""
                  }`}
                >
                  <p className="font-medium text-ink-900">{c.name}</p>
                  <p className="mt-0.5 text-xs text-ink-500">
                    {c.industries?.name ?? c.source_sheet}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
