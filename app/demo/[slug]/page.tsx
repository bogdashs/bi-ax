import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicProfile } from "@/components/public-profile";
import { getDemoViewCount } from "@/lib/db/queries";
import { DEMOS, getDemo } from "@/lib/demos";
import { toBiaProfile } from "@/lib/profile";
import { createViewToken } from "@/lib/visitors";

type Params = Promise<{ slug: string }>;

// The layout reads the locale cookie and the demo counter needs Postgres, so
// this route is rendered per request rather than at build time.
export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return DEMOS.map((demo) => ({ slug: demo.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { slug } = await params;
  const demo = getDemo(slug);
  if (!demo) return { title: "not found" };

  return { title: `${demo.name} — ${demo.role}`, description: demo.bio };
}

export default async function DemoPage({ params }: { params: Params }) {
  const { slug } = await params;
  const demo = getDemo(slug);
  if (!demo) notFound();

  let views = 0;
  try {
    views = await getDemoViewCount(demo.slug);
  } catch (error) {
    console.error("[demo] view count failed", error);
  }

  return (
    <PublicProfile
      handle={demo.slug}
      viewToken={createViewToken(demo.slug)}
      profile={{ ...toBiaProfile(demo), views }}
    />
  );
}
