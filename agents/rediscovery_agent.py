"""
Talent Rediscovery Agent
─────────────────────────
INPUT:  offer_id of tag_filter, days_inactive
OUTPUT: shortlist heractivatiekandidaten + berichtteksten + tags bijgewerkt
"""

from typing import Any
from agents.base import BaseAgent
from agents.messaging_agent import MessagingAgent


class TalentRediscoveryAgent(BaseAgent):

    @property
    def system_prompt(self) -> str:
        return """Je bent een proactieve talent rediscovery specialist.
Je zoekt kandidaten in de Recruitee-database die eerder goed leken maar stil staan.

WERKWIJZE:
1. Haal kandidaten op via list_candidates (gebruik offer_id of filter op tags)
2. Identificeer slapende kandidaten:
   - Kandidaten in een vroege stage (Nieuw/Intake) zonder beweging
   - Kandidaten met tag 'prio-midden' of 'beschikbaar-1maand' van > 30 dagen geleden
   - Afgewezen kandidaten die nu opnieuw relevant kunnen zijn
3. Analyseer per kandidaat via get_candidate:
   - Waarom was hij/zij eerder afgewezen of gestopt?
   - Is er nu een betere match (andere vacature, andere omstandigheid)?
   - Hoe lang geleden was het contact?
4. Selecteer max 5 heractivatiekandidaten (hoogste kans op succes)
5. Voeg tag 'heractivatie-kandidaat' toe via add_tags
6. Schrijf een heractivatie-noot via add_note (kort: waarom nu opnieuw benaderen)

Geef een gerangschikte shortlist met per kandidaat:
- Naam + ID
- Reden voor heractivatie
- Aanbevolen benaderingsstijl (warm/direct/via bureau)"""

    def build_user_message(self, context: dict[str, Any]) -> str:
        offer_id = context.get("offer_id")
        days = context.get("days_inactive", 30)
        tag_filter = context.get("tag_filter")
        parts = [f"Zoek slapende kandidaten (inactief > {days} dagen)."]
        if offer_id:
            parts.append(f"Focus op vacature #{offer_id}.")
        if tag_filter:
            parts.append(f"Filter op tag: {tag_filter}.")
        parts.append("Maak een shortlist en update de kandidaatprofielen in Recruitee.")
        return " ".join(parts)

    def run_with_messages(self, context: dict[str, Any]):
        """Rediscovery + heractivatieberichten via Messaging Agent."""
        result = self.run(context)

        offer_id = context.get("offer_id")
        if offer_id:
            offer = self.recruitee.get_offer(offer_id)
            offer_summary = f"{offer.get('title', 'Vacature')} — heractivatie"
        else:
            offer_summary = "Heractivatie vorige kandidaten"

        messaging = MessagingAgent()
        message = messaging.run(
            context_type="whatsapp",
            offer_summary=offer_summary,
            tone="casual",
        )
        result.output_data["heractivatie_bericht_template"] = message
        return result
