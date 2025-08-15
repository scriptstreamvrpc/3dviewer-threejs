from __future__ import annotations
import os
import json
import asyncio
from datetime import datetime
from typing import Optional, List, Dict, Any

from fastapi import FastAPI, HTTPException, Path, Body, Request, Depends
from fastapi.responses import JSONResponse, FileResponse, HTMLResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from pydantic import BaseModel, Field, validator
from sqlalchemy import (
    create_engine, Column, Integer, String, Float, DateTime, Text, ForeignKey, JSON, event, Index
)
from sqlalchemy.orm import sessionmaker, declarative_base, relationship, Session

# =========================
# Config & Folders
# =========================
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "twin.db")
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
TEMPLATES_DIR = os.path.join(BASE_DIR, "templates")
STATIC_DIR = os.path.join(BASE_DIR, "static")

os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(TEMPLATES_DIR, exist_ok=True)
os.makedirs(STATIC_DIR, exist_ok=True)

# =========================
# DB Setup (SQLite)
# =========================
engine = create_engine(f"sqlite:///{DB_PATH}", connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
Base = declarative_base()

class Sensor(Base):
    __tablename__ = "sensors"
    id = Column(Integer, primary_key=True, index=True)
    model = Column(String(255), index=True, nullable=False)  # nama file model .glb
    type = Column(String(32), default="sphere")
    layer = Column(String(64), default="default")
    title = Column(String(255), default="Untitled")
    description = Column(Text, default="")
    link = Column(String(1024), default="")
    x = Column(Float, default=0.0)
    y = Column(Float, default=0.0)
    z = Column(Float, default=0.0)
    rx = Column(Float, default=0.0)
    ry = Column(Float, default=0.0)
    rz = Column(Float, default=0.0)
    sx = Column(Float, default=1.0)
    sy = Column(Float, default=1.0)
    sz = Column(Float, default=1.0)
    meta = Column(JSON, default={})  # bebas: serial number, tags, dll
    created_at = Column(DateTime, default=datetime.utcnow)

    telemetry = relationship("Telemetry", back_populates="sensor", cascade="all, delete-orphan")

Index("idx_sensors_model_layer", Sensor.model, Sensor.layer)

class Telemetry(Base):
    __tablename__ = "telemetry"
    id = Column(Integer, primary_key=True)
    sensor_id = Column(Integer, ForeignKey("sensors.id", ondelete="CASCADE"), index=True)
    model = Column(String(255), index=True)
    payload = Column(JSON, default={})  # contoh: {"temperature": 27.1, "pressure": 1.02, "status": "OK"}
    ts = Column(DateTime, default=datetime.utcnow, index=True)

    sensor = relationship("Sensor", back_populates="telemetry")

Index("idx_telemetry_model_sensor_ts", Telemetry.model, Telemetry.sensor_id, Telemetry.ts)

Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# =========================
# Pydantic Schemas
# =========================
class SensorCreate(BaseModel):
    type: str = Field(default="sphere", pattern="^(sphere|box|cylinder)$")
    layer: str = "default"
    title: str = "Untitled"
    description: str = ""
    link: str = ""
    position: List[float] = Field(default=[0,0,0], min_items=3, max_items=3)
    rotation: Optional[List[float]] = Field(default=[0,0,0], min_items=3, max_items=3)
    scale: Optional[List[float]] = Field(default=[1,1,1], min_items=3, max_items=3)
    meta: Optional[Dict[str, Any]] = {}

    @validator("type")
    def normalize_type(cls, v): return v.lower()

class SensorPatch(BaseModel):
    type: Optional[str] = None
    layer: Optional[str] = None
    title: Optional[str] = None
    description: Optional[str] = None
    link: Optional[str] = None
    position: Optional[List[float]] = Field(default=None, min_items=3, max_items=3)
    rotation: Optional[List[float]] = Field(default=None, min_items=3, max_items=3)
    scale: Optional[List[float]] = Field(default=None, min_items=3, max_items=3)
    meta: Optional[Dict[str, Any]] = None

class SensorOut(BaseModel):
    id: int
    type: str
    layer: str
    title: str
    description: str
    link: str
    position: List[float]
    rotation: List[float]
    scale: List[float]
    meta: Dict[str, Any]

    class Config:
        orm_mode = True

class TelemetryIn(BaseModel):
    # field bebas, tapi sediakan beberapa umum:
    temperature: Optional[float] = None
    pressure: Optional[float] = None
    humidity: Optional[float] = None
    status: Optional[str] = None
    extra: Optional[Dict[str, Any]] = None

class TelemetryOut(BaseModel):
    sensor_id: int
    ts: datetime
    data: Dict[str, Any]

# =========================
# FastAPI App
# =========================
app = FastAPI(title="Digital Twin IoT Backend", version="1.0")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # sesuaikan di produksi
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static & templates
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")
templates = Jinja2Templates(directory=TEMPLATES_DIR)

# =========================
# Routes: Pages
# =========================
@app.get("/", response_class=HTMLResponse)
def home():
    return """
    <html><body style="font-family:sans-serif">
    <h2>Digital Twin IoT Backend</h2>
    <ul>
      <li>Viewer: <code>/viewer/&lt;model.glb&gt;</code></li>
      <li>List objects: <code>GET /api/objects/&lt;model.glb&gt;</code></li>
      <li>Create object: <code>POST /api/objects/&lt;model.glb&gt;</code></li>
      <li>IoT latest: <code>GET /api/iot/&lt;model.glb&gt;/&lt;sensor_id&gt;</code></li>
    </ul>
    </body></html>
    """

@app.get("/viewer/{model}", response_class=HTMLResponse)
def render_viewer(request: Request, model: str):
    """
    Render template viewer.html milik kamu.
    Pastikan file viewer.html menggunakan {{ model }} seperti contoh yang sudah kamu punya.
    """
    return templates.TemplateResponse("viewer.html", {"request": request, "model": model})

# =========================
# Helper
# =========================
def sensor_to_out(s: Sensor) -> SensorOut:
    return SensorOut(
        id=s.id,
        type=s.type,
        layer=s.layer,
        title=s.title,
        description=s.description,
        link=s.link,
        position=[s.x, s.y, s.z],
        rotation=[s.rx, s.ry, s.rz],
        scale=[s.sx, s.sy, s.sz],
        meta=s.meta or {},
    )

# =========================
# API: Sensors (Objects)
# =========================
@app.get("/api/objects/{model}", response_model=List[SensorOut])
def list_objects(model: str, db: Session = Depends(get_db)):
    rows = db.query(Sensor).filter(Sensor.model == model).order_by(Sensor.id.asc()).all()
    return [sensor_to_out(r) for r in rows]

@app.post("/api/objects/{model}", response_model=SensorOut)
def create_object(
    model: str,
    payload: SensorCreate,
    db: Session = Depends(get_db),
):
    s = Sensor(
        model=model,
        type=payload.type,
        layer=payload.layer,
        title=payload.title,
        description=payload.description,
        link=payload.link,
        x=payload.position[0], y=payload.position[1], z=payload.position[2],
        rx=(payload.rotation or [0,0,0])[0],
        ry=(payload.rotation or [0,0,0])[1],
        rz=(payload.rotation or [0,0,0])[2],
        sx=(payload.scale or [1,1,1])[0],
        sy=(payload.scale or [1,1,1])[1],
        sz=(payload.scale or [1,1,1])[2],
        meta=payload.meta or {},
    )
    db.add(s)
    db.commit()
    db.refresh(s)
    return sensor_to_out(s)

@app.get("/api/objects/{model}/{sid}", response_model=SensorOut)
def get_object(model: str, sid: int = Path(..., gt=0), db: Session = Depends(get_db)):
    s = db.query(Sensor).filter(Sensor.model == model, Sensor.id == sid).first()
    if not s:
        raise HTTPException(404, "Sensor not found")
    return sensor_to_out(s)

@app.patch("/api/objects/{model}/{sid}", response_model=SensorOut)
def patch_object(
    model: str,
    sid: int = Path(..., gt=0),
    payload: SensorPatch = Body(...),
    db: Session = Depends(get_db),
):
    s = db.query(Sensor).filter(Sensor.model == model, Sensor.id == sid).first()
    if not s:
        raise HTTPException(404, "Sensor not found")

    if payload.type is not None: s.type = payload.type
    if payload.layer is not None: s.layer = payload.layer
    if payload.title is not None: s.title = payload.title
    if payload.description is not None: s.description = payload.description
    if payload.link is not None: s.link = payload.link
    if payload.position is not None:
        s.x, s.y, s.z = payload.position
    if payload.rotation is not None:
        s.rx, s.ry, s.rz = payload.rotation
    if payload.scale is not None:
        s.sx, s.sy, s.sz = payload.scale
    if payload.meta is not None:
        s.meta = payload.meta

    db.commit()
    db.refresh(s)
    return sensor_to_out(s)

@app.delete("/api/objects/{model}/{sid}", status_code=204)
def delete_object(model: str, sid: int, db: Session = Depends(get_db)):
    s = db.query(Sensor).filter(Sensor.model == model, Sensor.id == sid).first()
    if not s:
        raise HTTPException(404, "Sensor not found")
    db.delete(s)
    db.commit()
    return JSONResponse(status_code=204, content=None)

# =========================
# API: IoT Telemetry
# =========================
@app.get("/api/iot/{model}/{sid}", response_model=TelemetryOut)
def get_latest_iot(model: str, sid: int, db: Session = Depends(get_db)):
    s = db.query(Sensor).filter(Sensor.model == model, Sensor.id == sid).first()
    if not s:
        raise HTTPException(404, "Sensor not found")

    t = (
        db.query(Telemetry)
        .filter(Telemetry.model == model, Telemetry.sensor_id == sid)
        .order_by(Telemetry.ts.desc())
        .first()
    )
    if not t:
        # default bila belum ada data
        return TelemetryOut(sensor_id=sid, ts=datetime.utcnow(), data={"status": "N/A"})
    return TelemetryOut(sensor_id=sid, ts=t.ts, data=t.payload or {})

@app.post("/api/iot/{model}/{sid}", response_model=TelemetryOut)
def push_iot(model: str, sid: int, payload: TelemetryIn, db: Session = Depends(get_db)):
    s = db.query(Sensor).filter(Sensor.model == model, Sensor.id == sid).first()
    if not s:
        raise HTTPException(404, "Sensor not found")

    # Gabungkan field yang ada menjadi payload JSON
    data: Dict[str, Any] = {}
    for k in ["temperature", "pressure", "humidity", "status"]:
        v = getattr(payload, k)
        if v is not None:
            data[k] = v
    if payload.extra:
        data.update(payload.extra)

    t = Telemetry(sensor_id=sid, model=model, payload=data, ts=datetime.utcnow())
    db.add(t)
    db.commit()
    db.refresh(t)
    return TelemetryOut(sensor_id=sid, ts=t.ts, data=t.payload or {})

# =========================
# Optional: MQTT Bridge
# =========================
"""
Jika ingin Live dari broker MQTT:
- set env var MQTT_BROKER=host, MQTT_PORT=1883, MQTT_USER=..., MQTT_PASS=...
- format topic: twin/<model>/<sensor_id>
- payload JSON bebas, otomatis disimpan sebagai telemetry
"""

try:
    import paho.mqtt.client as mqtt  # type: ignore
    HAS_MQTT = True
except Exception:
    HAS_MQTT = False

MQTT_BROKER = os.getenv("MQTT_BROKER")
MQTT_PORT = int(os.getenv("MQTT_PORT", "1883"))
MQTT_USER = os.getenv("MQTT_USER")
MQTT_PASS = os.getenv("MQTT_PASS")

def start_mqtt_loop():
    if not HAS_MQTT or not MQTT_BROKER:
        return

    client = mqtt.Client()

    if MQTT_USER:
        client.username_pw_set(MQTT_USER, MQTT_PASS or "")

    def on_connect(client, userdata, flags, rc, properties=None):
        # twin/+/+  -> model, sensor_id
        client.subscribe("twin/+/+")

    def on_message(client, userdata, msg):
        try:
            parts = msg.topic.split("/")
            if len(parts) != 3:
                return
            _, model, sid_str = parts
            sid = int(sid_str)
            data = json.loads(msg.payload.decode("utf-8"))
        except Exception:
            return

        db = SessionLocal()
        try:
            s = db.query(Sensor).filter(Sensor.model == model, Sensor.id == sid).first()
            if not s:
                # abaikan kalau sensornya tidak ada
                db.close()
                return
            t = Telemetry(sensor_id=sid, model=model, payload=data, ts=datetime.utcnow())
            db.add(t)
            db.commit()
        finally:
            db.close()

    client.on_connect = on_connect
    client.on_message = on_message
    client.connect_async(MQTT_BROKER, MQTT_PORT, 60)
    client.loop_start()

@app.on_event("startup")
async def on_startup():
    # Mulai MQTT bila dikonfigurasi
    start_mqtt_loop()
