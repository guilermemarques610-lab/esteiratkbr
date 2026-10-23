import { BadgeCheck } from "lucide-react";

export function StoreLogo() {
  return (
    <div className="relative h-14 w-14 shrink-0" role="img" aria-label="Logo Lar Achadinhos">
      <svg viewBox="0 0 64 64" className="h-full w-full text-brand" aria-hidden="true">
        <circle cx="32" cy="32" r="31" fill="currentColor" />
        <circle cx="32" cy="32" r="26" fill="none" className="text-brand-foreground" stroke="currentColor" strokeOpacity=".45" />
        <path d="M17 29 32 17l15 12v17H17Z" fill="none" className="text-brand-foreground" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
        <path d="M32 40s-9-5-9-10c0-5 6-6 9-2 3-4 9-3 9 2 0 5-9 10-9 10Z" className="text-brand-foreground" fill="currentColor" />
      </svg>
      <span className="absolute -bottom-0.5 -right-0.5 grid h-5 w-5 place-items-center rounded-full bg-brand text-brand-foreground ring-2 ring-card">
        <BadgeCheck className="h-3.5 w-3.5" />
      </span>
    </div>
  );
}