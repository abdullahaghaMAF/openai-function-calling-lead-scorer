import os
import json
import psycopg2
import psycopg2.extras
from datetime import datetime

def get_conn():
    return psycopg2.connect(os.getenv("DATABASE_URL"))


def init_db():
    """Create the leads table if it doesn't exist."""
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("""
        CREATE TABLE IF NOT EXISTS leads (
            id SERIAL PRIMARY KEY,
            name VARCHAR(255),
            company VARCHAR(255),
            title VARCHAR(255),
            email VARCHAR(255),
            industry VARCHAR(255),
            company_size VARCHAR(100),
            budget VARCHAR(100),
            timeline VARCHAR(100),
            source VARCHAR(100),
            notes TEXT,
            score INTEGER,
            tier VARCHAR(20),
            reasoning TEXT,
            strengths JSONB,
            weaknesses JSONB,
            recommended_action VARCHAR(255),
            estimated_deal_value VARCHAR(100),
            follow_up_days INTEGER,
            created_at TIMESTAMP DEFAULT NOW()
        )
    """)
    conn.commit()
    cur.close()
    conn.close()


def save_lead(lead: dict, scoring: dict) -> dict:
    conn = get_conn()
    cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
    cur.execute("""
        INSERT INTO leads (
            name, company, title, email, industry, company_size,
            budget, timeline, source, notes,
            score, tier, reasoning, strengths, weaknesses,
            recommended_action, estimated_deal_value, follow_up_days
        ) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
        RETURNING *
    """, (
        lead["name"], lead["company"], lead["title"], lead["email"],
        lead["industry"], lead["company_size"], lead["budget"],
        lead["timeline"], lead["source"], lead.get("notes", ""),
        scoring["score"], scoring["tier"], scoring["reasoning"],
        json.dumps(scoring["strengths"]), json.dumps(scoring["weaknesses"]),
        scoring["recommended_action"], scoring["estimated_deal_value"],
        scoring["follow_up_days"],
    ))
    row = dict(cur.fetchone())
    conn.commit()
    cur.close()
    conn.close()
    # Convert datetime to string
    if row.get("created_at"):
        row["created_at"] = row["created_at"].isoformat()
    return row


def get_all_leads() -> list:
    conn = get_conn()
    cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
    cur.execute("SELECT * FROM leads ORDER BY score DESC, created_at DESC")
    rows = [dict(r) for r in cur.fetchall()]
    cur.close()
    conn.close()
    for r in rows:
        if r.get("created_at"):
            r["created_at"] = r["created_at"].isoformat()
    return rows


def get_lead_by_id(lead_id: int) -> dict:
    conn = get_conn()
    cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
    cur.execute("SELECT * FROM leads WHERE id = %s", (lead_id,))
    row = cur.fetchone()
    cur.close()
    conn.close()
    if row:
        r = dict(row)
        if r.get("created_at"):
            r["created_at"] = r["created_at"].isoformat()
        return r
    return None


def delete_lead(lead_id: int):
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("DELETE FROM leads WHERE id = %s", (lead_id,))
    conn.commit()
    cur.close()
    conn.close()