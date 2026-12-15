"""FastAPI edition. Set PORTFOLIO_ADMIN_KEY before starting the server."""
from pathlib import Path
import os
import re
import json
import sqlite3
import secrets
import uuid

from fastapi import FastAPI, Request, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

root = Path(__file__).resolve().parent
web = root / "web"
store = Path(os.getenv("PORTFOLIO_DATA", root / "data"))
store.mkdir(parents=True, exist_ok=True)
db = store / "portfolio.db"
seed = json.loads((web / "portfolio.json").read_text())
app = FastAPI(title="Portfolio Studio")
with sqlite3.connect(db) as con:
    con.execute("CREATE TABLE IF NOT EXISTS portfolio (id INTEGER PRIMARY KEY, revision INTEGER, content TEXT)")
    con.execute("INSERT OR IGNORE INTO portfolio VALUES(1,0,?)", (json.dumps(seed),))


def owner(request):
    key = os.getenv("PORTFOLIO_ADMIN_KEY", "")
    return bool(key) and secrets.compare_digest(request.headers.get("authorization", "").encode(), ("Bearer " + key).encode())


def guard(request):
    if not owner(request):
        raise HTTPException(401)
    if request.headers.get("X-Portfolio-Edit") != "1" or request.headers.get("sec-fetch-site") == "cross-site":
        raise HTTPException(403)


def current():
    with sqlite3.connect(db) as con:
        rev, raw = con.execute("SELECT revision,content FROM portfolio WHERE id=1").fetchone()
    return {"revision": rev, "content": json.loads(raw)}


@app.get("/api/portfolio")
def portfolio(request: Request):
    return {**current(), "owner": owner(request), "local": True}


@app.put("/api/portfolio")
def save(request: Request, payload: dict):
    guard(request)
    content = payload.get("content")
    rev = payload.get("revision")
    def matches(obj, template):
        return isinstance(obj, dict) and all(isinstance(obj.get(k), type(v)) and
            (not isinstance(v, list) or all(isinstance(i, str) for i in obj[k])) for k, v in template.items())
    if (not isinstance(content, dict) or type(rev) is not int or not matches(content.get("profile"), seed["profile"])
        or not all(isinstance(content.get(k), list) and all(matches(i, seed[k][0]) for i in content[k]) for k in ("projects", "jobs"))):
        raise HTTPException(400)
    raw = json.dumps(content, ensure_ascii=False)
    if len(raw.encode()) > 500000:
        raise HTTPException(413)
    with sqlite3.connect(db) as con:
        if not con.execute("UPDATE portfolio SET revision=revision+1,content=? WHERE id=1 AND revision=?", (raw, rev)).rowcount:
            raise HTTPException(409)
    return {"revision": rev + 1}


types = {"image/webp": ("webp", b"RIFF"), "image/png": ("png", b"\x89PNG\r\n\x1a\n"),
         "image/jpeg": ("jpg", b"\xff\xd8\xff"), "application/pdf": ("pdf", b"%PDF-")}


@app.post("/api/media")
async def upload(request: Request):
    guard(request)
    kind = request.headers.get("content-type")
    if kind not in types:
        raise HTTPException(400)
    ext, sig = types[kind]
    buf = bytearray()
    async for chunk in request.stream():
        if len(buf) + len(chunk) > 5242880:
            raise HTTPException(413)
        buf.extend(chunk)
    if not buf.startswith(sig) or (ext == "webp" and buf[8:12] != b"WEBP"):
        raise HTTPException(400)
    name = str(uuid.uuid4()) + "." + ext
    (store / name).write_bytes(buf)
    return {"url": "/media/" + name}


@app.get("/media/{name}")
def media(name: str):
    if Path(name).name != name or Path(name).suffix not in {".jpg", ".png", ".pdf", ".webp"} or not (store / name).is_file():
        raise HTTPException(404)
    return FileResponse(store / name, headers={"X-Content-Type-Options": "nosniff"})


@app.get("/api/projects")
def list_projects(skill: str = ""):
    return [p for p in current()["content"]["projects"] if not skill or any(skill.casefold() in s.casefold() for s in p["stack"])]


@app.get("/api/projects/{number}")
def project(number: int):
    projects = list_projects()
    if not 1 <= number <= len(projects):
        raise HTTPException(404)
    return projects[number - 1]


with sqlite3.connect(db) as con:
    con.executescript((root / "analytics.sql").read_text().replace("CREATE TABLE ", "CREATE TABLE IF NOT EXISTS "))


def action(request):
    if request.headers.get("X-Portfolio-Action") != "1" or request.headers.get("sec-fetch-site") == "cross-site":
        raise HTTPException(403)


@app.post("/api/contact")
def contact(request: Request, data: dict):
    action(request)
    name, email, message = (data.get(k) for k in ("name", "email", "message"))
    if (data.get("website") or not all(isinstance(s,str) and s.strip() for s in (name,email,message))
        or len(name)>90 or len(email)>254 or len(message)>1800 or not re.fullmatch(r"\S+@\S+\.\S+",email)):
        raise HTTPException(400)
    with sqlite3.connect(db) as con:
        if not con.execute("INSERT INTO inbox(name,email,message) SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM inbox WHERE email=? AND sent>datetime('now','-1 minute'))",(name,email,message,email)).rowcount:
            raise HTTPException(429)
    return {"ok": True}


@app.post("/api/count")
def count(request: Request, data: dict):
    action(request)
    event = data.get("event")
    label = data.get("label") if event=="project" else ""
    if event not in ("visit","resume","project") or (event=="project" and label not in [p["name"] for p in list_projects()]):
        raise HTTPException(400)
    with sqlite3.connect(db) as con:
        con.execute("INSERT INTO counters VALUES(?,?,1) ON CONFLICT(event,label) DO UPDATE SET total=total+1",(event,label))
    return {"ok": True}


@app.get("/api/dashboard")
def dashboard(request: Request):
    guard(request)
    with sqlite3.connect(db) as con:
        con.row_factory = sqlite3.Row
        return {"counts":[dict(r) for r in con.execute("SELECT * FROM counters ORDER BY total DESC")],
                "messages":[dict(r) for r in con.execute("SELECT * FROM inbox ORDER BY id DESC LIMIT 100")]}


app.mount("/", StaticFiles(directory=web, html=True), name="portfolio")
