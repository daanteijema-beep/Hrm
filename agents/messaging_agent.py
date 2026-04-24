"""
Messaging Agent — subagent voor berichtteksten
────────────────────────────────────────────────
Wordt aangeroepen door: Sourcing, Campaign, Hiring Manager, Rediscovery agents.
Geen standalone CLI-commando.

INPUT:  context_type, offer_summary, tone, candidate_profile (optioneel)
OUTPUT: 1–3 kant-en-klare berichtvarianten
"""

from typing import Any
import anthropic
from config.settings import settings


class MessagingAgent:
    """
    Lichte agent zonder Recruitee-tools — puur tekstgeneratie.
    Geen BaseAgent subklasse nodig (heeft geen tool-loop nodig).
    """

    SYSTEM_PROMPT = """Je bent een expert recruitment copywriter gespecialiseerd in de Nederlandse bouwsector.
Je schrijft berichtteksten die direct bruikbaar zijn — zonder verdere bewerking.

KANAAL-RICHTLIJNEN:
- inmail (LinkedIn): max 300 woorden, persoonlijk, relevante haak op profiel
- whatsapp: max 100 woorden, informeel maar professioneel, één duidelijke call-to-action
- teams_update: zakelijk, bullets, max 200 woorden, actiegericht voor hiring manager
- linkedin_post: wervend, authentiek, max 220 woorden, hashtags aan het eind

TONE:
- formeel: u-vorm, volledig uitgeschreven zinnen
- casual: je/jij, korte zinnen, menselijk
- direct: minimale inleiding, direct naar de kern

SECTOR-VOCABULAIRE: werkvoorbereider, bestekken, UTA, aanbesteding, bestek,
calculatie, uitvoering, oplevering, bouwteam, directievoering, BIM.

Geef altijd 2–3 varianten en vermeld bij elke variant de naam en het aanbevolen stuurmoment."""

    def __init__(self):
        self.client = anthropic.Anthropic(api_key=settings.anthropic_api_key)

    def run(self, context_type: str, offer_summary: str,
            tone: str = "casual", candidate_profile: str | None = None) -> str:
        parts = [
            f"Kanaal: {context_type}",
            f"Toon: {tone}",
            f"Vacature-context:\n{offer_summary}",
        ]
        if candidate_profile:
            parts.append(f"Kandidaatprofiel:\n{candidate_profile}")
        parts.append("Genereer de berichtvarianten.")

        response = self.client.messages.create(
            model=settings.ai_model,
            max_tokens=1500,
            system=self.SYSTEM_PROMPT,
            messages=[{"role": "user", "content": "\n\n".join(parts)}],
        )
        return response.content[0].text

    def generate(self, **kwargs) -> str:
        return self.run(**kwargs)
