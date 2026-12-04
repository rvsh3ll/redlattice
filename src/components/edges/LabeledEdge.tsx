import { useEffect, useRef, useState } from "react";
import { BaseEdge, EdgeLabelRenderer, getSmoothStepPath, type EdgeProps } from "@xyflow/react";
import type { DetectionStatus } from "@/lib/domain";
import type { AppEdge } from "@/lib/flow";
import { cn } from "@/lib/utils";
import { useMapStore } from "@/store/map-store";

const DETECTION_DOT: Record<Exclude<DetectionStatus, "none">, string> = {
  detected: "bg-[#3dce8e]",
  logged: "bg-[#f0b429]",
  missed: "bg-[#ff5c5c]",
};

export function LabeledEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  selected,
}: EdgeProps<AppEdge>) {
  const [path, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    borderRadius: 16,
  });
  const label = data?.label ?? "";
  const kind = data?.kind ?? "attack";
  const detection = data?.detection ?? "none";
  const technique = data?.technique?.trim() ?? "";
  const isAccount = kind === "attack" && label === "Account";
  const isTelemetry = kind === "telemetry";
  const editing = useMapStore((state) => state.editingEdgeId === id);
  const layerFilter = useMapStore((state) => state.layerFilter);
  const setEdgeLabel = useMapStore((state) => state.setEdgeLabel);
  const setEditingEdge = useMapStore((state) => state.setEditingEdge);
  const [draft, setDraft] = useState(label);
  const cancelRef = useRef(false);

  useEffect(() => {
    if (editing) {
      cancelRef.current = false;
      setDraft(label);
    }
  }, [editing, label]);

  const showPill = editing || selected || label.length > 0 || detection !== "none" || technique.length > 0;

  const dimmed =
    (layerFilter === "attack" && isTelemetry) ||
    (layerFilter === "telemetry" && !isTelemetry) ||
    (layerFilter === "blindspots" && (isTelemetry || detection === "detected"));

  function commit() {
    if (cancelRef.current) {
      cancelRef.current = false;
      return;
    }
    setEdgeLabel(id, draft.trim());
    setEditingEdge(null);
  }

  const strokeColor = selected
    ? "#ff5a5a"
    : isTelemetry
      ? "#38bdf8"
      : detection === "missed"
        ? "#ff6b6b"
        : detection === "detected"
          ? "#3dce8e"
          : isAccount
            ? "#4f77bd"
            : "#465066";

  const pillText = [label, technique].filter(Boolean).join(" · ") || (isTelemetry ? "Logs" : "Add label");

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        style={{
          stroke: strokeColor,
          strokeWidth: selected ? 2.2 : 1.6,
          strokeDasharray: isTelemetry ? "6 4" : undefined,
          opacity: dimmed ? 0.16 : 1,
          transition: "opacity 150ms ease",
        }}
      />
      {showPill && (
        <EdgeLabelRenderer>
          <div
            className="nodrag nopan"
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: dimmed ? "none" : "all",
              opacity: dimmed ? 0.16 : 1,
              transition: "opacity 150ms ease",
            }}
          >
            {editing ? (
              <input
                autoFocus
                value={draft}
                aria-label="Link label"
                onChange={(event) => setDraft(event.target.value)}
                onBlur={commit}
                onPointerDown={(event) => event.stopPropagation()}
                onKeyDown={(event) => {
                  event.stopPropagation();
                  if (event.key === "Enter") {
                    event.preventDefault();
                    event.currentTarget.blur();
                  }
                  if (event.key === "Escape") {
                    event.preventDefault();
                    cancelRef.current = true;
                    setEditingEdge(null);
                  }
                }}
                className="w-28 rounded-full border border-[#ff3b3b]/80 bg-[#12161d] px-2 py-0.5 text-center text-[10px] text-white outline-none"
              />
            ) : (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setEditingEdge(id);
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium",
                  selected
                    ? "border-[#ff5a5a] bg-[#1a1214] text-white"
                    : isTelemetry
                      ? "border-[#38bdf8]/55 bg-[#0c1d28]/95 text-[#9ee0ff]"
                      : isAccount
                        ? "border-[#5b93ff]/55 bg-[#11192a]/95 text-[#b8d2ff]"
                        : "border-[#343c4c] bg-[#12161d]/95 text-[#d5dbe6]",
                )}
              >
                {detection !== "none" && !isTelemetry && (
                  <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", DETECTION_DOT[detection])} />
                )}
                <span>{pillText}</span>
              </button>
            )}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
