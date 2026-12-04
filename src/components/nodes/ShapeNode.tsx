import { NodeResizeControl, ResizeControlVariant, type NodeProps } from "@xyflow/react";
import { SHAPE_DEFAULTS, SHAPE_LABEL, type ShapeTone } from "@/lib/domain";
import type { AppNode } from "@/lib/flow";
import { cn } from "@/lib/utils";
import { NodeHandles } from "@/components/nodes/NodeHandles";

const TONES: Record<
  ShapeTone,
  {
    stroke: string;
    selectedStroke: string;
    zoneFill: string;
    shapeFill: string;
    text: string;
    hint: string;
    resizeColor: string;
  }
> = {
  slate: {
    stroke: "#485468",
    selectedStroke: "#9aa3b5",
    zoneFill: "rgba(20, 24, 32, 0.34)",
    shapeFill: "rgba(20, 24, 32, 0.94)",
    text: "text-[#e8eaef]",
    hint: "text-[#7e8796]",
    resizeColor: "#9aa3b5",
  },
  blue: {
    stroke: "#4c8dff",
    selectedStroke: "#8eb4ff",
    zoneFill: "rgba(29, 78, 216, 0.10)",
    shapeFill: "rgba(15, 24, 42, 0.94)",
    text: "text-[#dbe9ff]",
    hint: "text-[#8eb4ff]",
    resizeColor: "#8eb4ff",
  },
  amber: {
    stroke: "#d99b26",
    selectedStroke: "#f0b429",
    zoneFill: "rgba(240, 180, 41, 0.08)",
    shapeFill: "rgba(31, 24, 13, 0.94)",
    text: "text-[#fde9b4]",
    hint: "text-[#f0b429]",
    resizeColor: "#f0b429",
  },
  red: {
    stroke: "#e04848",
    selectedStroke: "#ff6b6b",
    zoneFill: "rgba(255, 77, 77, 0.08)",
    shapeFill: "rgba(34, 15, 18, 0.94)",
    text: "text-[#ffd8d8]",
    hint: "text-[#ff8d8d]",
    resizeColor: "#ff6b6b",
  },
  emerald: {
    stroke: "#29b578",
    selectedStroke: "#5ee0a4",
    zoneFill: "rgba(47, 206, 138, 0.08)",
    shapeFill: "rgba(12, 30, 23, 0.94)",
    text: "text-[#ccf8e2]",
    hint: "text-[#5ee0a4]",
    resizeColor: "#5ee0a4",
  },
};

const CORNER_POSITIONS = ["top-left", "top-right", "bottom-left", "bottom-right"] as const;
const LINE_POSITIONS = ["top", "right", "bottom", "left"] as const;

export function ShapeNode({ data, selected }: NodeProps<AppNode>) {
  if (data.kind !== "shape") return null;
  const tone = TONES[data.tone];
  const defaults = SHAPE_DEFAULTS[data.shape];
  const label = data.label.trim() || SHAPE_LABEL[data.shape];
  const isPlaceholder = !data.label.trim();
  const stroke = selected ? tone.selectedStroke : tone.stroke;

  return (
    <div
      role="group"
      aria-label={`${SHAPE_LABEL[data.shape]} ${label}`}
      className="relative h-full w-full"
    >
      {selected && (
        <>
          {LINE_POSITIONS.map((position) => (
            <NodeResizeControl
              key={position}
              position={position}
              variant={ResizeControlVariant.Line}
              minWidth={defaults.minWidth}
              minHeight={defaults.minHeight}
              color={tone.resizeColor}
              style={{ zIndex: 4, borderColor: tone.resizeColor, opacity: 0.45 }}
            />
          ))}
          {CORNER_POSITIONS.map((position) => (
            <NodeResizeControl
              key={position}
              position={position}
              variant={ResizeControlVariant.Handle}
              minWidth={defaults.minWidth}
              minHeight={defaults.minHeight}
              color={tone.resizeColor}
              style={{
                zIndex: 5,
                width: 9,
                height: 9,
                borderRadius: 2,
                borderColor: "#0b0d11",
                backgroundColor: tone.resizeColor,
              }}
            />
          ))}
        </>
      )}

      <NodeHandles />

      {data.shape === "rectangle" && (
        <div
          className="flex h-full w-full flex-col rounded-xl border-[1.5px] border-dashed px-3 py-2"
          style={{
            borderColor: stroke,
            backgroundColor: tone.zoneFill,
            boxShadow: selected ? `0 0 0 1px ${tone.selectedStroke}44` : undefined,
          }}
        >
          <span
            className={cn(
              "inline-flex w-fit max-w-full truncate rounded bg-[#0b0d11]/85 px-2 py-0.5 text-xs font-semibold tracking-wide",
              isPlaceholder ? tone.hint : tone.text,
            )}
          >
            {label}
          </span>
        </div>
      )}

      {data.shape === "diamond" && (
        <div className="relative flex h-full w-full items-center justify-center">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <polygon
              points="50,2 98,50 50,98 2,50"
              fill={tone.shapeFill}
              stroke={stroke}
              strokeWidth={selected ? 2 : 1.5}
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <div className="relative z-10 max-w-[68%] text-center">
            <p className={cn("line-clamp-3 text-xs leading-snug font-semibold break-words", isPlaceholder ? tone.hint : tone.text)}>
              {label}
            </p>
          </div>
        </div>
      )}

      {data.shape === "cloud" && (
        <div className="relative flex h-full w-full items-center justify-center">
          <svg
            viewBox="0 0 200 120"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <path
              d="M 42 104 C 16 104 6 82 14 63 C 19 51 30 46 39 46 C 43 24 64 13 85 21 C 96 6 128 6 142 29 C 164 26 184 42 186 64 C 195 79 184 104 159 104 Z"
              fill={tone.shapeFill}
              stroke={stroke}
              strokeWidth={selected ? 2 : 1.5}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <div className="relative z-10 max-w-[70%] pt-2 text-center">
            <p className={cn("line-clamp-3 text-xs leading-snug font-semibold break-words", isPlaceholder ? tone.hint : tone.text)}>
              {label}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
