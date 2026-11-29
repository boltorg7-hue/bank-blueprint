import type { ReactNode } from "react";
import { Wifi } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Presentational ISO ID-1 card (85.60 × 53.98 mm ratio). Displays figures
 * already computed by the server; never derives balances itself.
 */
export function IsoBankCard({
  eyebrow,
  label,
  value,
  caption,
  maskedNumber,
  footerRight,
  className,
}: {
  eyebrow?: ReactNode;
  label: ReactNode;
  value: ReactNode;
  caption?: ReactNode;
  maskedNumber?: string | null;
  footerRight?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "bank-card-container bank-card-iso bank-card-texture mx-auto flex w-full max-w-[420px] select-none flex-col justify-between border border-white/10 p-5",
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-bank-gold font-serif text-xs font-bold uppercase tracking-widest">
          RFC BANK <span className="font-sans text-[10px] font-normal opacity-60">· 1972</span>
        </span>
        <div className="flex items-center gap-2 text-[11px] opacity-80">
          {eyebrow}
          <Wifi className="size-4 rotate-90" aria-hidden="true" />
        </div>
      </div>

      <div aria-hidden="true" className="bank-card-chip h-7 w-9 rounded-md opacity-90" />

      <div>
        <p className="text-[10px] font-medium uppercase tracking-wider opacity-60">{label}</p>
        <p className="money-value font-mono text-2xl font-semibold tracking-tight tabular-nums sm:text-[1.7rem]">
          {value}
        </p>
        {caption ? (
          <p className="money-value mt-0.5 font-mono text-xs tabular-nums opacity-75">{caption}</p>
        ) : null}
      </div>

      <div className="flex items-end justify-between border-t border-white/10 pt-2">
        <p className="font-mono text-xs tracking-[0.2em] tabular-nums opacity-90">
          {maskedNumber ? `•••• •••• •••• ${maskedNumber.slice(-4)}` : "•••• ••••"}
        </p>
        {footerRight ? <div className="text-[10px] opacity-75">{footerRight}</div> : null}
      </div>
    </div>
  );
}
