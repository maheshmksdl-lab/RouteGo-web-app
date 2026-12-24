import Image from "next/image";
import Link from "next/link";
import { DASHBOARD_ROUTE } from "@/lib/routes";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return <Image src="/brand/routego-mark.svg" alt="" width={40} height={40} aria-hidden unoptimized draggable={false} className={cn("size-9 shrink-0 rounded-[9px] select-none dark:ring-1 dark:ring-white/20", className)} />;
}

/** Mark plus wordmark; `compact` shows the mark alone (collapsed rail). */
export function AppLogo({ compact }: { compact?: boolean }) {
  return (
    <Link href={DASHBOARD_ROUTE} aria-label="EVOQ RouteGo — go to Dashboard" className="inline-flex shrink-0 items-center gap-2.5 rounded-md">
      <LogoMark />
      {!compact && (
        <span className="leading-none">
          <span className="block font-heading text-[19px] font-extrabold tracking-[-0.02em] text-ink">
            Route<span className="text-brand-depth">Go</span>
          </span>
          <span className="mt-1 block text-[9.5px] font-semibold tracking-[0.2em] text-ink-muted">BY EVOQ</span>
        </span>
      )}
    </Link>
  );
}
