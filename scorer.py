import os
import json
from openai import OpenAI

client = OpenAI()

SCORE_FUNCTION = {
    "name": "score_lead",
    "description": "Score a sales lead based on their profile and return a detailed assessment.",
    "parameters": {
        "type": "object",
        "properties": {
            "score": {
                "type": "integer",
                "description": "Lead score from 0 to 100",
                "minimum": 0,
                "maximum": 100
            },
            "tier": {
                "type": "string",
                "enum": ["Hot", "Warm", "Cold"],
                "description": "Lead tier based on score: Hot (70-100), Warm (40-69), Cold (0-39)"
            },
            "reasoning": {
                "type": "string",
                "description": "2-3 sentence explanation of the score"
            },
            "strengths": {
                "type": "array",
                "items": {"type": "string"},
                "description": "List of 2-3 positive signals from this lead"
            },
            "weaknesses": {
                "type": "array",
                "items": {"type": "string"},
                "description": "List of 1-2 risk factors or missing information"
            },
            "recommended_action": {
                "type": "string",
                "enum": [
                    "Schedule demo immediately",
                    "Send personalized email",
                    "Add to nurture sequence",
                    "Request more information",
                    "Deprioritize"
                ],
                "description": "Recommended next action for the sales team"
            },
            "estimated_deal_value": {
                "type": "string",
                "description": "Estimated deal value range e.g. '$10k-$50k'"
            },
            "follow_up_days": {
                "type": "integer",
                "description": "Recommended number of days before following up",
                "minimum": 1,
                "maximum": 90
            }
        },
        "required": [
            "score", "tier", "reasoning", "strengths",
            "weaknesses", "recommended_action",
            "estimated_deal_value", "follow_up_days"
        ]
    }
}


class LeadScorer:
    def score(self, lead: dict) -> dict:
        prompt = f"""You are an expert B2B sales qualification specialist.
Analyze this lead and score them based on BANT criteria
(Budget, Authority, Need, Timeline) plus company fit.

Lead Profile:
- Name: {lead['name']}
- Title: {lead['title']}
- Company: {lead['company']}
- Industry: {lead['industry']}
- Company Size: {lead['company_size']}
- Budget: {lead['budget']}
- Timeline: {lead['timeline']}
- Source: {lead['source']}
- Notes: {lead['notes'] or 'None'}

Score this lead from 0-100 and provide a detailed assessment.
Consider decision-making authority, budget signals, urgency, and industry fit."""

        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[{"role": "user", "content": prompt}],
            tools=[{"type": "function", "function": SCORE_FUNCTION}],
            tool_choice={"type": "function", "function": {"name": "score_lead"}},
        )

        tool_call = response.choices[0].message.tool_calls[0]
        result = json.loads(tool_call.function.arguments)
        return result