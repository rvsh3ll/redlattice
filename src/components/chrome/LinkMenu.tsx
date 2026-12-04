import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { LAB_TEMPLATES, SHAPE_TEMPLATES, TEMPLATES, nodeLabel, type TemplateId } from "@/lib/domain";
import { useMapStore } from "@/store/map-store";

export type LinkDraft = {
  sourceId: string;
  sourceHandle: string | null;
};

export type LinkMenuHandle = {
  show: (draft: LinkDraft, interactive: boolean) => void;
  hide: () => void;
};

export const LinkMenu = forwardRef<LinkMenuHandle, { onCreate: (template: TemplateId, draft: LinkDraft) => void }>(
  function LinkMenu({ onCreate }, ref) {
    const nodes = useMapStore((state) => state.nodes);
    const root = useRef<HTMLDivElement>(null);
    const draft = useRef<LinkDraft | null>(null);
    const [hint, setHint] = useState("Drop on a node, or release to pick");
    const [interactive, setInteractive] = useState(false);

    useImperativeHandle(ref, () => ({
      show(next, canClick) {
        draft.current = next;
        setHint(canClick ? "Link this wire" : "Drop on a node, or release to pick");
        setInteractive(canClick);
        const el = root.current;
        if (!el) return;
        el.hidden = false;
        el.style.pointerEvents = canClick ? "auto" : "none";
      },
      hide() {
        draft.current = null;
        setInteractive(false);
        if (root.current) root.current.hidden = true;
      },
    }));

    const others = draft.current ? nodes.filter((node) => node.id !== draft.current?.sourceId) : nodes;

    return (
      <div
        ref={root}
        hidden
        role="menu"
        className="absolute top-3 left-3 z-30 max-h-[min(70vh,520px)] w-56 overflow-y-auto rounded-lg border border-[#2a3140] bg-[#161b22]/95 p-1 text-sm shadow-xl"
        style={{ pointerEvents: interactive ? "auto" : "none" }}
      >
        <p className="px-2 pt-1 pb-0.5 text-[10px] font-semibold tracking-[0.14em] text-[#9aa3b5] uppercase">{hint}</p>
        <p className="px-2 py-1 text-[10px] font-semibold tracking-[0.14em] text-[#7e8796] uppercase">Create and link</p>
        {TEMPLATES.map((item) => (
          <button
            key={item.id}
            type="button"
            role="menuitem"
            className="flex w-full rounded-md px-2 py-1.5 text-left text-[#e8eaef] hover:bg-white/10"
            onClick={() => {
              const current = draft.current;
              if (!current) return;
              onCreate(item.id, current);
            }}
          >
            {item.label}
          </button>
        ))}
        <p className="mt-1 px-2 py-1 text-[10px] font-semibold tracking-[0.14em] text-[#7e8796] uppercase">Lab &amp; Purple</p>
        {LAB_TEMPLATES.map((item) => (
          <button
            key={item.id}
            type="button"
            role="menuitem"
            className="flex w-full rounded-md px-2 py-1.5 text-left text-[#e8eaef] hover:bg-white/10"
            onClick={() => {
              const current = draft.current;
              if (!current) return;
              onCreate(item.id, current);
            }}
          >
            {item.label}
          </button>
        ))}
        <p className="mt-1 px-2 py-1 text-[10px] font-semibold tracking-[0.14em] text-[#7e8796] uppercase">Shapes</p>
        {SHAPE_TEMPLATES.map((item) => (
          <button
            key={item.id}
            type="button"
            role="menuitem"
            className="flex w-full rounded-md px-2 py-1.5 text-left text-[#e8eaef] hover:bg-white/10"
            onClick={() => {
              const current = draft.current;
              if (!current) return;
              onCreate(item.id, current);
            }}
          >
            {item.label}
          </button>
        ))}
        {others.length > 0 && (
          <>
            <p className="mt-1 px-2 py-1 text-[10px] font-semibold tracking-[0.14em] text-[#7e8796] uppercase">Link to</p>
            {others.map((node) => (
              <button
                key={node.id}
                type="button"
                role="menuitem"
                className="flex w-full truncate rounded-md px-2 py-1.5 text-left text-[#e8eaef] hover:bg-white/10"
                onClick={() => {
                  const current = draft.current;
                  if (!current || node.id === current.sourceId) return;
                  useMapStore.getState().onConnect({
                    source: current.sourceId,
                    target: node.id,
                    sourceHandle: current.sourceHandle,
                    targetHandle: "left",
                  });
                  if (root.current) root.current.hidden = true;
                  draft.current = null;
                  setInteractive(false);
                }}
              >
                {nodeLabel(node.data)}
              </button>
            ))}
          </>
        )}
      </div>
    );
  },
);
