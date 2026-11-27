import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PublicProfile } from "@/components/public-profile";
import { getDemo } from "@/lib/demos";
import { RESERVED_USERNAMES } from "@/lib/username";

type Params = Promise<{ handle: string }>;

/** Malformed percent-encoding must 404, not throw. */
function decodeHandle(handle: string) {
  try {
    return decodeURIComponent(handle);
  } catch {
    return handle;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { handle } = await params;
  return { title: `@${handle}` };
}

export default async function HandlePage({ params }: { params: Params }) {
  const { handle } = await params;
  const clean = decodeHandle(handle).toLowerCase();

  const isDemo = Boolean(getDemo(clean));

  if (!isDemo && (!/^[a-z0-9-]{3,20}$/.test(clean) || RESERVED_USERNAMES.has(clean))) {
    notFound();
  }

  return <PublicProfile handle={clean} />;
}
