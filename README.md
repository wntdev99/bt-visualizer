# BT Visualizer

Web-based Behavior Tree IDE for [BehaviorTree.CPP](https://www.behaviortree.dev/) v4.
Inspired by [Groot2](https://www.behaviortree.dev/groot/), built as an open-source alternative with full editing, real-time monitoring, and log replay capabilities.

## Overview

BT Visualizer provides three integrated modes for working with behavior trees:

**Editor** — Visual drag-and-drop editor with a node palette, property inspector, and live XML synchronization via Monaco Editor. Supports undo/redo, tree validation (cycle detection, port verification), and node search.

**Monitor** — Connects to a running BT.CPP executor through the Groot2 ZMQ protocol (protocol ID 2). Displays real-time node status with color coding, blackboard key/value inspection, interactive breakpoints, and fault injection (node replacement at runtime).

**Replay** — Loads `.btlog` (binary) or `.db3` (SQLite) log files recorded by BT.CPP loggers. Provides a timeline with variable-speed playback (0.25x–4x), transition analysis table with filtering, per-node statistics, and JSON export.

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                    Browser (Frontend)                │
│  React 18 + TypeScript + React Flow + Monaco Editor │
│                                                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────┐  │
│  │  Editor   │  │ Monitor  │  │     Replay       │  │
│  │  Mode     │  │  Mode    │  │     Mode         │  │
│  └──────────┘  └────┬─────┘  └──────┬───────────┘  │
│                     │ WebSocket      │ REST (upload) │
└─────────────────────┼───────────────┼───────────────┘
                      │               │
┌─────────────────────┼───────────────┼───────────────┐
│               Backend (FastAPI)     │               │
│                     │               │               │
│  ┌──────────────────┴────┐  ┌──────┴────────────┐  │
│  │    ZMQ Bridge          │  │   Log Reader      │  │
│  │  REQ/REP + PUB/SUB    │  │  .btlog / .db3    │  │
│  │  (asyncio.Lock)        │  │                   │  │
│  └──────────┬─────────────┘  └───────────────────┘  │
│             │                                       │
└─────────────┼───────────────────────────────────────┘
              │  ZMQ TCP
┌─────────────┴───────────────────────────────────────┐
│           BT.CPP Executor + Groot2Publisher          │
│           REP port 1667  /  PUB port 1668            │
└─────────────────────────────────────────────────────┘
```

### Frontend

| Layer | Technology | Role |
|-------|-----------|------|
| UI Framework | React 18 + TypeScript | Component-based SPA |
| Tree Visualization | React Flow v12 | Node canvas, drag-and-drop, minimap |
| State Management | Zustand + zundo | Store with undo/redo history |
| XML Editor | Monaco Editor | Bidirectional XML sync |
| Layout Engine | dagre | Automatic top-down tree layout |
| Styling | Tailwind CSS v4 | Dark theme, utility classes |
| Icons | Lucide React | Consistent icon set |
| Build Tool | Vite 8 | Fast HMR, production bundling |

### Backend

| Layer | Technology | Role |
|-------|-----------|------|
| API Server | FastAPI | REST endpoints + WebSocket |
| ZMQ Communication | pyzmq | Groot2 protocol (REQ/REP, PUB/SUB) |
| XML Processing | lxml | BTCPP v4 XML parsing and validation |
| Data Models | Pydantic | Request/response schema |
| ASGI Server | uvicorn | Async HTTP/WebSocket serving |

### Protocol Compatibility

The ZMQ bridge implements the Groot2 protocol byte-for-byte based on `groot2_protocol.h` from BehaviorTree.CPP:

- **Request header**: 6 bytes — `uint8 protocol(2) + uint8 type + uint32 unique_id`
- **Reply header**: 22 bytes — request header + 16-byte tree UUID
- **Status buffer**: 3 bytes per node — `uint16 UID + uint8 status`
- **Transition record**: 9 bytes — `6-byte timestamp + uint16 UID + uint8 status`
- **Hook JSON**: `{enabled, uid, mode, once, desired_status, position}`

## Dependencies

### System Requirements

- Ubuntu 22.04+ (tested on Ubuntu with kernel 6.x)
- Node.js >= 18
- Python >= 3.10
- BehaviorTree.CPP v4.x (for Monitor mode, optional)

### Frontend (npm)

| Package | Version | Purpose |
|---------|---------|---------|
| `react` | ^19.2 | UI framework |
| `@xyflow/react` | ^12.10 | Tree canvas |
| `zustand` | ^5.0 | State management |
| `zundo` | ^2.3 | Undo/redo middleware |
| `@monaco-editor/react` | ^4.7 | XML editor |
| `dagre` | ^0.8 | Graph layout |
| `tailwindcss` | ^4.2 | Styling |
| `lucide-react` | ^0.577 | Icons |
| `typescript` | ~5.9 | Type checking |
| `vite` | ^8.0 | Build tool |

### Backend (pip)

| Package | Version | Purpose |
|---------|---------|---------|
| `fastapi` | >=0.115 | REST + WebSocket API |
| `uvicorn[standard]` | >=0.30 | ASGI server |
| `pyzmq` | >=26.0 | ZMQ communication |
| `lxml` | >=5.0 | XML parsing/validation |
| `websockets` | >=13.0 | WebSocket transport |
| `pydantic` | >=2.0 | Data validation |

## Install

```bash
git clone https://github.com/wntdev99/bt-visualizer.git
cd bt-visualizer

# Install all dependencies
make install
```

Or install frontend and backend separately:

```bash
# Frontend
cd frontend
npm install

# Backend
cd ../backend
pip3 install -r requirements.txt
```

## Use

### Start Development Servers

```bash
# Start both frontend (port 3000) and backend (port 8000)
make dev
```

Or start them separately:

```bash
# Terminal 1 — Frontend
make frontend    # http://localhost:3000

# Terminal 2 — Backend
make backend     # http://localhost:8000
```

Open `http://localhost:3000` in a browser.

### Editor Mode

1. The editor opens with a default `MainTree` containing a root Sequence node.
2. **Add nodes**: Drag from the Node Palette (left panel) onto the canvas.
3. **Edit properties**: Click a node to open the Properties Panel (right panel). Set instance name, port values, and blackboard key references (`{key_name}`).
4. **XML sync**: Toggle the **XML** button in the toolbar to open Monaco Editor with live bidirectional synchronization.
5. **Import/Export**: Use toolbar buttons to load existing `.xml` files or export the current project.
6. **Validate**: Click **Validate** to check for structural errors (cycles, missing children, invalid ports).
7. **Undo/Redo**: `Ctrl+Z` / `Ctrl+Y` or toolbar buttons.
8. **Search nodes**: `Ctrl+F` to find nodes by name, type, or UID.
9. **Multi-tree**: Add new trees from the sidebar. Click tree names to switch.

### Monitor Mode

Requires a running BT.CPP executor with `Groot2Publisher` enabled:

```cpp
// In your BT.CPP application
BT::Groot2Publisher publisher(tree, 1667);
```

1. Switch to **Monitor** tab.
2. Enter host and ports (defaults: `localhost`, server `1667`, publisher `1668`).
3. Click **Connect**. The tree structure loads automatically and node statuses update in real time.
4. **Blackboard**: View live key/value pairs in the left panel.
5. **Breakpoints**: Click a node on the canvas to add a breakpoint. When reached, choose **Continue**, **SUCCESS**, or **FAILURE**.
6. **Fault Injection**: Enter a node UID and desired status to replace a node's behavior at runtime.
7. **Recording**: Click **Start Recording** to capture transitions, then retrieve them later.

### Replay Mode

1. Switch to **Replay** tab.
2. Click **Load Log File** and select a `.btlog` or `.db3` file generated by BT.CPP's `FileLogger2` or `SqliteLogger`.
3. Use playback controls: Play/Pause, Step Forward/Backward, speed selection (0.25x–4x).
4. Click on the **timeline** to seek to any point.
5. Toggle **Transitions** panel to see the analysis table with filtering by node name, time range, and status.
6. **Export**: Click the download icon in the transition table to save filtered results as JSON.

### REST API

The backend exposes the following endpoints:

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Health check |
| `POST` | `/api/xml/parse` | Parse BTCPP v4 XML → structured JSON |
| `POST` | `/api/xml/validate` | Validate XML, return errors |
| `POST` | `/api/replay/load` | Upload `.btlog`/`.db3`, return parsed data |
| `POST` | `/api/project/open` | Set project directory |
| `GET` | `/api/project/files` | List XML files in project |
| `WS` | `/ws/monitor` | Real-time monitor WebSocket |

## Description

### Project Structure

```
bt-visualizer/
├── frontend/                          # React SPA
│   └── src/
│       ├── components/
│       │   ├── editor/                # Tree editor UI
│       │   │   ├── EditorView.tsx     # Main editor with toolbar
│       │   │   ├── TreeCanvas.tsx     # React Flow canvas wrapper
│       │   │   ├── NodePalette.tsx    # Draggable node list
│       │   │   ├── PropertiesPanel.tsx# Node property editor
│       │   │   ├── XmlPreview.tsx     # Monaco XML editor
│       │   │   ├── NodeSearch.tsx     # Ctrl+F node finder
│       │   │   └── ValidationPanel.tsx# Error/warning display
│       │   ├── monitor/               # Real-time monitoring UI
│       │   │   ├── MonitorView.tsx    # Monitor mode layout
│       │   │   ├── ConnectionPanel.tsx# ZMQ connection config
│       │   │   ├── BlackboardViewer.tsx# Key/value table
│       │   │   ├── BreakpointManager.tsx# Breakpoint list + unlock
│       │   │   └── FaultInjection.tsx # Node replacement tool
│       │   ├── replay/                # Log replay UI
│       │   │   ├── ReplayView.tsx     # Replay mode layout
│       │   │   ├── Timeline.tsx       # Seekable timeline bar
│       │   │   ├── PlaybackControls.tsx# Play/pause/speed
│       │   │   └── TransitionTable.tsx# Filterable analysis table
│       │   ├── nodes/
│       │   │   └── BTNodeComponent.tsx# Universal tree node renderer
│       │   └── layout/               # App shell (TopBar, Sidebar, StatusBar)
│       ├── stores/                    # Zustand state management
│       │   ├── editor-store.ts        # Tree model + undo/redo
│       │   ├── monitor-store.ts       # Connection + live state
│       │   ├── replay-store.ts        # Playback state
│       │   └── app-store.ts           # Mode switching, sidebar
│       ├── lib/
│       │   ├── xml/                   # BTCPP v4 XML parser + serializer
│       │   └── tree/                  # Layout (dagre) + validation
│       ├── hooks/                     # useMonitor, useReplay
│       └── types/                     # NodeCategory, NodeStatus, TreeModel
│
├── backend/                           # FastAPI server
│   └── src/
│       ├── main.py                    # App entry point
│       ├── config.py                  # ZMQ port defaults
│       ├── protocol/
│       │   └── groot2_protocol.py     # Byte-level Groot2 protocol
│       ├── services/
│       │   ├── zmq_bridge.py          # ZMQ REQ/SUB → WebSocket bridge
│       │   ├── xml_service.py         # XML parsing + validation
│       │   └── log_reader.py          # .btlog binary + .db3 SQLite reader
│       └── api/
│           ├── routes/                # REST: project, xml, replay
│           └── websocket/
│               └── monitor_ws.py      # Monitor WebSocket handler
│
└── Makefile                           # install, dev, frontend, backend, clean
```

### Key Design Decisions

**Web-based over desktop** — Eliminates platform-specific build tooling. A browser on Ubuntu is all that's needed. The Vite dev server provides instant HMR during development.

**React Flow for tree rendering** — Purpose-built for node-graph editors. Provides draggable nodes, edge routing, minimap, and zoom controls out of the box, avoiding months of custom canvas work.

**Python backend as ZMQ bridge** — BT.CPP's Groot2Publisher uses ZMQ with a binary protocol. Browsers cannot speak ZMQ directly, so the Python backend translates between ZMQ (REQ/REP + PUB/SUB) and WebSocket. An `asyncio.Lock` serializes REQ socket access to prevent protocol violations.

**Zustand + zundo for state** — Lightweight alternative to Redux with built-in temporal (undo/redo) middleware. The entire tree model is a single immutable state slice, making undo/redo atomic across all operations.

**Bidirectional XML sync** — The editor maintains a single source of truth (the Zustand store). Canvas edits serialize to XML (debounced 300ms); Monaco edits parse back to the model (debounced 500ms). A lock flag prevents feedback loops.

### Supported BT.CPP Features

- BTCPP v4 XML format (`<root BTCPP_format="4">`)
- All built-in node types: Sequence, Selector, Parallel, Inverter, Repeat, ForceSuccess/Failure, etc.
- `<TreeNodesModel>` custom node definitions with typed ports
- `<include path="..."/>` file references
- Blackboard key references (`{key_name}`)
- SubTree cross-references with cycle detection
- Groot2Publisher ZMQ protocol (all RequestTypes: FULLTREE, STATUS, BLACKBOARD, HOOK_INSERT/REMOVE, BREAKPOINT_REACHED/UNLOCK, TOGGLE_RECORDING, GET_TRANSITIONS)
- FileLogger2 `.btlog` binary format
- SqliteLogger `.db3` format (Definitions, Nodes, Transitions tables)
