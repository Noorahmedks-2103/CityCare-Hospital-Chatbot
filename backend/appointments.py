"""Local appointment requests. Nothing is sent to a hospital."""
import json, re, secrets, threading
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, field_validator
from hospital_mcp import server as hospital

router = APIRouter(prefix="/api/appointments")
STORE = Path(__file__).parent / "appointment_requests.json"
LOCK = threading.Lock()
IST = timezone(timedelta(hours=5, minutes=30))

class Request(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    phone: str
    doctor_id: str
    date: date
    time: str
    reason: str = Field("", max_length=300)

    @field_validator("name")
    @classmethod
    def clean_name(cls, v):
        if len(v.strip()) < 2:
            raise ValueError("Enter the patient name.")
        return v.strip()

    @field_validator("phone")
    @classmethod
    def clean_phone(cls, v):
        v = re.sub(r"[\s-]", "", v)
        if not re.fullmatch(r"(\+91)?[6-9]\d{9}", v):
            raise ValueError("Enter a 10-digit Indian mobile number.")
        return v

def load():
    return json.loads(STORE.read_text("utf-8")) if STORE.exists() else []

def save(rows):
    tmp = STORE.with_suffix(".tmp")
    tmp.write_text(json.dumps(rows, indent=1), "utf-8")
    tmp.replace(STORE)

def free_slots(doctor_id: str, day: date):
    doctor = next((d for d in hospital.section("doctors") if d["doctor_id"] == doctor_id), None)
    if not doctor:
        raise HTTPException(404, "Doctor not found.")
    now = datetime.now(IST)
    holidays = hospital.section("opd_information")["holiday_information"]["public_holidays"]
    if (not now.date() <= day <= now.date() + timedelta(days=90)
            or f"{day:%A}" not in doctor["available_days"] or f"{day.day} {day:%B}" in holidays):
        return []
    t, end = (datetime.combine(day, datetime.strptime(doctor["consultation_timings"][k], "%H:%M").time(), IST)
              for k in ("start", "end"))
    taken = {r["time"] for r in load() if r["doctor_id"] == doctor_id and r["date"] == str(day) and not r["cancelled"]}
    out = []
    while t < end:
        if t > now and f"{t:%H:%M}" not in taken:
            out.append(f"{t:%H:%M}")
        t += timedelta(minutes=30)
    return out

@router.get("/slots")
def slots(doctor_id: str, date: date):
    return {"slots": free_slots(doctor_id, date)}

@router.post("", status_code=201)
def create(request: Request):
    with LOCK:
        if request.time not in free_slots(request.doctor_id, request.date):
            raise HTTPException(409, "That time isn’t available. Choose another.")
        ref = "CC-" + secrets.token_hex(6).upper()
        save(load() + [{**request.model_dump(mode="json"), "reference": ref, "cancelled": False}])
    return {"reference": ref}

@router.post("/{reference}/cancel")
def cancel(reference: str):
    with LOCK:
        rows = load()
        row = next((r for r in rows if r["reference"] == reference), None)
        if not row:
            raise HTTPException(404, "Request not found.")
        row["cancelled"] = True
        save(rows)
    return {"cancelled": True}
