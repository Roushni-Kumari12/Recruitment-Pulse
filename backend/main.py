

# backend/main.py
from fastapi import FastAPI, HTTPException, Request, status, Query
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ValidationError
from typing import Any, Dict, List, Optional
import sqlite3
import uuid
from datetime import datetime, date
import re
from pydantic import RootModel

# ---------- Configuration ----------
DB_PATH = "backend/submissions.db"
API_PREFIX = "/api"

app = FastAPI(title="Dynamic Form Backend")

# CORS (allow local dev origins)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # tighten this in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# ---------- Exact required form schema (Employee Onboarding) ----------
FORM_SCHEMA = {
    "title": "Employee Onboarding",
    "description": "Collect new employee information for HR onboarding.",
    "fields": [
        {
            "name": "fullName",
            "label": "Full name",
            "type": "text",
            "placeholder": "Enter Full Name",
            "required": True,
            "validations": {"minLength": 1, "maxLength": 50},
        },
        {
            "name": "email",
            "label": "Email",
            "type": "text",
            "placeholder": "employee@company.com",
            "required": True,
            "validations": {"regex": r"^[^@\s]+@[^@\s]+\.[^@\s]+$"},
        },
                {
            "name": "phone",
            "label": "Phone",
            "type": "number",
            "placeholder": "(000)-000-0000",
            "required": True,
            "validations": {"minLength": 1, "maxLength": 15},
        },
        {
            "name": "role",
            "label": "Role",
            "type": "select",
            "placeholder": "Select Role",
            "required": True,
            "options": [
                {"label": "Engineer", "value": "engineer"},
                {"label": "Designer", "value": "designer"},
                {"label": "Product Manager", "value": "pm"},
                {"label": "HR", "value": "hr"},
            ],
        },
        {
            "name": "skills",
            "label": "Skills",
            "type": "multi-select",
            "placeholder": "Select Skills",
            "required": True,   
            "options": [
                {"label": "Python", "value": "python"},
                {"label": "React", "value": "react"},
                {"label": "SQL", "value": "sql"},
                {"label": "Figma", "value": "figma"},
            ],
            "validations": {"minSelected": 1, "maxSelected": 5},  
        },
        {
            "name": "startDate",
            "label": "Start date",
            "type": "date",
            "placeholder": "",
            "required": True,
            "validations": {"minDate": None},  
        },
        {
            "name": "description",
            "label": "Description",
            "type": "textarea",
            "placeholder": "Description...",
            "required": True,  
            "validations": {"maxLength": 221},
        },
        {
            "name": "remoteWorker",
            "label": "Work Mode",
            "type": "switch",  
            "placeholder": "Select Work Mode",
            "required": True,  
            "options": [
                {"label": "Remote", "value": "remote"},
                {"label": "On-site", "value": "onsite"},   
                {"label": "Hybrid", "value": "hybrid"},  
            ],
        },
    ],
}
# ---------- Database helpers ----------
def init_db():
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS submissions (
            id TEXT PRIMARY KEY,
            payload TEXT NOT NULL,
            createdAt TEXT NOT NULL
        )
        """
    )
    conn.commit()
    conn.close()

def insert_submission(sub_id: str, payload: str, created_at: str):
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO submissions (id, payload, createdAt) VALUES (?, ?, ?)",
        (sub_id, payload, created_at),
    )
    conn.commit()
    conn.close()

def query_submissions(page: int, limit: int, sort_order: str):
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute("SELECT COUNT(*) FROM submissions")
    total = cur.fetchone()[0]
    offset = (page - 1) * limit
    order = "ASC" if sort_order.lower() == "asc" else "DESC"
    cur.execute(
        f"SELECT id, payload, createdAt FROM submissions ORDER BY datetime(createdAt) {order} LIMIT ? OFFSET ?",
        (limit, offset),
    )
    rows = cur.fetchall()
    conn.close()
    items = []
    for r in rows:
        items.append(
            {
                "id": r[0],
                "payload": r[1],
                "createdAt": r[2],
            }
        )
    return {"total": total, "items": items}

# ---------- Validation helpers ----------
def find_field_schema(field_name: str) -> Optional[Dict[str, Any]]:
    for f in FORM_SCHEMA["fields"]:
        if f["name"] == field_name:
            return f
    return None

def validate_submission(data: Dict[str, Any]) -> Dict[str, str]:
    """
    Returns dict of field -> error message
    """
    errors: Dict[str, str] = {}
    # check required fields
    for field in FORM_SCHEMA["fields"]:
        name = field["name"]
        val = data.get(name)

        # required
        if field.get("required") and (val is None or (isinstance(val, str) and val.strip() == "")):
            errors[name] = "This field is required."
            continue

        # If value is not provided and field is optional, skip further validation for this field
        if val is None or (isinstance(val, str) and val == "") or (isinstance(val, list) and len(val) == 0):
            # Only continue validation if field is required; optional empty values are allowed
            if field.get("required"):
                # already handled above, but keep safe
                errors[name] = "This field is required."
            continue

        ftype = field["type"]
        v = field.get("validations", {})

        # text / textarea validations
        if ftype in ("text", "textarea"):
            if not isinstance(val, str):
                errors[name] = "Must be a string."
                continue
            if "minLength" in v and len(val) < v["minLength"]:
                errors[name] = f"Must be at least {v['minLength']} characters."
            if "maxLength" in v and len(val) > v["maxLength"]:
                errors[name] = f"Must be at most {v['maxLength']} characters."
            if "regex" in v and v["regex"]:
                pattern = re.compile(v["regex"])
                if not pattern.match(val):
                    errors[name] = "Invalid format."

        # number validations
        if ftype == "number":
            try:
                num = float(val)
            except Exception:
                errors[name] = "Must be a number."
                continue
            if "min" in v and num < v["min"]:
                errors[name] = f"Must be >= {v['min']}."
            if "max" in v and num > v["max"]:
                errors[name] = f"Must be <= {v['max']}."

        # date validations (ISO date string yyyy-mm-dd)
        if ftype == "date":
            try:
                parsed = date.fromisoformat(val)
            except Exception:
                errors[name] = "Invalid date format (expected YYYY-MM-DD)."
                continue
            if "minDate" in v:
                min_date = v["minDate"]
                if not min_date:
                    # interpret None as today
                    min_date = date.today().isoformat()
                try:
                    min_date_obj = date.fromisoformat(min_date)
                    if parsed < min_date_obj:
                        errors[name] = f"Date must be on or after {min_date_obj.isoformat()}."
                except Exception:
                    pass

        # select validations
        if ftype == "select":
            # allow empty if not required (already handled above)
            options = [o["value"] for o in field.get("options", [])]
            # If val is empty string, it was handled earlier. Now ensure only valid options pass.
            if val not in options:
                errors[name] = "Invalid option selected."

        # multi-select validations
        if ftype == "multi-select":
            # allow empty list if not required (handled earlier)
            if not isinstance(val, list):
                errors[name] = "Must be an array of selected values."
            else:
                min_sel = v.get("minSelected")
                max_sel = v.get("maxSelected")
                if min_sel is not None and len(val) < min_sel:
                    errors[name] = f"Select at least {min_sel} items."
                if max_sel is not None and len(val) > max_sel:
                    errors[name] = f"Select at most {max_sel} items."
                # validate options
                options = [o["value"] for o in field.get("options", [])]
                for x in val:
                    if x not in options:
                        errors[name] = "Invalid option in selection."
                        break

        # switch (boolean)
        if ftype == "switch":
            if not isinstance(val, bool):
                errors[name] = "Must be true or false."

    return errors

# ---------- Pydantic models for endpoint bodies ----------
class SubmissionModel(RootModel[Dict[str, Any]]):
    """Accepts a dynamic dict payload"""
    pass

# ---------- Routes ----------
@app.on_event("startup")
def startup():
    init_db()

@app.get(f"{API_PREFIX}/form-schema")
def get_form_schema():
    # Return the schema exactly as required
    return FORM_SCHEMA

@app.post(f"{API_PREFIX}/submissions", status_code=status.HTTP_201_CREATED)
def create_submission(payload: SubmissionModel):
    data = payload.dict()
    errors = validate_submission(data)
    if errors:
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST, content={"success": False, "errors": errors}
        )

    # generate short ID
    full_uuid = str(uuid.uuid4())
    sub_id = full_uuid[:8]  # store only first 8 chars
    created_at = datetime.utcnow().isoformat() + "Z"

    import json
    insert_submission(sub_id, json.dumps(data), created_at)
    return {"success": True, "id": sub_id, "createdAt": created_at}

@app.get(f"{API_PREFIX}/submissions")
def list_submissions(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    sortBy: Optional[str] = Query("createdAt"),
    sortOrder: Optional[str] = Query("desc"),
):
    # Only allow sorting by createdAt for now, per spec
    if sortBy != "createdAt":
        return JSONResponse(status_code=400, content={"message": "Can only sort by createdAt."})
    if sortOrder.lower() not in ("asc", "desc"):
        return JSONResponse(status_code=400, content={"message": "sortOrder must be asc or desc."})
    db_data = query_submissions(page=page, limit=limit, sort_order=sortOrder)
    total = db_data["total"]
    items = db_data["items"]
    total_pages = (total + limit - 1) // limit if total else 0
    # Return items with parsed payload objects
    import json

    parsed_items = []
    for it in items:
        try:
            parsed_payload = json.loads(it["payload"])
        except Exception:
            parsed_payload = it["payload"]
        parsed_items.append({"id": it["id"], "createdAt": it["createdAt"], "data": parsed_payload})
    return {
        "total": total,
        "page": page,
        "limit": limit,
        "totalPages": total_pages,
        "items": parsed_items,
    }

# Generic exception handler for validation errors
@app.exception_handler(ValidationError)
async def validation_exception_handler(request: Request, exc: ValidationError):
    return JSONResponse(status_code=400, content={"success": False, "errors": exc.errors()})

# Root
@app.get("/")
def root():
    return {"message": "Dynamic form backend running. See /api/form-schema and /api/submissions"}
