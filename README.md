# AI Lead Scorer

AI-powered B2B lead scoring using **OpenAI Function Calling**, **PostgreSQL**, and **React**.

## Features
- Score leads 0-100 using BANT criteria via OpenAI Function Calling
- Tier classification: Hot / Warm / Cold
- AI reasoning, strengths, risks, and recommended actions
- Estimated deal value and follow-up timeline
- PostgreSQL persistence with full CRUD
- React dashboard with stats and lead detail panel

## Tech Stack
| Layer | Technology |
|-------|-----------|
| Backend | FastAPI + Python |
| AI Scoring | OpenAI gpt-4o-mini + Function Calling |
| Database | PostgreSQL + psycopg2 |
| Frontend | React + Tailwind CSS v3 |

## Setup

### Backend
```bash
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env  # add your keys
python -m uvicorn main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm start
```

## API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /leads/score | Score a new lead |
| GET | /leads | List all leads |
| GET | /leads/{id} | Get lead detail |
| DELETE | /leads/{id} | Delete a lead |
| GET | /stats | Dashboard stats |