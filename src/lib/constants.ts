import type { LeadPriority, LeadStatus } from "./types";

export const STATUS_META: Record<
  LeadStatus,
  { label: string; group: "open" | "won" | "dead" | "flag"; color: string }
> = {
  not_contacted: { label: "Not contacted", group: "open", color: "ink" },
  to_call_back: { label: "To call back", group: "open", color: "amber" },
  no_answer: { label: "No answer", group: "open", color: "amber" },
  busy_line: { label: "Busy line", group: "open", color: "amber" },
  callback_scheduled: { label: "Callback scheduled", group: "open", color: "blue" },
  meeting_booked: { label: "Meeting booked", group: "open", color: "accent" },
  proposal_sent: { label: "Proposal sent", group: "open", color: "accent" },
  negotiation: { label: "Negotiation", group: "open", color: "accent" },
  won_client: { label: "Won - client", group: "won", color: "green" },
  wrong_number: { label: "Wrong number", group: "dead", color: "gray" },
  not_interested: { label: "Not interested", group: "dead", color: "red" },
  do_not_call: { label: "Do not call", group: "dead", color: "red" },
  lost: { label: "Lost", group: "dead", color: "red" },
  missing_phone: { label: "Missing phone", group: "flag", color: "gray" },
};

// Order used for the pipeline / kanban board columns
export const PIPELINE_ORDER: LeadStatus[] = [
  "not_contacted",
  "to_call_back",
  "no_answer",
  "busy_line",
  "callback_scheduled",
  "meeting_booked",
  "proposal_sent",
  "negotiation",
  "won_client",
];

export const DEAD_STATUSES: LeadStatus[] = [
  "wrong_number",
  "not_interested",
  "do_not_call",
  "lost",
];

export const PRIORITY_META: Record<LeadPriority, { label: string; color: string }> = {
  high: { label: "High", color: "danger" },
  medium: { label: "Medium", color: "warn" },
  low: { label: "Low", color: "ink" },
};

// Quick outcome buttons shown in the Call workspace, in the order they
// should appear (most common first). Feeds keyboard shortcuts 1-9.
export const CALL_OUTCOMES: { status: LeadStatus; label: string; requiresFollowUp?: boolean }[] = [
  { status: "meeting_booked", label: "Meeting booked" },
  { status: "callback_scheduled", label: "Callback scheduled", requiresFollowUp: true },
  { status: "no_answer", label: "No answer" },
  { status: "busy_line", label: "Busy line" },
  { status: "to_call_back", label: "To call back", requiresFollowUp: true },
  { status: "not_interested", label: "Not interested" },
  { status: "wrong_number", label: "Wrong number" },
  { status: "do_not_call", label: "Do not call" },
];

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: "layout-dashboard" },
  { href: "/calls", label: "Call workspace", icon: "phone-call" },
  { href: "/pipeline", label: "Pipeline", icon: "kanban" },
  { href: "/leads", label: "Leads database", icon: "table" },
  { href: "/analytics", label: "Analytics", icon: "chart-bar" },
  { href: "/calendar", label: "Calendar", icon: "calendar" },
  { href: "/scripts", label: "Scripts", icon: "file-text" },
  { href: "/settings", label: "Settings", icon: "settings" },
] as const;
