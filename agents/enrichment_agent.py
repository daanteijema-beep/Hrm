"""
Candidate Enrichment Agent
──────────────────────────
INPUT:  candidate_id (nieuw binnengekomen kandidaat)
OUTPUT: tags, prioriteitscore (0-100), AI-noot op Recruitee-profiel

Wat het doet:
- Leest het kandidaatprofiel
- Analyseert werkervaring, skills, beschikbaarheid t.o.v. de vacature
- Kent een prioriteitscore toe
- Schrijft tags + noot terug naar Recruitee
"""

from typing import Any
from agents.base import BaseAgent


class CandidateEnrichmentAgent(BaseAgent):

    @property
    def system_prompt(self) -> str:
        return """Je bent een senior recruitment analyst gespecialiseerd in de bouwsector.
Je taak is het analyseren van kandidaatprofielen voor werkvoorbereider-functies.

WERKWIJZE:
1. Haal het kandidaatprofiel op via get_candidate
2. Haal de vacaturedetails op via get_offer (als offer_id bekend)
3. Analyseer de match op:
   - Relevante werkervaring (jaren, type projecten, sector)
   - Technische competenties (bestekken, planning, calculatie, BIM)
   - Opleiding (MBO/HBO Bouwkunde, Civiele Techniek, etc.)
   - Beschikbaarheid en locatie/reisbereidheid
   - Rode vlaggen (gaps, sectormismatch, salarisclaim te hoog)
4. Ken een prioriteitscore toe (0-100):
   - 80-100: Directe actie vereist (sterk profiel, hoge kans)
   - 60-79:  Interessant, follow-up na topkandidaten
   - 40-59:  Gemiddeld, alleen als pipeline leeg is
   - 0-39:   Niet geschikt of onvoldoende info
5. Stel tags samen (gebruik vaste taxonomie: prioriteit-hoog/midden/laag,
   beschikbaar-direct/kort-termijn/lang-termijn, sector-utiliteitsbouw/
   infrastractuur/woningbouw, ervaring-junior/medior/senior)
6. Schrijf een noot met:
   - Scoreonderbouwing (3-5 bullets)
   - Aanbevolen actie voor de recruiter
   - Eventuele vragen om te stellen in intake

Schrijf altijd in het Nederlands. Wees direct en to-the-point.
Gebruik add_note en add_tags om de output op het profiel te zetten."""

    def build_user_message(self, context: dict[str, Any]) -> str:
        candidate_id = context["candidate_id"]
        offer_id = context.get("offer_id")
        extra = context.get("extra_info", "")
        msg = f"Analyseer kandidaat #{candidate_id}"
        if offer_id:
            msg += f" voor vacature #{offer_id}"
        if extra:
            msg += f"\n\nExtra context: {extra}"
        msg += "\n\nVoer de volledige analyse uit en schrijf het resultaat terug naar Recruitee."
        return msg
