import { StickyNote } from "lucide-react";
import type { NodeProps } from "@xyflow/react";
import type { AppNode } from "@/lib/flow";
import { CardShell } from "@/components/nodes/CardShell";

export function NoteNode({ data, selected }: NodeProps<AppNode>) {
  if (data.kind !== "note") return null;
  const title = data.title.trim() || "Note";

  return (
    <CardShell selected={selected} borderClass="border-[#e2b15a]/80" widthClass="w-[200px]" label={`Note ${title}`}>
      <div className="flex items-start gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#e2b15a]/15 text-[#e2b15a]">
          <StickyNote className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <div className="min-w-0">
          <div className="text-[10px] font-semibold tracking-[0.14em] text-[#e2b15a] uppercase">Note</div>
          <div className="truncate text-[13px] font-semibold text-[#f2f4f8]">{title}</div>
        </div>
      </div>
      {data.body.trim() && (
        <p className="mt-2 line-clamp-4 text-[11px] leading-relaxed whitespace-pre-wrap text-[#d5dbe6]">{data.body}</p>
      )}
    </CardShell>
  );
}
