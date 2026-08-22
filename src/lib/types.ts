export type LeadStatus =
  | "not_contacted"
  | "to_call_back"
  | "no_answer"
  | "busy_line"
  | "callback_scheduled"
  | "meeting_booked"
  | "proposal_sent"
  | "negotiation"
  | "won_client"
  | "wrong_number"
  | "not_interested"
  | "do_not_call"
  | "lost"
  | "missing_phone";

export type LeadPriority = "high" | "medium" | "low";

export type ActivityType = "call" | "whatsapp" | "email" | "meeting" | "note";

export interface Profile {
  id: string;
  full_name: string;
  role: "admin" | "manager" | "rep";
  avatar_url: string | null;
}

export interface Industry {
  id: number;
  name: string;
}

export interface Company {
  id: string;
  name: string;
  industry_id: number | null;
  industries?: Industry | null;
  category: string | null;
  phone: string | null;
  website: string | null;
  address: string | null;
  city: string | null;
  status: LeadStatus;
  priority: LeadPriority;
  assigned_to: string | null;
  profiles?: Profile | null;
  notes: string | null;
  source_sheet: string | null;
  last_contact_at: string | null;
  next_follow_up_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Activity {
  id: string;
  company_id: string;
  user_id: string | null;
  type: ActivityType;
  outcome: LeadStatus | null;
  duration_seconds: number | null;
  notes: string | null;
  created_at: string;
}

export interface Task {
  id: string;
  company_id: string;
  assigned_to: string | null;
  title: string;
  due_at: string;
  status: "pending" | "done" | "skipped";
  created_at: string;
}

export interface CallScript {
  id: string;
  industry_id: number | null;
  title: string;
  opening: string | null;
  pitch: string | null;
  objections: { objection: string; response: string }[];
}
