/**
 * Shared between the report form (client) and the admin panel (server), so the
 * two can never drift apart on what a reason is called.
 */
import { SITE } from "@/lib/site";

export const ABUSE_EMAIL = SITE.contactEmail;

export const REPORT_REASONS = [
  { id: "spam", label: "spam, scam or a fake giveaway" },
  { id: "impersonation", label: "pretending to be someone else" },
  { id: "harassment", label: "harassment or threats" },
  { id: "illegal", label: "illegal content" },
  { id: "copyright", label: "copyright or trademark" },
  { id: "other", label: "something else" },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]["id"];

export const REPORT_DETAILS_MAX = 1000;

export function isReportReason(value: unknown): value is ReportReason {
  return REPORT_REASONS.some((reason) => reason.id === value);
}

export function reportReasonLabel(id: string): string {
  return REPORT_REASONS.find((reason) => reason.id === id)?.label ?? id;
}
