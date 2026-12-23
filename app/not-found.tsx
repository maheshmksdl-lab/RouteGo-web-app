import Link from "next/link";
import { DASHBOARD_ROUTE } from "@/lib/routes";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-2xl font-semibold text-ink">Page not found</h1>
      <p className="text-sm text-ink-muted">That module isn&apos;t part of this phase yet.</p>
      <Link href={DASHBOARD_ROUTE} className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-brand-press">
        Go to Dashboard
      </Link>
    </main>
  );
}
