import { cn } from "@/lib/utils";

export function LatticeMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("h-5 w-5", className)} aria-hidden="true">
      <path
        fill="currentColor"
        d="M2 2h8.2v8.2H2V2zm11.6 0H22v8.2h-8.4V2zM2 13.8h8.2V22H2v-8.2zm11.6 0H22V22h-8.4v-8.2z"
      />
    </svg>
  );
}

export function WindowsIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("h-6 w-6", className)} aria-hidden="true">
      <path
        fill="currentColor"
        d="M3 4.85 10.35 3.9v7.2H3V4.85Zm8.15-1.1L21 2.5v8.6h-9.85V3.75ZM3 12.85h7.35v7.15L3 19.05v-6.2Zm8.15.05H21V21.4l-9.85-1.3v-7.2Z"
      />
    </svg>
  );
}

export function TuxIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("h-7 w-7", className)} aria-hidden="true">
      <ellipse cx="16" cy="40" rx="7" ry="3.4" fill="#1b1b1b" transform="rotate(28 16 40)" />
      <ellipse cx="48" cy="40" rx="7" ry="3.4" fill="#1b1b1b" transform="rotate(-28 48 40)" />
      <ellipse cx="32" cy="40" rx="16" ry="18" fill="#1b1b1b" />
      <ellipse cx="32" cy="44" rx="10" ry="12" fill="#f3efe6" />
      <circle cx="32" cy="24" r="12" fill="#1b1b1b" />
      <ellipse cx="27" cy="23.5" rx="2.3" ry="2.8" fill="#fff" />
      <ellipse cx="37" cy="23.5" rx="2.3" ry="2.8" fill="#fff" />
      <circle cx="27.5" cy="24" r="1.15" fill="#161616" />
      <circle cx="37.5" cy="24" r="1.15" fill="#161616" />
      <path d="M28.2 28.2h7.6l-1.3 2.8c-1.3.9-3.7.9-5 0z" fill="#f0b429" />
      <ellipse cx="24" cy="57" rx="6" ry="2.6" fill="#f0b429" />
      <ellipse cx="40" cy="57" rx="6" ry="2.6" fill="#f0b429" />
    </svg>
  );
}
