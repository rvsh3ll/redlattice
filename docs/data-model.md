# Data model

A map is one JSON document, version 1. The same shape is used for the autosave, internal saved maps, and exported `.json` files.

```json
{
  "version": 1,
  "engagementName": "Home Lab Purple Exercise",
  "nodes": [
    {
      "id": "8f0c1a2e-1c3a-4a0e-9b1e-6e5d4c3b2a10",
      "position": { "x": 120, "y": 80 },
      "data": {
        "kind": "host",
        "hostname": "WS-DC01",
        "ip": "10.10.20.10",
        "os": "windows",
        "role": "dc",
        "profile": "dc",
        "status": "untouched",
        "target": true,
        "attack": false,
        "telemetry": "logged",
        "logSources": ["Sysmon", "WinEventLog"],
        "ports": [
          { "id": "p1", "port": "445", "service": "SMB", "note": "Signing required" }
        ],
        "findings": ["Print Spooler"],
        "notes": ""
      }
    }
  ],
  "edges": [
    {
      "id": "b1d2c3a4-5e6f-7081-92a3-b4c5d6e7f809",
      "source": "8f0c1a2e-1c3a-4a0e-9b1e-6e5d4c3b2a10",
      "target": "another-node-id",
      "sourceHandle": "right",
      "targetHandle": "left",
      "label": "SMB",
      "detection": "detected",
      "technique": "T1021.002",
      "detectionNote": "index=sysmon EventCode=3 DestinationPort=445"
    }
  ]
}
```

`version` must be `1`. A higher version is rejected so an older app does not drop fields it does not understand.

## Nodes

`data.kind` is `host`, `user`, `credential`, `note`, or `shape`.
Nodes also store `position` (`{ x, y }`) and optional `width` and `height` numbers (persisted for resized nodes such as shapes).

### Host

| Field | Values |
| --- | --- |
| `hostname` | Display name. Empty cards fall back to the profile name, or "Attack host" when that mark is set. |
| `ip` | Free text. |
| `profile` | `windows`, `workstation`, `dc`, `linux`, `web`, `siem`, `firewall`, `sensor`, `hypervisor`, `generic`. Picks the icon and accent. |
| `os` | Stored with the profile: `windows`, `linux`, `web`, or `unknown`. |
| `role` | `workstation`, `server`, or `dc`. Kept in sync with `profile`. |
| `status` | `untouched`, `foothold`, `compromised` |
| `target` | Boolean. Independent of status, so a compromised host can still be the objective. |
| `attack` | Boolean. The engagement starting point. At most one host is true. |
| `telemetry` | `unset`, `logged`, `partial`, `blindspot`. Defaults to `unset`. |
| `logSources` | Up to 12 short source tags (`Sysmon`, `WinEventLog`, `Auditd`, etc.). Defaults to `[]`. |
| `ports` | Array of `{ id, port, service, note }` (up to 40 entries). Defaults to `[]` for older maps. |
| `findings` | Up to 12 short strings. The card shows the first three. |
| `notes` | Longer text. Inspector only. |

Older maps without `profile`, `attack`, `ports`, `telemetry`, or `logSources` still load. The profile is inferred from `os` and `role`, `attack` defaults to false, `ports` and `logSources` default to `[]`, and `telemetry` defaults to `"unset"`.

### User

`username`, `domain`, `privilege` (`low`, `standard`, `high`, `admin`), `notes`.

### Credential

`account`, `credType` (`password`, `ntlm`, `nthash`, `kerberos`, `ssh`, `other`), `secret`, `notes`.

`secret` is plain text in the file. The card shows a shortened mask. The inspector hides the field until you reveal it.

### Note

`title`, `body`.

### Shape

| Field | Values |
| --- | --- |
| `shape` | `rectangle`, `diamond`, `cloud` |
| `label` | Short inner text label (falls back to shape name in display). |
| `tone` | `slate`, `blue`, `amber`, `red`, `emerald` |
| `notes` | Optional scratch notes (inspector only). |

Shape nodes store `width` and `height` on the `StoredNode` wrapper (defaults: Rectangle `320×200`, Diamond `170×118`, Cloud `200×124`).

## Edges

A link stores `source`, `target`, optional handle ids (`top`, `right`, `bottom`, `left`), and `label`, plus optional purple-team metadata (omitted in serialized JSON when at defaults):

| Field | Values |
| --- | --- |
| `kind` | `attack` (default, solid wire) or `telemetry` (dashed cyan log pipeline) |
| `detection` | `none` (default), `detected`, `logged`, `missed` |
| `technique` | Optional ATT&CK technique ID (e.g. `T1021.002`) |
| `detectionNote` | Optional SPL, Sigma, or forwarder/index note (inspector only) |

Links are undirected in meaning. The handles only remember which side of the card or shape the line attaches to. A node can have more than one link to the same node. Adding an account from a host creates an `Account` edge from the host to the new `User` node.

On load, edges that point at a missing node are dropped. Unknown node kinds are dropped. Enum fields that are not recognized fall back to a safe default (`untouched`, `unknown`, `server`, `unset`, `standard`, `password`, `rectangle`, `slate`, `attack`, `none`).

## Templates

Templates only choose the node kind and a few starting fields.

| Template | Prefill |
| --- | --- |
| Attack host | generic profile, `attack: true` |
| Windows host | profile `windows` |
| Workstation | profile `workstation` |
| Linux host | profile `linux` |
| Domain controller | profile `dc`, hostname `DC`, `target: true` |
| Web host | profile `web` |
| Generic host | profile `generic` |
| SIEM (Splunk) | profile `siem`, hostname `Splunk`, ports `8000` (`HTTPS`) & `9997` (`Forwarder`) |
| Firewall / Router | profile `firewall`, hostname `pfSense` |
| IDS / Sensor | profile `sensor`, hostname `Suricata` |
| Hypervisor / Lab | profile `hypervisor`, hostname `Proxmox` |
| User | empty username, privilege `standard` |
| Credential | type `password`, empty secret |
| Note | empty title and body |
| Rectangle | shape `rectangle`, tone `slate`, `320×200` |
| Diamond | shape `diamond`, tone `amber`, `170×118` |
| Cloud | shape `cloud`, tone `blue`, `200×124` |

## Internal saved maps metadata

In the desktop app, internal saved maps live as `<id>.json` files inside `<app_data_dir>/maps/`. Listing saved maps derives `{ id, name, updatedAt, nodeCount }` directly from each map file's `engagementName`, `nodes` length, and filesystem modification time (`updatedAt` in Unix milliseconds). Session state (`activeMapId`, `autosaveEnabled`) is stored in `<app_data_dir>/session.json`.

## Counts

The summary bar counts `host`, `user`, `credential`, and `note` nodes by `data.kind`. When purple-team telemetry or SIEM nodes are present, it also surfaces `Blind spots` (unlogged hosts + missed attack links) or `Logged` hosts. It does not count edges or diagram shapes in the main entity counts.
