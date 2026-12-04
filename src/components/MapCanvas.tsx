import { useEffect, useRef, useState } from "react";
import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  ReactFlow,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
} from "@xyflow/react";
import { Check, Cloud, Crosshair, Diamond, Hand, Layers, Minus, Plus, Shapes, Square } from "lucide-react";
import type { AppEdge, AppNode } from "@/lib/flow";
import { edgeTypes, nodeTypes } from "@/components/flow-types";
import { CanvasMenu, type MenuState } from "@/components/chrome/CanvasMenu";
import { LinkMenu, type LinkMenuHandle } from "@/components/chrome/LinkMenu";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { SHAPE_DEFAULTS, SHAPE_TEMPLATES, type LayerFilter, type ShapeType, type TemplateId } from "@/lib/domain";
import { classifyPaste, dataFromClassified, parseClip } from "@/lib/paste";
import { useMapStore } from "@/store/map-store";

function ShapeIcon({ shape }: { shape: ShapeType }) {
  if (shape === "diamond") return <Diamond className="h-3.5 w-3.5 text-[#f0b429]" />;
  if (shape === "cloud") return <Cloud className="h-3.5 w-3.5 text-[#8eb4ff]" />;
  return <Square className="h-3.5 w-3.5 text-[#9aa3b5]" />;
}

const LAYER_OPTIONS: { id: LayerFilter; label: string; hint: string }[] = [
  { id: "all", label: "All layers", hint: "Attack + Telemetry" },
  { id: "attack", label: "Attack path", hint: "Hide SIEM noise" },
  { id: "telemetry", label: "Telemetry / SIEM", hint: "Logs & sensors" },
  { id: "blindspots", label: "Blind spots", hint: "Missed / unlogged" },
];

export function MapCanvas() {
  const nodes = useMapStore((state) => state.nodes);
  const edges = useMapStore((state) => state.edges);
  const layerFilter = useMapStore((state) => state.layerFilter);
  const setLayerFilter = useMapStore((state) => state.setLayerFilter);
  const onNodesChange = useMapStore((state) => state.onNodesChange);
  const onEdgesChange = useMapStore((state) => state.onEdgesChange);
  const onConnect = useMapStore((state) => state.onConnect);
  const viewEpoch = useMapStore((state) => state.viewEpoch);
  const ready = useMapStore((state) => state.ready);
  const { screenToFlowPosition, fitView, zoomIn, zoomOut } = useReactFlow();
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [hand, setHand] = useState(false);
  const [zoom, setZoom] = useState(1);
  const suppressPaneClick = useRef(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const linkMenuRef = useRef<LinkMenuHandle>(null);

  useEffect(() => {
    if (!ready || useMapStore.getState().nodes.length === 0) return;
    const handle = window.setTimeout(() => {
      void fitView({ padding: 0.28, duration: 250, maxZoom: 1 });
    }, 40);
    return () => window.clearTimeout(handle);
  }, [ready, viewEpoch, fitView]);

  function place(template: TemplateId, point: { x: number; y: number }) {
    useMapStore.getState().addTemplate(template, screenToFlowPosition(point));
    setMenu(null);
  }

  function placeShapeInView(shape: ShapeType, template: TemplateId) {
    const bounds = frameRef.current?.getBoundingClientRect();
    const center = screenToFlowPosition({
      x: bounds ? bounds.left + bounds.width / 2 : window.innerWidth / 2,
      y: bounds ? bounds.top + bounds.height / 2 : window.innerHeight / 2,
    });
    const defaults = SHAPE_DEFAULTS[shape];
    useMapStore.getState().addTemplate(template, {
      x: Math.round(center.x - defaults.width / 2),
      y: Math.round(center.y - defaults.height / 2),
    });
    useMapStore.getState().requestFocus();
  }

  useEffect(() => {
    function onPaste(event: ClipboardEvent) {
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      const text = event.clipboardData?.getData("text/plain") ?? "";
      const clip = parseClip(text) ?? (text.trim() ? null : useMapStore.getState().clipboard);
      const bounds = document.querySelector(".react-flow")?.getBoundingClientRect();
      const origin = screenToFlowPosition({
        x: bounds ? bounds.left + bounds.width / 2 - 110 : window.innerWidth / 2,
        y: bounds ? bounds.top + bounds.height / 2 - 40 : window.innerHeight / 2,
      });
      if (clip) {
        event.preventDefault();
        useMapStore.getState().pasteClip(clip);
        return;
      }
      const items = classifyPaste(text).map(dataFromClassified);
      if (items.length === 0) return;
      event.preventDefault();
      useMapStore.getState().addNodes(items, origin);
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [screenToFlowPosition]);

  return (
    <div ref={frameRef} className="relative h-full w-full">
      <ReactFlow<AppNode, AppEdge>
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        forceColorMode="dark"
        connectionMode={ConnectionMode.Loose}
        connectionRadius={20}
        connectionLineStyle={{ stroke: "#ff5a5a", strokeWidth: 1.8 }}
        isValidConnection={(connection: Connection | Edge) => connection.source !== connection.target}
        deleteKeyCode={null}
        zoomOnDoubleClick={false}
        minZoom={0.35}
        maxZoom={1.75}
        panOnScroll
        selectionOnDrag={false}
        nodesDraggable={!hand}
        panOnDrag={hand ? true : [1]}
        nodeDragThreshold={1}
        className={hand ? "hand-mode" : undefined}
        proOptions={{ hideAttribution: true }}
        onMove={(_, viewport) => setZoom(viewport.zoom)}
        onPaneClick={() => {
          if (suppressPaneClick.current) return;
          setMenu(null);
          linkMenuRef.current?.hide();
        }}
        onPaneContextMenu={(event) => {
          event.preventDefault();
          setMenu({ mode: "canvas", x: event.clientX, y: event.clientY });
        }}
        onNodeContextMenu={(event, node: Node) => {
          event.preventDefault();
          useMapStore.getState().selectOnlyNode(node.id);
          setMenu({ mode: "node", x: event.clientX, y: event.clientY, nodeId: node.id });
        }}
        onNodeDoubleClick={(_, node) => {
          useMapStore.getState().selectOnlyNode(node.id);
          useMapStore.getState().requestFocus();
        }}
        onConnectStart={(_event, params) => {
          if (!params.nodeId) return;
          suppressPaneClick.current = true;
          frameRef.current?.classList.add("is-connecting");
          linkMenuRef.current?.show(
            { sourceId: params.nodeId, sourceHandle: params.handleId },
            false,
          );
        }}
        onConnectEnd={(_event, state) => {
          frameRef.current?.classList.remove("is-connecting");
          const fromId = state.fromNode?.id;
          const toId = state.toNode?.id ?? null;
          const linked = Boolean(fromId && toId && fromId !== toId);
          window.setTimeout(() => {
            suppressPaneClick.current = false;
          }, 0);
          if (!fromId || linked) {
            linkMenuRef.current?.hide();
            return;
          }
          linkMenuRef.current?.show(
            {
              sourceId: fromId,
              sourceHandle: state.fromHandle?.id ?? null,
            },
            true,
          );
        }}
        onEdgeDoubleClick={(_, edge) => useMapStore.getState().setEditingEdge(edge.id)}
        onEdgeClick={() => {
          setMenu(null);
          linkMenuRef.current?.hide();
        }}
      >
        <Background variant={BackgroundVariant.Dots} gap={22} size={1.15} color="#242b38" />
        {nodes.length === 0 && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="max-w-sm text-center">
              <p className="text-sm text-[#c5cad6]">No hosts on this map</p>
              <p className="mt-1 text-xs text-[#7e8796]">Right-click to add a node, SIEM, or shape, or paste an IP, a login, or a note.</p>
            </div>
          </div>
        )}
      </ReactFlow>
      <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center">
        <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-[#2a3140] bg-[#141820]/95 px-1.5 py-1 shadow-xl">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant={hand ? "subtle" : "ghost"} size="icon" aria-label="Pan tool" aria-pressed={hand} onClick={() => setHand((value) => !value)}>
                <Hand className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Pan</TooltipContent>
          </Tooltip>
          <Button variant="ghost" size="icon" aria-label="Zoom out" onClick={() => void zoomOut()}>
            <Minus className="h-4 w-4" />
          </Button>
          <span className="w-12 text-center font-mono text-[11px] text-[#c5cad6]">{Math.round(zoom * 100)}%</span>
          <Button variant="ghost" size="icon" aria-label="Zoom in" onClick={() => void zoomIn()}>
            <Plus className="h-4 w-4" />
          </Button>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Fit map" onClick={() => void fitView({ padding: 0.28, duration: 250 })}>
                <Crosshair className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Fit map</TooltipContent>
          </Tooltip>
          <div className="mx-0.5 h-4 w-px bg-[#2a3140]" />
          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Add shape">
                    <Shapes className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent>Add shape</TooltipContent>
            </Tooltip>
            <DropdownMenuContent side="top" align="end" sideOffset={10} className="w-56">
              <DropdownMenuLabel>Shapes</DropdownMenuLabel>
              {SHAPE_TEMPLATES.map((item) => (
                <DropdownMenuItem key={item.id} onSelect={() => placeShapeInView(item.shape, item.id)}>
                  <ShapeIcon shape={item.shape} />
                  <span className="flex-1">{item.label}</span>
                  <span className="text-[10px] text-[#7e8796]">{item.hint}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant={layerFilter !== "all" ? "subtle" : "ghost"}
                    size="icon"
                    aria-label="Layer view"
                    className="relative"
                  >
                    <Layers className="h-4 w-4" />
                    {layerFilter !== "all" && (
                      <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#38bdf8]" />
                    )}
                  </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent>Layer view</TooltipContent>
            </Tooltip>
            <DropdownMenuContent side="top" align="end" sideOffset={10} className="w-60">
              <DropdownMenuLabel>Purple team view</DropdownMenuLabel>
              {LAYER_OPTIONS.map((item) => (
                <DropdownMenuItem key={item.id} onSelect={() => setLayerFilter(item.id)}>
                  <Check className={`h-3.5 w-3.5 ${layerFilter === item.id ? "text-[#38bdf8] opacity-100" : "opacity-0"}`} />
                  <span className="flex-1">{item.label}</span>
                  <span className="text-[10px] text-[#7e8796]">{item.hint}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      {menu && (
        <CanvasMenu
          menu={menu}
          onClose={() => setMenu(null)}
          onPlace={(template) => place(template, { x: menu.x, y: menu.y })}
        />
      )}
      <LinkMenu
        ref={linkMenuRef}
        onCreate={(template, draft) => {
          const bounds = document.querySelector(".react-flow")?.getBoundingClientRect();
          const origin = screenToFlowPosition({
            x: bounds ? bounds.left + bounds.width / 2 : window.innerWidth / 2,
            y: bounds ? bounds.top + 120 + useMapStore.getState().nodes.length * 24 : 160,
          });
          const id = useMapStore.getState().addTemplate(template, origin);
          useMapStore.getState().onConnect({
            source: draft.sourceId,
            target: id,
            sourceHandle: draft.sourceHandle,
            targetHandle: "left",
          });
          linkMenuRef.current?.hide();
        }}
      />
    </div>
  );
}
