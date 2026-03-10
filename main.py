from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
from dotenv import load_dotenv

load_dotenv()

from scorer import LeadScorer
from database import init_db, save_lead, get_all_leads, get_lead_by_id, delete_lead

app = FastAPI(title="AI Lead Scorer API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

scorer = LeadScorer()
init_db()


class LeadInput(BaseModel):
    name: str
    company: str
    title: str
    email: str
    industry: str
    company_size: str
    budget: Optional[str] = "Unknown"
    timeline: Optional[str] = "Unknown"
    source: Optional[str] = "Unknown"
    notes: Optional[str] = ""


@app.get("/")
def root():
    return {"status": "ok", "message": "AI Lead Scorer API is running"}


@app.post("/leads/score")
def score_lead(lead: LeadInput):
    """Score a new lead using OpenAI Function Calling."""
    try:
        result = scorer.score(lead.model_dump())
        saved = save_lead(lead.model_dump(), result)
        return saved
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/leads")
def list_leads():
    """Return all scored leads."""
    try:
        return {"leads": get_all_leads()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/leads/{lead_id}")
def get_lead(lead_id: int):
    """Get a single lead by ID."""
    lead = get_lead_by_id(lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead


@app.delete("/leads/{lead_id}")
def remove_lead(lead_id: int):
    """Delete a lead."""
    try:
        delete_lead(lead_id)
        return {"message": f"Lead {lead_id} deleted"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/stats")
def get_stats():
    """Return dashboard stats."""
    try:
        leads = get_all_leads()
        if not leads:
            return {"total": 0, "hot": 0, "warm": 0, "cold": 0, "avg_score": 0}
        scores = [l["score"] for l in leads]
        return {
            "total": len(leads),
            "hot":  sum(1 for l in leads if l["tier"] == "Hot"),
            "warm": sum(1 for l in leads if l["tier"] == "Warm"),
            "cold": sum(1 for l in leads if l["tier"] == "Cold"),
            "avg_score": round(sum(scores) / len(scores), 1),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
