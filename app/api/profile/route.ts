import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { getProfileForUser } from "@/lib/db/queries";
import { mergeProfile, type BiaProfile } from "@/lib/profile";

/**
 * Fresh copy of the signed-in user's profile. The editor calls this once on
 * mount so a dashboard restored from the client router cache (browser back)
 * can never show a stale design and then autosave over the real one.
 */
export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ profile: null }, { status: 401 });
  }

  try {
    const stored = await getProfileForUser(user.id);
    // Backfill older/partial jsonb before the editor reads it.
    const profile = stored ? mergeProfile(stored) : null;
    return NextResponse.json<{ profile: BiaProfile | null }>({ profile });
  } catch (error) {
    console.error("[profile] api lookup failed", error);
    return NextResponse.json({ profile: null }, { status: 500 });
  }
}
