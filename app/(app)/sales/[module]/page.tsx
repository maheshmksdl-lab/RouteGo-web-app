import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EXTRA_SLUGS, titleOf } from "@/lib/biz/pages";
import { MODULES } from "@/lib/biz/modules";
import { ExtraPage } from "@/components/biz/extra-pages";
import { RecordsPage } from "@/components/biz/records-page";

type Props = { params: Promise<{ module: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: titleOf("sales", (await params).module) };
}

export default async function Page({ params, searchParams }: Props) {
  const { module } = await params;
  if (EXTRA_SLUGS.sales.includes(module)) return <ExtraPage kind="sales" slug={module} />;
  if (!MODULES.sales.some((m) => m.slug === module)) notFound();
  const q = await searchParams;
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  return <RecordsPage kind="sales" slug={module} query={{ id: one(q.id), new: q.new === "1", status: one(q.status), account: one(q.account) }} />;
}
