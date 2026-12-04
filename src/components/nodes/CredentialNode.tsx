import { KeyRound } from "lucide-react";
import type { NodeProps } from "@xyflow/react";
import { CRED_LABEL } from "@/lib/domain";
import type { AppNode } from "@/lib/flow";
import { maskSecret } from "@/lib/utils";
import { CardShell } from "@/components/nodes/CardShell";

export function CredentialNode({ data, selected }: NodeProps<AppNode>) {
  if (data.kind !== "credential") return null;
  const account = data.account.trim() || "Credential";
  const masked = maskSecret(data.secret);

  return (
    <CardShell
      selected={selected}
      borderClass="border-[#b48cff]"
      widthClass="w-[210px]"
      label={`Credential ${account}, ${CRED_LABEL[data.credType]}`}
    >
      <div className="flex items-start gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#b48cff]/15 text-[#c9adff]">
          <KeyRound className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <div className="min-w-0">
          <div className="text-[10px] font-semibold tracking-[0.14em] text-[#b48cff] uppercase">
            {CRED_LABEL[data.credType]}
          </div>
          <div className="truncate text-[13px] font-semibold text-[#f2f4f8]">{account}</div>
          <div className="mt-0.5 truncate font-mono text-[11px] tracking-wide text-[#b7a4d6]">
            {masked || "no secret"}
          </div>
        </div>
      </div>
    </CardShell>
  );
}
