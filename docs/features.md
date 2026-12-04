# Features

V2 is the manual map. Speed of editing and a readable canvas come first.

## Canvas

- Pan, zoom, and drag cards and shapes on a free-form canvas.
- Dot grid, dark background, custom cards. The default React Flow node chrome is not used.
- Zoom bar with pan tool, zoom out, percent, zoom in, fit, minimal Shapes menu, and a Purple team layer view menu.
- Empty canvas tells you to right-click or paste.
- There is no permanent add rail.

## Adding nodes and shapes

- Right-click the canvas:
  - Core nodes: attack host, Windows host, workstation, domain controller, Linux host, web host, generic host, user, credential, note.
  - **Lab & Purple**: SIEM (`Splunk` preset with ports `8000` & `9997`, plus quick switches for `Wazuh`, `Elastic`, `Security Onion`, `Sentinel`, `Graylog`), Firewall / Router (`pfSense`, `OPNsense`, `VyOS`, etc.), IDS / Sensor (`Suricata`, `Zeek`, `Velociraptor`), and Hypervisor / Lab (`Proxmox`, `ESXi`, `VMware`).
  - Shapes: Rectangle, Diamond, Cloud.
- Minimal Shapes button in the bottom zoom bar adds a Rectangle, Diamond, or Cloud centered in view.
- Ctrl+V pastes text into nodes. An IP becomes a generic host. A URL becomes a web host. `user:password`, `DOMAIN\user:secret`, and a 32-character hex hash become credentials. `DOMAIN\user` and `user@domain` become users. Anything else becomes a note. If every line is plain text, the paste is one note. If any line is structured, each line becomes its own node.
- Drag a handle onto empty canvas. A menu offers create-and-link (including Lab & Purple nodes and shapes), or link to a node already on the map.
- Ctrl+C copies the selected nodes and the links between them. Ctrl+V pastes copies, shifted down and right. A pasted attack host does not steal the starting-point mark.

## Nodes

- Host, user, credential, note, and basic diagram shapes. Each host profile has its own icon and accent: Windows logo, monitor, domain controller, Tux, globe, SIEM activity badge, firewall shield, sensor radar, hypervisor layers, or a generic server.
- The attack host is the engagement starting point. It uses a crosshair, a Start label, and an amber glow. Only one host keeps that mark.
- Select a card or shape to edit it in the floating inspector. Double-click focuses the first field.
- Host cards show type, hostname, IP, and status without opening the editor.
- Short findings render on the host card (three lines, then a "+N more").
- Longer host notes stay in the inspector so the attack path stays scannable.
- Right-click a host to add a user account, set Untouched, Foothold, or Compromised, toggle Target, set or clear the attack host, duplicate, or delete.

## Ports & services on hosts

- Every host supports one or more ports/services, each with a port number, service name (quick-fill presets for SMB, RDP, HTTP, HTTPS, SSH, WinRM, and custom names), and an optional short note.
- Host cards show ports in a compact badge strip (`445 SMB`) with a toggle to expand full port details and notes inline when needed.
- Click **+ Port** on the host card or edit entries directly in the inspector to add, edit, or delete any port entry.
- All port entries are persisted in the map JSON.

## Purple team visibility, telemetry & SIEM tracking

- **Telemetry visibility on hosts**: optionally mark any host as `Logged`, `Partial`, or `Blind spot`, and tag active log sources (`Sysmon`, `WinEventLog`, `PowerShell`, `Auditd`, `Firewall`, `Suricata`, `Zeek`, `NetFlow`, or custom tags like `Splunk UF`). Cards stay clean when `Unset`.
- **Attack vs. Telemetry links**:
  - **Attack / Access** links render as solid wires and support blue detection status (`Detected`, `Logged`, `Missed`), an optional MITRE ATT&CK technique ID (shown on the pill, e.g. `SMB · T1021.002`), and a Detection / SPL / Sigma note in the inspector.
  - **Telemetry / Logs** links render as dashed cyan lines (`Sysmon`, `WinEventLog`, `Syslog`, `Splunk HEC`, `Forwarder`, `Wazuh Agent`, `NetFlow`, `Mirror / TAP`) with an optional index/forwarder note. Connecting directly to/from a SIEM or Sensor defaults new links to `Telemetry`.
- **Layer view filter**: switch between `All layers`, `Attack path`, `Telemetry / SIEM`, and `Blind spots` from the bottom zoom pill to focus on red-team hops, log pipelines, or visibility gaps.
- **Home lab zone presets**: Rectangle shapes include one-click zone presets (`Attacker / WAN`, `DMZ VLAN`, `Corp AD VLAN`, `SOC / SIEM VLAN`, `Proxmox Lab Host`) in the inspector.

## Nested accounts on hosts

- Every host card includes an **Add User** action (also available in the host context menu and inspector).
- Clicking **Add User** automatically creates a new `User` node beside the host and links it to the host with an `Account` edge, then focuses the username field in the inspector.
- Created accounts are full `User` nodes (username, domain, privilege, notes) and work seamlessly alongside standalone `User` nodes.

## Basic shapes

- **Rectangle**: translucent dashed container for grouping hosts, subnets, VLANs, or home-lab zones (sits behind cards and links when unselected).
- **Diamond**: decision points or detection checkpoints in an attack path.
- **Cloud**: external networks, WAN/internet boundaries, or attacker infrastructure.
- Shapes are movable, resizable from their corners and edges when selected, support an inner label, tone accent, and notes in the inspector, and connect with edges via four-sided handles like any card.

## Links

- Drag from any handle to any other card or shape.
- Starting a drag opens the link menu on the left. It stays out of the pointer so the wire can drop on a node. If you release on empty canvas, the menu stays and you can create a linked node/shape or pick one already on the map.
- Optional label. Attack presets: Pivot, Admin Access, Has Credential, Account, SMB, RDP, SSH, WinRM, HTTP. Telemetry presets: Sysmon, WinEventLog, Syslog, Splunk HEC, Forwarder, Wazuh Agent, NetFlow, Mirror / TAP. Any other text is a custom label.
- Click the label or double-click the line to rename it. Delete removes the selected link.
- Several links between the same pair are allowed.

## Status and icons

- Windows, workstation, domain controller, Linux, web, SIEM, firewall, sensor, hypervisor, and generic hosts stay recognizable after the status color changes. The type label and icon stay. Foothold turns the border green. Compromised turns it red.
- Target is a gold badge. Target does not erase progress or the attack-host mark.
- Users show privilege. High is gold, Admin is red.
- Credentials show a key, the type, the account, and a masked secret.

## Templates

Templates only pre-fill the icon and a couple of fields. They live on the right-click menu and on the drop-to-create menu. They do not create a whole engagement.

## Internal map library & persistence

- Save multiple named maps locally inside the app (**Save** or **Maps** in the top bar).
- View the saved maps list with map name, node count, and last modified time.
- Switch smoothly between saved maps, create a new blank map, save copies under a new name, rename maps inline, or delete maps with confirmation.
- Optional lightweight **Auto-save** toggle (enabled by default; can be turned off from the Saved Maps dialog or top-right menu).
- Prompts for confirmation if there are unsaved changes (or an unnamed map with nodes) before switching maps, opening a disk file, or starting a blank map.
- Export remains available separately for JSON, PNG, SVG, and PDF.
- Ctrl+S saves the active internal map (or asks for a name on first save, or saves back to an opened external `.json` path). Ctrl+O opens a `.json` file from disk.

## Summary

The bottom bar shows the engagement name (editable), and counts for hosts, users, credentials, and notes, plus a compact `Blind spots` or `Logged` counter whenever purple-team telemetry or SIEM nodes are present.

## Not in V2

- No model or suggestion engine.
- No live Splunk/SIEM API queries, Sigma engines, or automated nmap/BloodHound/log parsing.
- No path finding or scoring.
- No accounts, sharing, or extra pages.
