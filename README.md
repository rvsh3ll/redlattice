# RedLattice

A local attack-path and purple-team canvas. Draw the engagement by hand: hosts, accounts, credentials, detection coverage, and the lanes between them.

![RedLattice V2 walkthrough](docs/demos/redlattice-v2-demo.gif)

## What is RedLattice?

RedLattice is a desktop map for one engagement or home-lab exercise. You place the hosts, users, credentials, notes, and diagram shapes yourself, then draw the attack path and the log path on the same canvas.

It does not scan, parse tool output, query a SIEM, or call a model. The map is the notebook. Secrets stay masked on the card and plain in the file, so treat saved maps as sensitive.

## Features

- Dark free-form canvas. Add nodes from a right-click, a paste, or by dropping a new link on empty space.
- Host profiles for Windows, workstations, domain controllers, Linux, web apps, generic hosts, and an attack start. Only one host keeps the start mark.
- Smart paste. An IP becomes a host, a URL becomes a web host, `user:password` or `DOMAIN\user:secret` becomes a credential, `DOMAIN\user` or `user@domain` becomes a user, and other text becomes a note.
- Ports and services on the host card, with presets for SMB, RDP, HTTP, HTTPS, SSH, and WinRM.
- Nested accounts. **Add User** drops a real user node beside the host and links it with an Account edge.
- Link labels for attack paths (Pivot, Admin Access, SMB, RDP, WinRM, and others) and telemetry (Sysmon, WinEventLog, Splunk HEC, and others). Attack links can carry a detection mark and an ATT&CK id.
- Status you can read at a glance: Untouched, Foothold, Compromised, plus a separate Target badge.
- Purple-team layer. Mark a host Logged, Partial, or Blind spot, draw dashed telemetry links to a SIEM or sensor, and filter the canvas to the attack path, the log path, or the blind spots.
- Lab nodes for Splunk and other SIEMs, firewalls, IDS sensors, and hypervisors, plus rectangle, diamond, and cloud shapes for VLANs and boundaries.
- A local library of named maps, with rename, switch, delete, and optional auto-save.
- Export the map as JSON, or the fitted canvas as PNG, SVG, or PDF.

## Screenshots

IronGate, a multi-pivot Active Directory engagement.

![IronGate Corp multi-pivot engagement](docs/images/irongate-pentest-engagement.png)

Meridian Financial, a red and purple exercise with Splunk in the picture.

![Meridian Financial purple-team engagement](docs/images/meridian-enterprise-engagement.png)

## Walkthrough

Paste an address, a login, or a note, or add a node from the canvas menu.

![Adding nodes and smart paste](docs/demos/01-adding-nodes-and-smart-paste.gif)

Draw a link and pick a label.

![Linking nodes and label presets](docs/demos/02-linking-and-presets.gif)

Put ports and services on the host.

![Ports and services](docs/demos/03-ports-and-services.gif)

Add an account from the host card.

![Nested accounts](docs/demos/04-nested-accounts.gif)

Group a VLAN, mark a decision, or draw the edge of the network.

![Diagram shapes and zones](docs/demos/05-diagram-shapes-and-zones.gif)

Show what the SIEM can see, and what it cannot.

![Purple team, SIEM, and telemetry](docs/demos/06-purple-team-siem-telemetry.gif)

Keep more than one engagement, then export the one you want to share.

![Saved maps and export](docs/demos/07-saved-maps-and-export.gif)

## Tech stack

- [Tauri 2](https://v2.tauri.app/) desktop shell
- React 19 and TypeScript
- Vite and Tailwind CSS
- [@xyflow/react](https://reactflow.dev/) for the canvas
- Zustand for map state
- Map files are JSON, version 1

## Development

Requirements: Node.js 22+, a stable Rust toolchain, and the Linux packages Tauri needs (webkitgtk and the usual GTK stack). See the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/).

```bash
npm install
npm run tauri dev
```

Frontend only, in a browser. Maps and auto-save go to `localStorage`. Export downloads a file.

```bash
npm run dev
```

The Vite dev server listens on port 1420.

```bash
npm run tauri build
```

`npm run build` typechecks and builds the frontend only.

## Documentation

Install, shortcuts, and where maps live are in [docs/README.md](docs/README.md).

| Doc | What it covers |
| --- | --- |
| [Features](docs/features.md) | Canvas behavior, nodes, links, purple-team view |
| [Architecture](docs/architecture.md) | Tauri shell, store, and save flow |
| [Data model](docs/data-model.md) | JSON shape for hosts, edges, and shapes |
| [Decisions](docs/decisions.md) | Why the map stays manual |

## License

[MIT](LICENSE)
