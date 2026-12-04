# Decisions

## A new app, not an upgrade of an older tree

V2 is a manual progress map. Keeping it in a fresh project avoids dragging along parsers, a database, and screens that the brief explicitly leaves out.

## JSON files in app data instead of SQLite

The whole product is one document per engagement: nodes, edges, and a name. Storing internal saved maps as pretty-printed JSON files under `<app_data_dir>/maps/<id>.json` keeps every map easy to copy, inspect, and export with zero schema migration overhead, while atomic `.tmp` renames and filesystem timestamps give reliable metadata without a separate index file that could go out of sync.

## Target is a mark, not a fourth status

The brief lists Untouched, Foothold, Compromised, and Target. During an engagement the objective is often also the host you just got onto. One status field would force a choice and hide either the progress or the objective. Status stays the progress (`untouched`, `foothold`, `compromised`). `target` is a separate flag. The card shows both.

## Findings and ports on the host card, not child graph nodes

Child nodes for every port or finding would turn the attack path into noise. A host keeps a compact port/service strip (expandable for port notes) and up to three findings directly on the card, while full port editing and longer scratch notes stay in the inspector.

## Purple team visibility reuses hosts and links instead of adding a second product

SIEMs (`Splunk`, `Wazuh`, `Elastic`, etc.), firewalls, IDS sensors, and hypervisors are `host` profiles rather than separate top-level entity kinds. Telemetry coverage (`Logged`, `Partial`, `Blind spot`) stays invisible on cards unless set, and `telemetry` edges reuse the same `labeled` edge component with a dashed cyan style and detection/ATT&CK/SPL metadata in the inspector. Pure red-team maps see zero extra noise, while purple-team home-lab diagrams show both attack paths and log pipelines on one canvas with an optional transient layer filter.

## Nested accounts spawn linked User nodes

Clicking **Add User** inside a host node creates a real `User` node beside the host and connects it with an `Account` edge instead of hiding accounts inside a host-only sub-list. That keeps credentials, privileges, and cross-host lateral movement links consistent with standalone `User` nodes on the same canvas.

## Basic shapes stay minimal

Only Rectangle (grouping/subnets), Diamond (decisions), and Cloud (external/internet) are included. They reuse the same four-sided loose handles and inspector flow as cards, with corner/edge resizing kept separate from midpoint link handles so diagramming stays fast without turning RedLattice into a general vector editor.

## Links are unlabeled until you name them, and they have no arrows

The map reads like a mind map. The label carries the relationship ("RDP", "Has Cred", "Account", "Sysmon"). An arrow would imply a direction the operator did not choose. Handles on four sides are only attachment points.

## Credentials are masked in the UI and plain in the file

Operators need the secret on the map, and they need to glance at the canvas without broadcasting it. The card shows a short mask. The file does not encrypt anything. Encryption would imply a security boundary this local note tool does not have. The inspector says the file is plain text.

## No seeded lab

The first launch is an empty map named "Initial Access Map". A demo forest would look like progress the operator did not make.

## shadcn-style controls, hand-written

Buttons, inputs, dialogs, menus, tooltips, labels, and separators follow the shadcn pattern: Radix primitives, Tailwind, and `class-variance-authority`. They live in `src/components/ui` so the dark canvas does not inherit a light default theme. Native `<select>` is used for the short enums because a custom listbox did not make those fields faster.

## React Flow attribution is hidden in the chrome

The canvas should read as RedLattice, not as a library demo. `@xyflow/react` is MIT. The dependency is named in this document and in the README. `proOptions.hideAttribution` is set, and the leftover attribution node is hidden in CSS.

## Internal library plus export

The working copy and named saved maps live inside app data so operators can switch engagements quickly, with optional lightweight auto-save and unsaved-change protection. Export (`JSON`, `PNG`, `SVG`, `PDF`) remains separate for sharing or archiving outside the app.

## One attack host

The starting point is a mark on a host, not a fifth status and not a separate object. Marking a new attack host clears the previous one, including on paste and on load. A duplicate or a pasted copy does not take the mark, so the original start stays obvious.

## Paste classifies a line, it does not parse a tool

Ctrl+V is a shortcut for the shapes operators already copy: an address, a URL, `user:password`, `DOMAIN\user`, or a hash. It is not an nmap or BloodHound importer. Unstructured text stays one note.

## No add rail

The canvas is the whole window. Nodes and shapes are added from the right-click menu, the minimal Shapes button in the zoom pill, paste, and dropping a new link on empty space. A permanent rail repeated those actions and took width away from the map.

## Picture export is the fitted canvas

PNG, SVG, and PDF are a capture of the React Flow surface after a fit, at a higher pixel ratio for the bitmap and PDF. JSON remains the file you reopen. The picture is the layout you were looking at, including cards, shapes, and link labels.

## Browser mode is a fallback, not a second product

`npm run dev` runs the same UI outside Tauri so the canvas can be checked in a browser. Autosave and the saved maps library use `localStorage`. Export downloads a file. Dialogs and paths exist only in the desktop shell.
