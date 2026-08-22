"use client";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CALL_OUTCOMES, STATUS_META } from "@/lib/constants";
import type { Company, LeadStatus } from "@/lib/types";
import { Phone, ExternalLink, SkipForward } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

const QUEUE_STATUSES: LeadStatus[] = ["not_contacted", "to_call_back", "no_answer", "busy_line"];

export default function CallWorkspacePage() {
  const supabase = useMemo(() => createClient(), []);
  const [queue, setQueue] = useState<Company[]>([]);
  const [index, setIndex] = useState(0);
  const [notes, setNotes] = useState("");
  const [callStart, setCallStart] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingOutcome, setSavingOutcome] = useState<LeadStatus | null>(null);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("companies")
      .select("*, industries(id, name)")
      .in("status", QUEUE_STATUSES)
      .order("priority", { ascending: true })
      .order("created_at", { ascending: true })
      .limit(50);
    setQueue((data ?? []) as Company[]);
    setIndex(0);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const current = queue[index];

  useEffect(() => {
    setNotes("");
    setCallStart(null);
  }, [current?.id]);

  async function logOutcome(status: LeadStatus, followUpAt?: string) {
    if (!current) return;
    setSavingOutcome(status);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const durationSeconds = callStart ? Math.round((Date.now() - callStart) / 1000) : null;

    await supabase.from("activities").insert({
      company_id: current.id,
      user_id: user?.id ?? null,
      type: "call",
      outcome: status,
      duration_seconds: durationSeconds,
      notes: notes || null,
    });

    await supabase
      .from("companies")
      .update({
        status,
        last_contact_at: new Date().toISOString(),
        next_follow_up_at: followUpAt ?? null,
        assigned_to: current.assigned_to ?? user?.id ?? null,
      })
      .eq("id", current.id);

    if (followUpAt) {
      await supabase.from("tasks").insert({
        company_id: current.id,
        assigned_to: user?.id ?? null,
        title: `Follow up: ${current.name}`,
        due_at: followUpAt,
      });
    }

    setSavingOutcome(null);
    // move to next lead in local queue; refetch once we exhaust it
    if (index + 1 < queue.length) {
      setIndex(index + 1);
    } else {
      loadQueue();
    }
  }

  function handleOutcomeClick(status: LeadStatus, requiresFollowUp?: boolean) {
    if (requiresFollowUp) {
      const inTwoDays = new Date();
      inTwoDays.setDate(inTwoDays.getDate() + 2);
      logOutcome(status, inTwoDays.toISOString());
    } else {
      logOutcome(status);
    }
  }

  // keyboard shortcuts 1-8 map to CALL_OUTCOMES order
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const n = parseInt(e.key, 10);
      if (!isNaN(n) && n >= 1 && n <= CALL_OUTCOMES.length) {
        const o = CALL_OUTCOMES[n - 1];
        handleOutcomeClick(o.status, o.requiresFollowUp);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, notes, callStart]);

  if (loading) {
    return <p className="text-sm text-ink-500">Loading queue…</p>;
  }

  if (!current) {
    return (
      <Card>
        <CardBody className="py-16 text-center">
          <p className="text-sm font-medium text-ink-900">Queue is empty</p>
          <p className="mt-1 text-sm text-ink-500">
            Every lead has been contacted. Check the pipeline board for follow-ups.
          </p>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-4">
        <Card>
          <CardHeader className="flex items-center justify-between">
            <div>
              <p className="text-xs text-ink-500">
                Lead {index + 1} of {queue.length}
              </p>
              <CardTitle className="text-lg">{current.name}</CardTitle>
            </div>
            <Badge color={STATUS_META[current.status].color}>{STATUS_META[current.status].label}</Badge>
          </CardHeader>
          <CardBody className="space-y-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-ink-500">Industry</p>
                <p>{current.industries?.name ?? current.source_sheet ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-ink-500">Category</p>
                <p>{current.category ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-ink-500">Address</p>
                <p>{current.address ?? "—"}, {current.city}</p>
              </div>
              <div>
                <p className="text-xs text-ink-500">Website</p>
                {current.website ? (
                  <a
                    href={current.website}
                    target="_blank"
                    className="inline-flex items-center gap-1 text-accent-600 hover:underline"
                  >
                    Visit <ExternalLink size={12} />
                  </a>
                ) : (
                  <p>—</p>
                )}
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              {current.phone ? (
                <a href={`tel:${current.phone}`} onClick={() => setCallStart(Date.now())}>
                  <Button>
                    <Phone size={15} /> Call {current.phone}
                  </Button>
                </a>
              ) : (
                <Badge color="gray">Missing phone number</Badge>
              )}
              <Button variant="secondary" onClick={() => setIndex((i) => Math.min(i + 1, queue.length - 1))}>
                <SkipForward size={15} /> Skip
              </Button>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Call notes</CardTitle>
          </CardHeader>
          <CardBody>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              placeholder="What did they say? Any details for next time…"
              className="w-full resize-none rounded-xl border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent-500"
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Log outcome</CardTitle>
          </CardHeader>
          <CardBody className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {CALL_OUTCOMES.map((o, i) => (
              <Button
                key={o.status}
                variant="secondary"
                disabled={savingOutcome !== null}
                onClick={() => handleOutcomeClick(o.status, o.requiresFollowUp)}
                className="justify-between"
              >
                {o.label}
                <span className="text-ink-300">{i + 1}</span>
              </Button>
            ))}
          </CardBody>
        </Card>
      </div>

      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Script &amp; objections</CardTitle>
        </CardHeader>
        <CardBody className="space-y-3 text-sm">
          <div>
            <p className="mb-1 text-xs font-medium text-ink-500">Opening</p>
            <p className="text-ink-700">
              &quot;Hi, this is [Name] calling on behalf of [Your Company]. We help businesses like{" "}
              {current.name} manage their operations with a simple CRM/ERP system — do you have 30
              seconds?&quot;
            </p>
          </div>
          <div>
            <p className="mb-1 text-xs font-medium text-ink-500">Pitch</p>
            <p className="text-ink-700">
              &quot;We&apos;d love to show you how it works in a quick 15-minute call — no obligation.
              When works better, this week or next?&quot;
            </p>
          </div>
          <div>
            <p className="mb-1 text-xs font-medium text-ink-500">Common objections</p>
            <ul className="space-y-2 text-ink-700">
              <li>
                <span className="font-medium">&quot;We already have a system&quot;</span> — Ask what
                they use today and what&apos;s frustrating about it.
              </li>
              <li>
                <span className="font-medium">&quot;Send me info by email&quot;</span> — Offer to send
                it and lock a specific follow-up time before hanging up.
              </li>
              <li>
                <span className="font-medium">&quot;Not interested&quot;</span> — Thank them and mark
                the outcome; don&apos;t push further.
              </li>
            </ul>
            <p className="mt-2 text-xs text-ink-500">
              Manage the full script library per industry in Settings → Scripts.
            </p>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
