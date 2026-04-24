"""
Sourcing Agent
──────────────
INPUT:  offer_id, target_count (gewenste instroom)
OUTPUT: Boolean-strings, kanalen, outreach-templates (via Messaging Agent)
        Strategie opgeslagen als note op de vacature in Recruitee
"""

from typing import Any
from agents.base import BaseAgent
from agents.messaging_agent import MessagingAgent


class SourcingAgent(BaseAgent):

    @property
    def system_prompt(self) -> str:
        return """Je bent een senior recruitment sourcer gespecialiseerd in de Nederlandse bouwsector.
Je taak is een complete sourcingstrategie opstellen voor een openstaande vacature.

WERKWIJZE:
1. Haal de vacaturedetails op via get_offer
2. Bekijk hoeveel kandidaten er al zijn via list_candidates
3. Analyseer het gat: hoeveel kandidaten zijn nog nodig?
4. Stel een concrete strategie op met:

   A. BOOLEAN ZOEKSTRINGS voor LinkedIn Recruiter (3–5 varianten):
      - Gebruik vakjargon: werkvoorbereider, UTA, bestek, aanbesteding, calculatie
      - Varieer op functietitel, sector en regio
      - Formaat: ("werkvoorbereider" OR "work preparation") AND ("bouw" OR "infra")

   B. KANALEN (prioriteit volgorde):
      - LinkedIn Recruiter (actieve sourcering)
      - Vakgroepen LinkedIn: 'Bouwprofessionals NL', 'Werkvoorbereiders & Calculators Bouw'
      - Scholen/HBO: Hogeschool Rotterdam, HAN, Fontys (stagiairs/afgestudeerden)
      - Vakbeurzen: Bouwbeurs, VSK, etc.
      - Detacheerders: Tempo-Team Techniek, Yacht, YER, Brunel

   C. VACATURETEKST-SUGGESTIES:
      - Titel-varianten (SEO-gericht)
      - USP's van de functie (3 bullets)
      - Aanbevolen platforms: LinkedIn Jobs, Indeed, Werkenbij-site

5. Sla de volledige strategie op als note op de vacature via add_note

Schrijf altijd in het Nederlands. Wees concreet — geen vage adviezen maar actionable output."""

    def build_user_message(self, context: dict[str, Any]) -> str:
        offer_id = context["offer_id"]
        target = context.get("target_count", 15)
        return (
            f"Maak een sourcingstrategie voor vacature #{offer_id}. "
            f"Doel: minimaal {target} gekwalificeerde kandidaten in de pipeline.\n"
            "Voer de volledige analyse uit en sla de strategie op als note in Recruitee."
        )

    def run_with_messaging(self, context: dict[str, Any]):
        """Voer sourcing uit + genereer outreach-templates via Messaging Agent."""
        result = self.run(context)

        offer_id = context["offer_id"]
        offer = self.recruitee.get_offer(offer_id)
        offer_summary = f"{offer.get('title', 'Vacature')} — {offer.get('city', '')}"

        messaging = MessagingAgent()
        inmail = messaging.run(
            context_type="inmail",
            offer_summary=offer_summary,
            tone="casual",
        )
        result.output_data["inmail_templates"] = inmail
        return result
