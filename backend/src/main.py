from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import uvicorn
import os

from api.routes.project import router as project_router
from api.routes.xml import router as xml_router
from api.routes.replay import router as replay_router
from api.websocket.monitor_ws import monitor_ws_endpoint

app = FastAPI(title="BT Visualizer Backend", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(project_router, prefix="/api/project", tags=["project"])
app.include_router(xml_router, prefix="/api/xml", tags=["xml"])
app.include_router(replay_router, prefix="/api/replay", tags=["replay"])


@app.websocket("/ws/monitor")
async def ws_monitor(websocket: WebSocket):
    await monitor_ws_endpoint(websocket)


@app.get("/api/health")
async def health():
    return {"status": "ok"}


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
