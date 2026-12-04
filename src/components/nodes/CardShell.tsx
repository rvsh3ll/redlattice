import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { NodeHandles } from "@/components/nodes/NodeHandles";

export function CardShell({
  selected,
  borderClass,
  widthClass,
  label,
  children,
}: {
  selected?: boolean;
  borderClass: string;
  widthClass: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "relative rounded-xl border-[1.5px] bg-[#141820]/95 px-3 py-2.5 shadow-[0_12px_32px_rgba(0,0,0,0.35)]",
        widthClass,
        borderClass,
        selected && "shadow-[0_0_0_1px_rgba(255,255,255,0.28),0_16px_40px_rgba(0,0,0,0.45)]",
      )}
    >
      <NodeHandles />
      {children}
    </div>
  );
}
