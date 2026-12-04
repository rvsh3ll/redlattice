import { UserRound } from "lucide-react";
import type { NodeProps } from "@xyflow/react";
import { PRIVILEGE_LABEL, type Privilege } from "@/lib/domain";
import type { AppNode } from "@/lib/flow";
import { cn } from "@/lib/utils";
import { CardShell } from "@/components/nodes/CardShell";

const PRIVILEGE_CLASS: Record<Privilege, string> = {
  low: "text-[#8b93a3]",
  standard: "text-[#c5cad6]",
  high: "text-[#f0b429]",
  admin: "text-[#ff5c5c]",
};

export function UserNode({ data, selected }: NodeProps<AppNode>) {
  if (data.kind !== "user") return null;
  const name = data.username.trim() || "User";
  const domain = data.domain.trim();

  return (
    <CardShell
      selected={selected}
      borderClass="border-[#5b93ff]"
      widthClass="w-[200px]"
      label={`User ${domain ? `${domain}\\` : ""}${name}, ${PRIVILEGE_LABEL[data.privilege]}`}
    >
      <div className="flex items-start gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#5b93ff]/15 text-[#8eb4ff]">
          <UserRound className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <div className="min-w-0">
          <div className="text-[10px] font-semibold tracking-[0.14em] text-[#7ea2ee] uppercase">User</div>
          <div className="truncate text-[13px] font-semibold text-[#f2f4f8]">{name}</div>
          {domain && <div className="truncate font-mono text-[11px] text-[#9aa3b5]">{domain}</div>}
          <div className={cn("mt-0.5 text-[11px] font-medium", PRIVILEGE_CLASS[data.privilege])}>
            {PRIVILEGE_LABEL[data.privilege]}
          </div>
        </div>
      </div>
    </CardShell>
  );
}
