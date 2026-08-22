"use client";

import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { InlineSelect } from "@/components/inline-select";
import { LeadDrawer } from "@/components/lead-drawer";
import { PRIORITY_META, STATUS_META } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Company, Industry, LeadPriority, LeadStatus, Profile } from "@/lib/types";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";

const PAGE_SIZE = 50;

type QuickFilter = "unassigned" | "high_priority" | "missing_phone" | "contacted_today" | null;

export default function LeadsPage() {
  const supabase = useMemo(() => createClient(), []);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [reps, setReps] = useState<Profile[]>([]);
  const [search, setSearch] = useState("");
  const [industryFilter, setIndustryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [assignedFilter, setAssignedFilter] = useState<string>("all");
  const [quickFilter, setQuickFilter] = useState<QuickFilter>(null);
  const [page, setPage] = useState(0);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [drawerCompany, setDrawerCompany] = useState<Company | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  useEffect(() => {
    supabase
      .from("industries")
      .select("*")
      .order("name")
      .then(({ data }) => setIndustries((data ?? []) as Industry[]));
    supabase
      .from("profiles")
      .select("*")
      .order("full_name")
      .then(({ data }) => setReps((data ?? []) as Profile[]));
  }, [supabase]);

  const load = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from("companies")
      .select("*, industries(id, name), profiles:assigned_to(id, full_name, role, avatar_url)", {
        count: "exact",
      })
      .order("created_at", { ascending: false })
      .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);

    if (search) query = query.ilike("name", `%${search}%`);
    if (industryFilter !== "all") query = query.eq("industry_id", industryFilter);
    if (statusFilter !== "all") query = query.eq("status", statusFilter);
    if (priorityFilter !== "all") query = query.eq("priority", priorityFilter);
    if (assignedFilter === "unassigned") query = query.is("assigned_to", null);
    else if (assignedFilter !== "all") query = query.eq("assigned_to", assignedFilter);

    if (quickFilter === "unassigned") query = query.is("assigned_to", null);
    if (quickFilter === "high_priority") query = query.eq("priority", "high");
    if (quickFilter === "missing_phone") query = query.or("phone.is.null,phone.eq.");
    if (quickFilter === "contacted_today") {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      query = query.gte("last_contact_at", start.toISOString());
    }

    const { data, count } = await query;
    setCompanies((data ?? []) as Company[]);
    setCount(count ?? 0);
    setLoading(false);
  }, [supabase, page, search, industryFilter, statusFilter, priorityFilter, assignedFilter, quickFilter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setSelected(new Set());
  }, [page, search, industryFilter, statusFilter, priorityFilter, assignedFilter, quickFilter]);

  function toggleQuickFilter(f: QuickFilter) {
    setPage(0);
    setQuickFilter((prev) => (prev === f ? null : f));
  }

  async function updateCompany(id: string, patch: Partial<Company>) {
    setCompanies((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    await supabase.from("companies").update(patch).eq("id", id);
  }

  function toggleRow(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelected((prev) => (prev.size === companies.length ? new Set() : new Set(companies.map((c) => c.id))));
  }

  async function bulkUpdate(patch: Partial<Company>) {
    if (selected.size === 0) return;
    setBulkBusy(true);
    const ids = Array.from(selected);
    setCompanies((prev) => prev.map((c) => (selected.has(c.id) ? { ...c, ...patch } : c)));
    await supabase.from("companies").update(patch).in("id", ids);
    setBulkBusy(false);
  }

  const statusOptions = Object.entries(STATUS_META).map(([value, meta]) => ({
    value: value as LeadStatus,
    label: meta.label,
    color: meta.color,
  }));
  const priorityOptions = Object.entries(PRIORITY_META).map(([value, meta]) => ({
    value: value as LeadPriority,
    label: meta.label,
    color: meta.color,
  }));

  const QUICK_FILTERS: { key: Exclude<QuickFilter, null>; label: string }[] = [
    { key: "unassigned", label: "Unassigned" },
    { key: "high_priority", label: "High priority" },
    { key: "missing_phone", label: "Missing phone" },
    { key: "contacted_today", label: "Contacted today" },
  ];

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
          {statusOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => {
            setPage(0);
            setPriorityFilter(e.target.value);
          }}
          className="rounded-xl border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent-500"
        >
          <option value="all">All priorities</option>
          {priorityOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          value={assignedFilter}
          onChange={(e) => {
            setPage(0);
            setAssignedFilter(e.target.value);
          }}
          className="rounded-xl border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent-500"
        >
          <option value="all">Everyone</option>
          <option value="unassigned">Unassigned</option>
          {reps.map((r) => (
            <option key={r.id} value={r.id}>
              {r.full_name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap gap-2">
        {QUICK_FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => toggleQuickFilter(f.key)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              quickFilter === f.key
                ? "border-accent-600 bg-accent-50 text-accent-700"
                : "border-border bg-surface text-ink-500 hover:bg-ink-900/5"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {selected.size > 0 && (
        <Card className="flex flex-wrap items-center gap-3 border-accent-300 bg-accent-50 px-4 py-3">
          <span className="text-sm font-medium text-accent-700">{selected.size} selected</span>
          <select
            disabled={bulkBusy}
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) bulkUpdate({ status: e.target.value as LeadStatus });
              e.target.value = "";
            }}
            className="rounded-lg border border-accent-300 bg-surface px-2 py-1.5 text-xs outline-none"
          >
            <option value="" disabled>
              Set status…
            </option>
            {statusOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <select
            disabled={bulkBusy}
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) bulkUpdate({ priority: e.target.value as LeadPriority });
              e.target.value = "";
            }}
            className="rounded-lg border border-accent-300 bg-surface px-2 py-1.5 text-xs outline-none"
          >
            <option value="" disabled>
              Set priority…
            </option>
            {priorityOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <select
            disabled={bulkBusy}
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) bulkUpdate({ assigned_to: e.target.value });
              e.target.value = "";
            }}
            className="rounded-lg border border-accent-300 bg-surface px-2 py-1.5 text-xs outline-none"
          >
            <option value="" disabled>
              Assign to…
            </option>
            {reps.map((r) => (
              <option key={r.id} value={r.id}>
                {r.full_name}
              </option>
            ))}
          </select>
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
            Clear
          </Button>
        </Card>
      )}

      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-ink-500">
              <th className="w-10 px-4 py-3">
                <input
                  type="checkbox"
                  checked={companies.length > 0 && selected.size === companies.length}
                  onChange={toggleAll}
                />
              </th>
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
                <td colSpan={7} className="px-4 py-8 text-center text-ink-500">
                  Loading…
                </td>
              </tr>
            )}
            {!loading &&
              companies.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => setDrawerCompany(c)}
                  className={cn(
                    "cursor-pointer hover:bg-ink-900/[0.02]",
                    selected.has(c.id) && "bg-accent-50/40"
                  )}
                >
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <input type="checkbox" checked={selected.has(c.id)} onChange={() => toggleRow(c.id)} />
                  </td>
                  <td className="px-4 py-3 font-medium text-ink-900">{c.name}</td>
                  <td className="px-4 py-3 text-ink-500">{c.industries?.name ?? c.source_sheet}</td>
                  <td className="px-4 py-3 text-ink-500">{c.phone ?? "—"}</td>
                  <td className="px-4 py-3">
                    <InlineSelect
                      value={c.status}
                      options={statusOptions}
                      colorFor={(v) => STATUS_META[v].color}
                      labelFor={(v) => STATUS_META[v].label}
                      onChange={(v) => updateCompany(c.id, { status: v })}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <InlineSelect
                      value={c.priority}
                      options={priorityOptions}
                      colorFor={(v) => PRIORITY_META[v].color}
                      labelFor={(v) => PRIORITY_META[v].label}
                      onChange={(v) => updateCompany(c.id, { priority: v })}
                    />
                  </td>
                  <td className="px-4 py-3 text-ink-500">
                    {c.profiles?.full_name ?? <Badge color="gray">Unassigned</Badge>}
                  </td>
                </tr>
              ))}
            {!loading && companies.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-ink-500">
                  No leads match these filters.
                </td>
              </tr>
            )}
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

      {drawerCompany && <LeadDrawer company={drawerCompany} onClose={() => setDrawerCompany(null)} />}
    </div>
  );
}
