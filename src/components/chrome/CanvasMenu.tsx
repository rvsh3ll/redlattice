import { useEffect, type ReactNode } from "react";
import { Activity, Cloud, Diamond, Layers, Radar, Shield, Square } from "lucide-react";
import {
  LAB_TEMPLATES,
  SHAPE_TEMPLATES,
  STATUS_LABEL,
  TEMPLATES,
  type HostProfile,
  type HostStatus,
  type ShapeType,
  type TemplateId,
} from "@/lib/domain";
import { useMapStore } from "@/store/map-store";

export type MenuState =
  | { mode: "canvas"; x: number; y: number }
  | { mode: "node"; x: number; y: number; nodeId: string };

function ShapeGlyph({ shape }: { shape: ShapeType }) {
  if (shape === "diamond") return <Diamond className="h-3.5 w-3.5 text-[#f0b429]" />;
  if (shape === "cloud") return <Cloud className="h-3.5 w-3.5 text-[#8eb4ff]" />;
  return <Square className="h-3.5 w-3.5 text-[#9aa3b5]" />;
}

function LabGlyph({ profile }: { profile: HostProfile }) {
  if (profile === "siem") return <Activity className="h-3.5 w-3.5 text-[#7dd3fc]" />;
  if (profile === "firewall") return <Shield className="h-3.5 w-3.5 text-[#fdba74]" />;
  if (profile === "sensor") return <Radar className="h-3.5 w-3.5 text-[#5eead4]" />;
  return <Layers className="h-3.5 w-3.5 text-[#c4b5fd]" />;
}

export function CanvasMenu({
  menu,
  onClose,
  onPlace,
}: {
  menu: MenuState;
  onClose: () => void;
  onPlace: (template: TemplateId) => void;
}) {
  const node = useMapStore((state) => (menu.mode === "node" ? state.nodes.find((item) => item.id === menu.nodeId) : undefined));

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const left = Math.max(8, Math.min(menu.x, window.innerWidth - 248));
  const top = Math.max(8, Math.min(menu.y, window.innerHeight - 520));

  return (
    <>
      <button type="button" aria-label="Close menu" className="fixed inset-0 z-40 cursor-default" onClick={onClose} onContextMenu={(event) => { event.preventDefault(); onClose(); }} />
      <div
        role="menu"
        className="fixed z-50 max-h-[78vh] w-60 overflow-y-auto rounded-lg border border-[#2a3140] bg-[#161b22] p-1 text-sm shadow-xl"
        style={{ left, top }}
      >
        {menu.mode === "canvas" && (
          <>
            {TEMPLATES.map((item) => (
              <MenuButton key={item.id} onClick={() => onPlace(item.id)}>
                {item.label}
              </MenuButton>
            ))}
            <div className="my-1 h-px bg-[#2a3140]" />
            <p className="px-2 py-1 text-[10px] font-semibold tracking-[0.14em] text-[#7e8796] uppercase">Lab &amp; Purple</p>
            {LAB_TEMPLATES.map((item) => (
              <MenuButton key={item.id} onClick={() => onPlace(item.id)}>
                <span className="flex w-full items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <LabGlyph profile={item.profile} />
                    {item.label}
                  </span>
                </span>
              </MenuButton>
            ))}
            <div className="my-1 h-px bg-[#2a3140]" />
            <p className="px-2 py-1 text-[10px] font-semibold tracking-[0.14em] text-[#7e8796] uppercase">Shapes</p>
            {SHAPE_TEMPLATES.map((item) => (
              <MenuButton key={item.id} onClick={() => onPlace(item.id)}>
                <span className="flex w-full items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <ShapeGlyph shape={item.shape} />
                    {item.label}
                  </span>
                  <span className="text-[10px] text-[#7e8796]">{item.hint}</span>
                </span>
              </MenuButton>
            ))}
          </>
        )}
        {menu.mode === "node" && node && (
          <>
            {node.data.kind === "host" && (
              <MenuButton
                onClick={() => {
                  useMapStore.getState().addHostAccount(node.id);
                  onClose();
                }}
              >
                Add user account
              </MenuButton>
            )}
            {node.data.kind === "host" &&
              (Object.keys(STATUS_LABEL) as HostStatus[]).map((status) => (
                <MenuButton
                  key={status}
                  onClick={() => {
                    useMapStore.getState().updateNode(node.id, { status });
                    onClose();
                  }}
                >
                  Mark {STATUS_LABEL[status].toLowerCase()}
                </MenuButton>
              ))}
            {node.data.kind === "host" && (
              <MenuButton
                onClick={() => {
                  useMapStore.getState().updateNode(node.id, { target: !node.data.target });
                  onClose();
                }}
              >
                {node.data.target ? "Clear target" : "Mark as target"}
              </MenuButton>
            )}
            {node.data.kind === "host" && (
              <MenuButton
                onClick={() => {
                  useMapStore.getState().updateNode(node.id, { attack: !node.data.attack });
                  onClose();
                }}
              >
                {node.data.attack ? "Clear attack host" : "Set as attack host"}
              </MenuButton>
            )}
            <MenuButton
              onClick={() => {
                useMapStore.getState().duplicateNode(node.id);
                onClose();
              }}
            >
              Duplicate
            </MenuButton>
            <MenuButton
              danger
              onClick={() => {
                useMapStore.getState().selectOnlyNode(node.id);
                useMapStore.getState().deleteSelected();
                onClose();
              }}
            >
              Delete
            </MenuButton>
          </>
        )}
      </div>
    </>
  );
}

function MenuButton({ children, onClick, danger = false }: { children: ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={
        danger
          ? "flex w-full rounded-md px-2 py-1.5 text-left text-[#ff8d8d] hover:bg-white/10"
          : "flex w-full rounded-md px-2 py-1.5 text-left text-[#e8eaef] hover:bg-white/10"
      }
    >
      {children}
    </button>
  );
}
