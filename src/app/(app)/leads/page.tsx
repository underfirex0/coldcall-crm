"use client";

import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PRIORITY_META, STATUS_META } from "@/lib/constants";
import type { Company, Industry } from "@/lib/types";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";

const PAGE_SIZE = 50;

export default function LeadsPage() {
  const supabase = useMemo(() => createClient(), []);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [search, setSearch] = useState("");
  const [industryFilter, setIndustryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(0);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("industries")
      .select("*")
      .order("name")
      .then(({ data }) => setIndustries((data ?? []) as Industry[]));
  }, [supabase]);

  const load = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from("companies")
      .select("*, industries(id, name)", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);

    if (search) query = query.ilike("name", `%${search}%`);
    if (industryFilter !== "all") query = query.eq("industry_id", industryFilter);
    if (statusFilter !== "all") query = query.eq("status", statusFilter);

    const { data, count } = await query;
    setCompanies((data ?? []) as Company[]);
    setCount(count ?? 0);
    setLoading(false);
  }, [supabase, page, search, industryFilter, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-medium text-ink-900">Leads database</h1>
          <p className="text-sm text-ink-500">{count} leads</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-300" />
          <input
            value={search}
            onChange={(e) => {
              setPage(0);
              setSearch(e.target.value);
            }}
            placeholder="Search by name…"
            className="w-56 rounded-xl border border-border bg-surface py-2 pl-8 pr-3 text-sm outline-none focus:border-accent-500"
          />
        </div>
        <select
          value={industryFilter}
          onChange={(e) => {
            setPage(0);
            setIndustryFilter(e.target.value);
          }}
          className="rounded-xl border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent-500"
        >
          <option value="all">All industries</option>
          {industries.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(0);
            setStatusFilter(e.target.value);
          }}
          className="rounded-xl border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent-500"
        >
          <option value="all">All statuses</option>
          {Object.entries(STATUS_META).map(([key, meta]) => (
            <option key={key} value={key}>
              {meta.label}
            </option>
          ))}
        </select>
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-ink-500">
              <th className="px-4 py-3 font-medium">Company</th>
              <th className="px-4 py-3 font-medium">Industry</th>
              <th className="px-4 py-3 font-medium">Phone</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Priority</th>
              <th className="px-4 py-3 font-medium">Assigned</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-ink-500">
                  Loading…
                </td>
              </tr>
            )}
            {!loading &&
              companies.map((c) => (
                <tr key={c.id} className="hover:bg-ink-900/[0.02]">
                  <td className="px-4 py-3 font-medium text-ink-900">{c.name}</td>
                  <td className="px-4 py-3 text-ink-500">{c.industries?.name ?? c.source_sheet}</td>
                  <td className="px-4 py-3 text-ink-500">{c.phone ?? "—"}</td>
                  <td className="px-4 py-3">
                    <Badge color={STATUS_META[c.status].color}>{STATUS_META[c.status].label}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge color={PRIORITY_META[c.priority].color}>{PRIORITY_META[c.priority].label}</Badge>
                  </td>
                  <td className="px-4 py-3 text-ink-500">{c.profiles?.full_name ?? "Unassigned"}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </Card>

      <div className="flex items-center justify-between text-sm text-ink-500">
        <span>
          Page {page + 1} of {Math.max(1, Math.ceil(count / PAGE_SIZE))}
        </span>
        <div className="flex gap-2">
          <button
            disabled={page === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="rounded-lg border border-border px-3 py-1 disabled:opacity-40"
          >
            Previous
          </button>
          <button
            disabled={(page + 1) * PAGE_SIZE >= count}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-border px-3 py-1 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
