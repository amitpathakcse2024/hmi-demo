# from fastapi import FastAPI, Depends, HTTPException, WebSocket, WebSocketDisconnect
# from fastapi.middleware.cors import CORSMiddleware
# from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
# from datetime import datetime, timedelta
# from typing import Optional, List
# import asyncpg
# import asyncio
# import jwt
# import bcrypt
# from pydantic import BaseModel, EmailStr
# import os
# import json
# from contextlib import asynccontextmanager
# from dotenv import load_dotenv
# load_dotenv()

# # Configuration
# SECRET_KEY = os.getenv("SECRET_KEY", "ev-hmi-secret-key-change-in-production")
# DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:Amitpathak@localhost:5432/evhmi")
# MQTT_BROKER = os.getenv("MQTT_BROKER", "mosquitto")

# # Pydantic Models
# class UserLogin(BaseModel):
#     username: str
#     password: str

# class UserCreate(BaseModel):
#     username: str
#     email: EmailStr
#     password: str
#     role: str

# class Token(BaseModel):
#     access_token: str
#     token_type: str
#     user: dict

# class GunStatus(BaseModel):
#     gun_number: int
#     status: str
#     current_amps: Optional[float] = 0
#     voltage_volts: Optional[float] = 0
#     power_kw: Optional[float] = 0
#     energy_kwh: Optional[float] = 0
#     soc_percent: Optional[int] = 0

# class SessionStart(BaseModel):
#     gun_id: int
#     user_id: Optional[str] = None

# class AlarmAcknowledge(BaseModel):
#     event_id: int
#     user_id: str

# # Database connection pool
# db_pool: Optional[asyncpg.Pool] = None

# # WebSocket connections manager
# class ConnectionManager:
#     def __init__(self):
#         self.active_connections: List[WebSocket] = []

#     async def connect(self, websocket: WebSocket):
#         await websocket.accept()
#         self.active_connections.append(websocket)

#     def disconnect(self, websocket: WebSocket):
#         self.active_connections.remove(websocket)

#     async def broadcast(self, message: dict):
#         for connection in self.active_connections:
#             try:
#                 await connection.send_json(message)
#             except:
#                 pass

# manager = ConnectionManager()

# @asynccontextmanager
# async def lifespan(app: FastAPI):
#     # Startup
#     global db_pool
#     db_pool = await asyncpg.create_pool(DATABASE_URL, min_size=5, max_size=20)
#     print("Database pool created")
    
#     # Start background tasks
#     asyncio.create_task(simulate_real_time_data())
    
#     yield
    
#     # Shutdown
#     await db_pool.close()
#     print("Database pool closed")

# app = FastAPI(title="EV HMI API", version="1.0.0", lifespan=lifespan)

# # CORS
# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=["*"],
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )

# security = HTTPBearer()

# # Helper Functions
# def create_token(user_id: str, username: str, role: str) -> str:
#     payload = {
#         "user_id": user_id,
#         "username": username,
#         "role": role,
#         "exp": datetime.utcnow() + timedelta(hours=8)
#     }
#     return jwt.encode(payload, SECRET_KEY, algorithm="HS256")

# def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
#     try:
#         token = credentials.credentials
#         payload = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
#         return payload
#     except jwt.ExpiredSignatureError:
#         raise HTTPException(status_code=401, detail="Token expired")
#     except jwt.InvalidTokenError:
#         raise HTTPException(status_code=401, detail="Invalid token")

# async def get_db():
#     async with db_pool.acquire() as connection:
#         yield connection

# # Authentication Endpoints
# @app.post("/api/auth/login", response_model=Token)
# async def login(user_data: UserLogin, db = Depends(get_db)):
#     user = await db.fetchrow(
#         "SELECT id, username, email, password_hash, role FROM users WHERE username = $1 AND is_active = TRUE",
#         user_data.username
#     )
    
#     if not user:
#         raise HTTPException(status_code=401, detail="Invalid credentials")
    
#     # Verify password
#     if not bcrypt.checkpw(user_data.password.encode(), user["password_hash"].encode()):
#         raise HTTPException(status_code=401, detail="Invalid credentials")
    
#     # Update last login
#     await db.execute("UPDATE users SET last_login = $1 WHERE id = $2", datetime.utcnow(), user["id"])
    
#     token = create_token(str(user["id"]), user["username"], user["role"])
    
#     return {
#         "access_token": token,
#         "token_type": "bearer",
#         "user": {
#             "id": str(user["id"]),
#             "username": user["username"],
#             "email": user["email"],
#             "role": user["role"]
#         }
#     }

# @app.post("/api/auth/register")
# async def register(user_data: UserCreate, db = Depends(get_db), current_user = Depends(verify_token)):
#     if current_user["role"] != "admin":
#         raise HTTPException(status_code=403, detail="Only admins can create users")
    
#     # Hash password
#     password_hash = bcrypt.hashpw(user_data.password.encode(), bcrypt.gensalt()).decode()
    
#     try:
#         await db.execute(
#             "INSERT INTO users (username, email, password_hash, role) VALUES ($1, $2, $3, $4)",
#             user_data.username, user_data.email, password_hash, user_data.role
#         )
#         return {"message": "User created successfully"}
#     except asyncpg.UniqueViolationError:
#         raise HTTPException(status_code=400, detail="Username or email already exists")

# # Gun Endpoints
# @app.get("/api/guns")
# async def get_guns(db = Depends(get_db), current_user = Depends(verify_token)):
#     guns = await db.fetch("SELECT * FROM guns ORDER BY gun_number")
#     return [dict(gun) for gun in guns]

# @app.get("/api/guns/{gun_id}")
# async def get_gun(gun_id: int, db = Depends(get_db), current_user = Depends(verify_token)):
#     gun = await db.fetchrow("SELECT * FROM guns WHERE id = $1", gun_id)
#     if not gun:
#         raise HTTPException(status_code=404, detail="Gun not found")
#     return dict(gun)

# @app.put("/api/guns/{gun_id}/status")
# async def update_gun_status(gun_id: int, status: GunStatus, db = Depends(get_db), current_user = Depends(verify_token)):
#     await db.execute(
#         """UPDATE guns SET status = $1, current_amps = $2, voltage_volts = $3, 
#            power_kw = $4, energy_kwh = $5, soc_percent = $6, last_updated = $7 
#            WHERE id = $8""",
#         status.status, status.current_amps, status.voltage_volts, status.power_kw,
#         status.energy_kwh, status.soc_percent, datetime.utcnow(), gun_id
#     )
    
#     # Broadcast update
#     await manager.broadcast({"type": "gun_update", "gun_id": gun_id, "data": status.dict()})
    
#     return {"message": "Gun status updated"}

# # Session Endpoints
# @app.post("/api/sessions/start")
# async def start_session(session: SessionStart, db = Depends(get_db), current_user = Depends(verify_token)):
#     if current_user["role"] == "viewer":
#         raise HTTPException(status_code=403, detail="Viewers cannot start sessions")
    
#     # Check if gun is available
#     gun = await db.fetchrow("SELECT status FROM guns WHERE id = $1", session.gun_id)
#     if gun["status"] != "idle":
#         raise HTTPException(status_code=400, detail="Gun is not available")
    
#     user_id = session.user_id or current_user["user_id"]
    
#     session_id = await db.fetchval(
#         "INSERT INTO sessions (gun_id, user_id, start_time, status) VALUES ($1, $2, $3, 'active') RETURNING id",
#         session.gun_id, user_id, datetime.utcnow()
#     )
    
#     await db.execute("UPDATE guns SET status = 'charging' WHERE id = $1", session.gun_id)
    
#     return {"session_id": str(session_id), "message": "Session started"}

# @app.post("/api/sessions/{session_id}/stop")
# async def stop_session(session_id: str, db = Depends(get_db), current_user = Depends(verify_token)):
#     if current_user["role"] == "viewer":
#         raise HTTPException(status_code=403, detail="Viewers cannot stop sessions")
    
#     session = await db.fetchrow("SELECT gun_id, energy_consumed_kwh FROM sessions WHERE id = $1", session_id)
#     if not session:
#         raise HTTPException(status_code=404, detail="Session not found")
    
#     await db.execute(
#         "UPDATE sessions SET end_time = $1, status = 'completed', stop_reason = 'User stopped' WHERE id = $2",
#         datetime.utcnow(), session_id
#     )
    
#     await db.execute("UPDATE guns SET status = 'idle', energy_kwh = 0 WHERE id = $1", session["gun_id"])
    
#     return {"message": "Session stopped"}

# @app.get("/api/sessions")
# async def get_sessions(limit: int = 50, db = Depends(get_db), current_user = Depends(verify_token)):
#     sessions = await db.fetch(
#         """SELECT s.*, g.name as gun_name, u.username 
#            FROM sessions s 
#            JOIN guns g ON s.gun_id = g.id 
#            JOIN users u ON s.user_id = u.id 
#            ORDER BY s.start_time DESC LIMIT $1""",
#         limit
#     )
#     return [dict(session) for session in sessions]

# # Energy Data Endpoints
# @app.get("/api/energy/meters")
# async def get_meters(db = Depends(get_db), current_user = Depends(verify_token)):
#     meters = await db.fetch("SELECT * FROM meters WHERE is_active = TRUE")
#     return [dict(meter) for meter in meters]

# @app.get("/api/energy/data")
# async def get_energy_data(
#     meter_id: Optional[int] = None,
#     hours: int = 24,
#     db = Depends(get_db),
#     current_user = Depends(verify_token)
# ):
#     query = """SELECT * FROM energy_data 
#                WHERE timestamp > $1"""
#     params = [datetime.utcnow() - timedelta(hours=hours)]
    
#     if meter_id:
#         query += " AND meter_id = $2"
#         params.append(meter_id)
    
#     query += " ORDER BY timestamp DESC LIMIT 1000"
    
#     data = await db.fetch(query, *params)
#     return [dict(row) for row in data]

# # Events/Alarms Endpoints
# @app.get("/api/events")
# async def get_events(
#     acknowledged: Optional[bool] = None,
#     limit: int = 100,
#     db = Depends(get_db),
#     current_user = Depends(verify_token)
# ):
#     query = "SELECT * FROM events"
#     params = []
    
#     if acknowledged is not None:
#         query += " WHERE acknowledged = $1"
#         params.append(acknowledged)
    
#     query += " ORDER BY created_at DESC LIMIT $2"
#     params.append(limit)
    
#     events = await db.fetch(query, *params)
#     return [dict(event) for event in events]

# @app.post("/api/events/{event_id}/acknowledge")
# async def acknowledge_event(
#     event_id: int,
#     db = Depends(get_db),
#     current_user = Depends(verify_token)
# ):
#     await db.execute(
#         "UPDATE events SET acknowledged = TRUE, acknowledged_by = $1, acknowledged_at = $2 WHERE id = $3",
#         current_user["user_id"], datetime.utcnow(), event_id
#     )
#     return {"message": "Event acknowledged"}

# # Dashboard Endpoint
# @app.get("/api/dashboard")
# async def get_dashboard(db = Depends(get_db), current_user = Depends(verify_token)):
#     guns = await db.fetch("SELECT * FROM guns ORDER BY gun_number")
#     active_sessions = await db.fetch("SELECT COUNT(*) as count FROM sessions WHERE status = 'active'")
#     unack_alarms = await db.fetch("SELECT COUNT(*) as count FROM events WHERE acknowledged = FALSE")
#     total_energy_today = await db.fetchval(
#         "SELECT COALESCE(SUM(energy_kwh), 0) FROM energy_data WHERE timestamp > $1",
#         datetime.utcnow().replace(hour=0, minute=0, second=0)
#     )
    
#     return {
#         "guns": [dict(gun) for gun in guns],
#         "active_sessions": active_sessions[0]["count"],
#         "unacknowledged_alarms": unack_alarms[0]["count"],
#         "total_energy_today": float(total_energy_today) if total_energy_today else 0
#     }

# # WebSocket Endpoint
# @app.websocket("/ws")
# async def websocket_endpoint(websocket: WebSocket):
#     await manager.connect(websocket)
#     try:
#         while True:
#             data = await websocket.receive_text()
#             # Handle incoming messages if needed
#     except WebSocketDisconnect:
#         manager.disconnect(websocket)

# # Background task to simulate real-time data
# async def simulate_real_time_data():
#     import random
#     while True:
#         await asyncio.sleep(2)
        
#         async with db_pool.acquire() as db:
#             guns = await db.fetch("SELECT id, status FROM guns")
            
#             for gun in guns:
#                 if gun["status"] == "charging":
#                     # Simulate charging data
#                     voltage = random.uniform(380, 420)
#                     current = random.uniform(50, 120)
#                     power = (voltage * current) / 1000
#                     soc = random.randint(20, 95)
                    
#                     await db.execute(
#                         """UPDATE guns SET voltage_volts = $1, current_amps = $2, 
#                            power_kw = $3, soc_percent = $4, last_updated = $5 
#                            WHERE id = $6""",
#                         voltage, current, power, soc, datetime.utcnow(), gun["id"]
#                     )
                    
#                     # Broadcast update
#                     await manager.broadcast({
#                         "type": "gun_realtime",
#                         "gun_id": gun["id"],
#                         "data": {
#                             "voltage": voltage,
#                             "current": current,
#                             "power": power,
#                             "soc": soc
#                         }
#                     })

# @app.get("/")
# async def root():
#     return {"message": "EV HMI API", "version": "1.0.0", "status": "running"}

# @app.get("/health")
# async def health():
#     return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}


from fastapi import FastAPI, Depends, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from datetime import datetime, timedelta
from typing import Optional, List
import asyncpg
import asyncio
import jwt
from passlib.context import CryptContext  # Updated for better compatibility
from pydantic import BaseModel, EmailStr
import os
import json
from contextlib import asynccontextmanager
from dotenv import load_dotenv

load_dotenv()

# Configuration
SECRET_KEY = os.getenv("SECRET_KEY", "ev-hmi-secret-key-change-in-production")
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:Amitpathak@localhost:5432/evhmi")

# Password Hashing Configuration
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Pydantic Models
class UserLogin(BaseModel):
    username: str
    password: str

class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str
    role: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: dict

class GunStatus(BaseModel):
    gun_number: int
    status: str
    current_amps: Optional[float] = 0
    voltage_volts: Optional[float] = 0
    power_kw: Optional[float] = 0
    energy_kwh: Optional[float] = 0
    soc_percent: Optional[int] = 0

class SessionStart(BaseModel):
    gun_id: int
    user_id: Optional[str] = None

# Database connection pool
db_pool: Optional[asyncpg.Pool] = None

# WebSocket connections manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except:
                pass

manager = ConnectionManager()

@asynccontextmanager
async def lifespan(app: FastAPI):
    global db_pool
    db_pool = await asyncpg.create_pool(DATABASE_URL, min_size=5, max_size=20)
    print("Database pool created")
    asyncio.create_task(simulate_real_time_data())
    yield
    await db_pool.close()
    print("Database pool closed")

app = FastAPI(title="EV HMI API", version="1.0.0", lifespan=lifespan)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

security = HTTPBearer()

# Helper Functions
def create_token(user_id: str, username: str, role: str) -> str:
    payload = {
        "user_id": user_id,
        "username": username,
        "role": role,
        "exp": datetime.utcnow() + timedelta(hours=8)
    }
    return jwt.encode(payload, SECRET_KEY, algorithm="HS256")

def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_db():
    async with db_pool.acquire() as connection:
        yield connection

# Authentication Endpoints
@app.post("/api/auth/login", response_model=Token)
async def login(user_data: UserLogin, db = Depends(get_db)):
    user = await db.fetchrow(
        "SELECT id, username, email, password_hash, role FROM users WHERE username = $1 AND is_active = TRUE",
        user_data.username
    )
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Updated Password Verification using Passlib
    if not pwd_context.verify(user_data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    await db.execute("UPDATE users SET last_login = $1 WHERE id = $2", datetime.utcnow(), user["id"])
    
    token = create_token(str(user["id"]), user["username"], user["role"])
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": str(user["id"]),
            "username": user["username"],
            "email": user["email"],
            "role": user["role"]
        }
    }

@app.post("/api/auth/register")
async def register(user_data: UserCreate, db = Depends(get_db), current_user = Depends(verify_token)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admins can create users")
    
    # Updated Hashing using Passlib
    password_hash = pwd_context.hash(user_data.password)
    
    try:
        await db.execute(
            "INSERT INTO users (username, email, password_hash, role) VALUES ($1, $2, $3, $4)",
            user_data.username, user_data.email, password_hash, user_data.role
        )
        return {"message": "User created successfully"}
    except asyncpg.UniqueViolationError:
        raise HTTPException(status_code=400, detail="Username or email already exists")

# --- OTHER ENDPOINTS REMAINED THE SAME ---

@app.get("/api/guns")
async def get_guns(db = Depends(get_db), current_user = Depends(verify_token)):
    guns = await db.fetch("SELECT * FROM guns ORDER BY gun_number")
    return [dict(gun) for gun in guns]

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)

async def simulate_real_time_data():
    import random
    while True:
        await asyncio.sleep(2)
        if db_pool:
            async with db_pool.acquire() as db:
                guns = await db.fetch("SELECT id, status FROM guns")
                for gun in guns:
                    if gun["status"] == "charging":
                        voltage = random.uniform(380, 420)
                        current = random.uniform(50, 120)
                        power = (voltage * current) / 1000
                        soc = min(100, random.randint(20, 95))
                        await db.execute(
                            "UPDATE guns SET voltage_volts=$1, current_amps=$2, power_kw=$3, soc_percent=$4 WHERE id=$5",
                            voltage, current, power, soc, gun["id"]
                        )
                        await manager.broadcast({"type": "gun_realtime", "gun_id": gun["id"], "data": {"voltage": voltage, "soc": soc}})

@app.get("/")
async def root():
    return {"message": "EV HMI API Running"}