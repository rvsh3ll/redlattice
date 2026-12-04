# RedLattice V2

RedLattice V2 is a local attack-path and home-lab purple-team canvas for one engagement or lab topology. You place hosts, SIEMs/sensors, users, credentials, notes, and basic diagram shapes by hand, draw attack and telemetry links between them, and read footholds and detection visibility off the map. It does not scan, parse tool output, query live SIEMs, or call a model.

## Install

Requirements: Node.js 22+, Rust stable, and the system packages Tauri needs for Linux (webkitgtk and the usual GTK stack). See the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/).

```bash
cd ~/Projects/redlattice-v2
npm install
```

## Run

Desktop app:

```bash
npm run tauri dev
```

Frontend only, in a browser (maps and autosave go to `localStorage`; Export downloads a file):

```bash
npm run dev
```

The Vite dev server listens on port 1420.

Production build of the desktop bundle:

```bash
npm run tauri build
```

`npm run build` typechecks and builds the frontend only.

## Use the map

1. Right-click the canvas to add a host, SIEM (`Splunk`, `Wazuh`, `Elastic`, `Security Onion`, `Sentinel`, `Graylog`), firewall/router, IDS sensor, hypervisor, user, credential, note, or basic shape (`Rectangle`, `Diamond`, `Cloud`). Shapes can also be added from the Shapes button in the bottom zoom bar.
2. Paste with Ctrl+V. An IP becomes a host, a URL becomes a web host, `user:password` or `DOMAIN\user:secret` becomes a credential, `DOMAIN\user` becomes a user, and other text becomes a note. Several structured lines become several nodes.
3. Double-click a card or shape, or select it, to edit fields in the inspector. On hosts, add ports and services (with optional short notes), telemetry visibility (`Logged`, `Partial`, `Blind spot`), log sources (`Sysmon`, `WinEventLog`, `Auditd`, etc.), findings shown on the card, and longer scratch notes.
4. Click **Add User** inside any host card to create a linked User node beside it with an `Account` edge.
5. Drag from a dot on any node or shape. A link menu opens on the left while the wire follows the pointer. Drop the wire on another node, or release and pick a node type, SIEM/lab node, shape, or existing node from that menu. Links support **Attack / Access** (with optional blue detection status, ATT&CK ID, and SPL/Sigma note) and **Telemetry / Logs** (dashed cyan lines with presets like `Sysmon`, `WinEventLog`, `Splunk HEC`, and `Forwarder`).
6. Use the **Layer view** button in the zoom bar to switch between `All layers`, `Attack path`, `Telemetry / SIEM`, and `Blind spots`.
7. Mark one host as the attack host. That card is the starting point and is the only one shown that way.
8. Ctrl+C copies the selection. Ctrl+V pastes those nodes, slightly offset, with the links between them.
9. Save maps inside the app with **Save** or **Maps** to manage multiple named engagements locally (rename, switch, delete, create blank maps, or toggle Auto-save). Export separately to JSON, PNG, SVG, or PDF.

Secrets are masked on the credential card. Map files store them in plain text. Treat map files as sensitive.

## Shortcuts

| Action | How |
| --- | --- |
| Add a node, SIEM, or shape | Right-click the canvas, or use Shapes in the zoom bar |
| Paste text | Ctrl+V, when no field is focused |
| Copy nodes | Ctrl+C, then Ctrl+V |
| Draw a link | Drag from a handle. Drop on empty space to create or pick a node |
| Edit a node, shape, or link | Select it, or double-click |
| Edit a link label | Click the pill, or double-click the line |
| Switch purple-team layer view | Click the Layer view button in the bottom zoom bar |
| Delete | Select, then Delete or Backspace |
| Save current map | Ctrl+S, or **Save** in the top bar |
| Open a JSON file | Ctrl+O, or the map menu |
| Zoom | Scroll, or the zoom bar |
| Pan | Drag empty canvas, or the hand tool |
| Clear selection | Esc |

## Where maps live

In the desktop app, internal saved maps live under `<app_data_dir>/maps/<id>.json` for `dev.redlattice.v2`, with the active working draft in `current.json` and session preferences in `session.json`. Export JSON writes a separate portable file wherever you choose. PNG, SVG, and PDF are pictures of the fitted canvas.

The file shape is documented in [data-model.md](data-model.md).

## Visual Demos & Examples

### Example Engagements
- [IronGate Corp — Multi-Pivot AD Engagement](images/irongate-pentest-engagement.png)
- [Meridian Financial — Red/Purple & Splunk SIEM Engagement](images/meridian-enterprise-engagement.png)

### Walkthrough & Feature GIFs
- [Full Walkthrough](demos/redlattice-v2-demo.gif)
- [01 · Adding Nodes & Smart Paste](demos/01-adding-nodes-and-smart-paste.gif)
- [02 · Drawing Links & Label Presets](demos/02-linking-and-presets.gif)
- [03 · Ports & Services on Host Nodes](demos/03-ports-and-services.gif)
- [04 · Nested Accounts (`Add User`)](demos/04-nested-accounts.gif)
- [05 · Resizable Shapes & VLAN Zones](demos/05-diagram-shapes-and-zones.gif)
- [06 · Purple Team, Splunk SIEM & Telemetry](demos/06-purple-team-siem-telemetry.gif)
- [07 · Saved Maps Manager & Export](demos/07-saved-maps-and-export.gif)

