# BT Visualizer

[BehaviorTree.CPP](https://www.behaviortree.dev/) v4를 위한 웹 기반 Behavior Tree IDE.
[Groot2](https://www.behaviortree.dev/groot/)에서 영감을 받아 편집, 실시간 모니터링, 로그 재생 기능을 모두 갖춘 오픈소스 대안으로 개발되었습니다.

## Overview

BT Visualizer는 Behavior Tree 작업을 위한 세 가지 통합 모드를 제공합니다:

**Editor** — Node Palette에서 드래그 앤 드롭으로 트리를 구성하는 시각적 편집기입니다. Property Inspector로 노드 속성을 편집하고, Monaco Editor를 통해 XML과 실시간 양방향 동기화됩니다. Undo/Redo, 트리 검증(순환 감지, 포트 유효성 검사), 노드 검색을 지원합니다.

**Monitor** — Groot2 ZMQ 프로토콜(protocol ID 2)을 통해 실행 중인 BT.CPP executor에 연결합니다. 노드 상태를 색상으로 실시간 표시하며, Blackboard 키/값 조회, 대화형 Breakpoint, Fault Injection(런타임 노드 교체) 기능을 제공합니다.

**Replay** — BT.CPP 로거가 기록한 `.btlog`(바이너리) 또는 `.db3`(SQLite) 로그 파일을 불러옵니다. 가변 속도 재생(0.25x–4x)이 가능한 Timeline, 필터링 지원 Transition 분석 테이블, 노드별 통계, JSON 내보내기를 제공합니다.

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

| Layer | Technology | 역할 |
|-------|-----------|------|
| UI Framework | React 18 + TypeScript | 컴포넌트 기반 SPA |
| Tree Visualization | React Flow v12 | 노드 캔버스, 드래그 앤 드롭, 미니맵 |
| State Management | Zustand + zundo | Undo/Redo 이력 관리 포함 상태 저장소 |
| XML Editor | Monaco Editor | XML 양방향 동기화 |
| Layout Engine | dagre | 자동 상하 트리 배치 |
| Styling | Tailwind CSS v4 | 다크 테마, 유틸리티 클래스 |
| Icons | Lucide React | 일관된 아이콘 세트 |
| Build Tool | Vite 8 | 빠른 HMR, 프로덕션 번들링 |

### Backend

| Layer | Technology | 역할 |
|-------|-----------|------|
| API Server | FastAPI | REST 엔드포인트 + WebSocket |
| ZMQ Communication | pyzmq | Groot2 프로토콜 (REQ/REP, PUB/SUB) |
| XML Processing | lxml | BTCPP v4 XML 파싱 및 검증 |
| Data Models | Pydantic | 요청/응답 스키마 정의 |
| ASGI Server | uvicorn | 비동기 HTTP/WebSocket 서빙 |

### Protocol Compatibility

ZMQ Bridge는 BehaviorTree.CPP의 `groot2_protocol.h`를 기반으로 Groot2 프로토콜을 바이트 단위로 구현합니다:

- **Request header**: 6 bytes — `uint8 protocol(2) + uint8 type + uint32 unique_id`
- **Reply header**: 22 bytes — Request header + 16-byte tree UUID
- **Status buffer**: 노드당 3 bytes — `uint16 UID + uint8 status`
- **Transition record**: 9 bytes — `6-byte timestamp + uint16 UID + uint8 status`
- **Hook JSON**: `{enabled, uid, mode, once, desired_status, position}`

## Dependencies

### System Requirements

- Ubuntu 22.04 이상 (kernel 6.x 환경에서 테스트됨)
- Node.js >= 18
- Python >= 3.10
- BehaviorTree.CPP v4.x (Monitor 모드용, 선택 사항)

### Frontend (npm)

| Package | Version | 용도 |
|---------|---------|------|
| `react` | ^19.2 | UI 프레임워크 |
| `@xyflow/react` | ^12.10 | 트리 캔버스 |
| `zustand` | ^5.0 | 상태 관리 |
| `zundo` | ^2.3 | Undo/Redo 미들웨어 |
| `@monaco-editor/react` | ^4.7 | XML 편집기 |
| `dagre` | ^0.8 | 그래프 레이아웃 |
| `tailwindcss` | ^4.2 | 스타일링 |
| `lucide-react` | ^0.577 | 아이콘 |
| `typescript` | ~5.9 | 타입 검사 |
| `vite` | ^8.0 | 빌드 도구 |

### Backend (pip)

| Package | Version | 용도 |
|---------|---------|------|
| `fastapi` | >=0.115 | REST + WebSocket API |
| `uvicorn[standard]` | >=0.30 | ASGI 서버 |
| `pyzmq` | >=26.0 | ZMQ 통신 |
| `lxml` | >=5.0 | XML 파싱/검증 |
| `websockets` | >=13.0 | WebSocket 전송 |
| `pydantic` | >=2.0 | 데이터 유효성 검사 |

## Install

```bash
git clone https://github.com/wntdev99/bt-visualizer.git
cd bt-visualizer

# 전체 의존성 설치
make install
```

Frontend와 Backend를 개별 설치할 수도 있습니다:

```bash
# Frontend
cd frontend
npm install

# Backend
cd ../backend
pip3 install -r requirements.txt
```

## Use

### Development Server 실행

```bash
# Frontend(포트 3000)와 Backend(포트 8000)를 동시에 실행
make dev
```

개별 실행:

```bash
# 터미널 1 — Frontend
make frontend    # http://localhost:3000

# 터미널 2 — Backend
make backend     # http://localhost:8000
```

브라우저에서 `http://localhost:3000`을 열어 사용합니다.

### Editor Mode

1. 편집기를 열면 루트 Sequence 노드를 포함한 기본 `MainTree`가 생성됩니다.
2. **노드 추가**: 좌측 Node Palette에서 캔버스로 드래그하여 노드를 추가합니다.
3. **속성 편집**: 노드를 클릭하면 우측 Properties Panel이 열립니다. Instance name, 포트 값, Blackboard 키 참조(`{key_name}`)를 설정할 수 있습니다.
4. **XML 동기화**: 툴바의 **XML** 버튼을 토글하면 Monaco Editor가 열리며, 캔버스와 실시간으로 양방향 동기화됩니다.
5. **Import/Export**: 툴바 버튼으로 기존 `.xml` 파일을 불러오거나 현재 프로젝트를 내보낼 수 있습니다.
6. **검증**: **Validate** 버튼을 클릭하면 구조적 오류(순환 참조, 자식 누락, 잘못된 포트)를 검사합니다.
7. **Undo/Redo**: `Ctrl+Z` / `Ctrl+Y` 또는 툴바 버튼으로 실행 취소/재실행합니다.
8. **노드 검색**: `Ctrl+F`로 이름, 타입, UID 기준 노드 검색이 가능합니다.
9. **멀티 트리**: 사이드바에서 새 트리를 추가하고, 트리 이름을 클릭하여 전환합니다.

### Monitor Mode

BT.CPP executor에서 `Groot2Publisher`가 활성화되어 있어야 합니다:

```cpp
// BT.CPP 애플리케이션 코드
BT::Groot2Publisher publisher(tree, 1667);
```

1. **Monitor** 탭으로 전환합니다.
2. Host와 포트를 입력합니다 (기본값: `localhost`, server `1667`, publisher `1668`).
3. **Connect**를 클릭하면 트리 구조가 자동으로 로드되고 노드 상태가 실시간으로 갱신됩니다.
4. **Blackboard**: 좌측 패널에서 실시간 키/값 쌍을 확인합니다.
5. **Breakpoints**: 캔버스에서 노드를 클릭하여 Breakpoint를 추가합니다. 도달 시 **Continue**, **SUCCESS**, **FAILURE** 중 선택합니다.
6. **Fault Injection**: 노드 UID와 원하는 상태를 입력하여 런타임에 노드 동작을 교체합니다.
7. **Recording**: **Start Recording**을 클릭하여 Transition을 기록하고 나중에 조회할 수 있습니다.

### Replay Mode

1. **Replay** 탭으로 전환합니다.
2. **Load Log File**을 클릭하여 BT.CPP의 `FileLogger2` 또는 `SqliteLogger`가 생성한 `.btlog` 또는 `.db3` 파일을 선택합니다.
3. 재생 컨트롤을 사용합니다: Play/Pause, Step Forward/Backward, 속도 선택(0.25x–4x).
4. **Timeline**을 클릭하여 원하는 시점으로 이동합니다.
5. **Transitions** 패널을 토글하면 노드 이름, 시간 범위, 상태별 필터링이 가능한 분석 테이블이 표시됩니다.
6. **Export**: Transition 테이블의 다운로드 아이콘을 클릭하여 필터링된 결과를 JSON으로 저장합니다.

### REST API

Backend가 제공하는 엔드포인트:

| Method | Endpoint | 설명 |
|--------|----------|------|
| `GET` | `/api/health` | 상태 확인 |
| `POST` | `/api/xml/parse` | BTCPP v4 XML 파싱 → 구조화된 JSON 반환 |
| `POST` | `/api/xml/validate` | XML 유효성 검증, 오류 목록 반환 |
| `POST` | `/api/replay/load` | `.btlog`/`.db3` 업로드 후 파싱된 데이터 반환 |
| `POST` | `/api/project/open` | 프로젝트 디렉토리 설정 |
| `GET` | `/api/project/files` | 프로젝트 내 XML 파일 목록 조회 |
| `WS` | `/ws/monitor` | 실시간 모니터 WebSocket |

## Description

### Project Structure

```
bt-visualizer/
├── frontend/                          # React SPA
│   └── src/
│       ├── components/
│       │   ├── editor/                # 트리 편집기 UI
│       │   │   ├── EditorView.tsx     # 툴바 포함 메인 편집기
│       │   │   ├── TreeCanvas.tsx     # React Flow 캔버스 래퍼
│       │   │   ├── NodePalette.tsx    # 드래그 가능한 노드 목록
│       │   │   ├── PropertiesPanel.tsx# 노드 속성 편집기
│       │   │   ├── XmlPreview.tsx     # Monaco XML 편집기
│       │   │   ├── NodeSearch.tsx     # Ctrl+F 노드 검색기
│       │   │   └── ValidationPanel.tsx# 오류/경고 표시 패널
│       │   ├── monitor/               # 실시간 모니터링 UI
│       │   │   ├── MonitorView.tsx    # Monitor 모드 레이아웃
│       │   │   ├── ConnectionPanel.tsx# ZMQ 연결 설정
│       │   │   ├── BlackboardViewer.tsx# 키/값 테이블
│       │   │   ├── BreakpointManager.tsx# Breakpoint 목록 및 해제
│       │   │   └── FaultInjection.tsx # 노드 교체 도구
│       │   ├── replay/                # 로그 재생 UI
│       │   │   ├── ReplayView.tsx     # Replay 모드 레이아웃
│       │   │   ├── Timeline.tsx       # 탐색 가능한 타임라인 바
│       │   │   ├── PlaybackControls.tsx# 재생/일시정지/속도 조절
│       │   │   └── TransitionTable.tsx# 필터링 가능한 분석 테이블
│       │   ├── nodes/
│       │   │   └── BTNodeComponent.tsx# 범용 트리 노드 렌더러
│       │   └── layout/               # App Shell (TopBar, Sidebar, StatusBar)
│       ├── stores/                    # Zustand 상태 관리
│       │   ├── editor-store.ts        # 트리 모델 + Undo/Redo
│       │   ├── monitor-store.ts       # 연결 상태 + 실시간 데이터
│       │   ├── replay-store.ts        # 재생 상태
│       │   └── app-store.ts           # 모드 전환, 사이드바
│       ├── lib/
│       │   ├── xml/                   # BTCPP v4 XML 파서 + 시리얼라이저
│       │   └── tree/                  # 레이아웃(dagre) + 검증
│       ├── hooks/                     # useMonitor, useReplay
│       └── types/                     # NodeCategory, NodeStatus, TreeModel
│
├── backend/                           # FastAPI 서버
│   └── src/
│       ├── main.py                    # 앱 진입점
│       ├── config.py                  # ZMQ 포트 기본값
│       ├── protocol/
│       │   └── groot2_protocol.py     # 바이트 수준 Groot2 프로토콜
│       ├── services/
│       │   ├── zmq_bridge.py          # ZMQ REQ/SUB → WebSocket 브릿지
│       │   ├── xml_service.py         # XML 파싱 + 검증
│       │   └── log_reader.py          # .btlog 바이너리 + .db3 SQLite 리더
│       └── api/
│           ├── routes/                # REST: project, xml, replay
│           └── websocket/
│               └── monitor_ws.py      # Monitor WebSocket 핸들러
│
└── Makefile                           # install, dev, frontend, backend, clean
```

### Key Design Decisions

**웹 기반 선택** — 플랫폼별 빌드 도구가 필요 없습니다. Ubuntu의 브라우저만 있으면 됩니다. Vite dev server가 개발 중 즉각적인 HMR을 제공합니다.

**React Flow 기반 트리 렌더링** — 노드 그래프 편집기에 특화된 라이브러리입니다. 드래그 가능한 노드, 엣지 라우팅, 미니맵, 줌 컨트롤을 기본 제공하므로 커스텀 캔버스 구현에 드는 수개월의 작업을 대체합니다.

**Python Backend를 ZMQ Bridge로 활용** — BT.CPP의 Groot2Publisher는 바이너리 프로토콜 기반 ZMQ를 사용합니다. 브라우저는 ZMQ를 직접 사용할 수 없으므로, Python Backend가 ZMQ(REQ/REP + PUB/SUB)와 WebSocket 간 변환을 담당합니다. `asyncio.Lock`으로 REQ 소켓 접근을 직렬화하여 프로토콜 위반을 방지합니다.

**Zustand + zundo 상태 관리** — Redux의 경량 대안으로, 내장 temporal(Undo/Redo) 미들웨어를 갖추고 있습니다. 전체 트리 모델이 단일 불변 상태 슬라이스이므로 모든 작업에서 Undo/Redo가 원자적으로 동작합니다.

**XML 양방향 동기화** — 편집기는 단일 진실 소스(Zustand store)를 유지합니다. 캔버스 편집은 XML로 직렬화되고(300ms debounce), Monaco 편집은 모델로 파싱됩니다(500ms debounce). Lock 플래그로 피드백 루프를 방지합니다.

### Supported BT.CPP Features

- BTCPP v4 XML 포맷 (`<root BTCPP_format="4">`)
- 모든 내장 노드 타입: Sequence, Selector, Parallel, Inverter, Repeat, ForceSuccess/Failure 등
- `<TreeNodesModel>` 커스텀 노드 정의 (타입이 지정된 포트 포함)
- `<include path="..."/>` 파일 참조
- Blackboard 키 참조 (`{key_name}`)
- SubTree 상호 참조 및 순환 감지
- Groot2Publisher ZMQ 프로토콜 (전체 RequestType 지원: FULLTREE, STATUS, BLACKBOARD, HOOK_INSERT/REMOVE, BREAKPOINT_REACHED/UNLOCK, TOGGLE_RECORDING, GET_TRANSITIONS)
- FileLogger2 `.btlog` 바이너리 포맷
- SqliteLogger `.db3` 포맷 (Definitions, Nodes, Transitions 테이블)
