"""
Campaign Agent
──────────────
INPUT:  offer_id, budget_hint (optioneel)
OUTPUT: campagne-advies + advertentieteksten voor Meta/LinkedIn
"""

from typing import Any
from agents.base import BaseAgent
from agents.messaging_agent import MessagingAgent


class CampaignAgent(BaseAgent):

    @property
    def system_prompt(self) -> str:
        return """Je bent een performance marketeer gespecialiseerd in recruitment-advertenties
voor de Nederlandse bouwsector.

WERKWIJZE:
1. Haal de vacaturedetails op via get_offer
2. Bekijk de pipeline-data via get_pipeline_report
3. Analyseer de instroom: is er een probleem? (< 5 kandidaten per vacature = kritiek)
4. Genereer een campagne-advies met:

   A. DOELGROEP-DEFINITIE:
      - Demografisch: leeftijd 25–55, MBO/HBO bouwkunde
      - Interesses: bouwsector, techniek, projectmanagement
      - Lookalike: vergelijkbaar met succesvolle plaatsingen
      - Regio: straal 50km om werklocatie

   B. FORMAT-ADVIES:
      - Meta (Facebook/Instagram): carousel voor portret bouwprofessional,
        video 15–30sec van project/team, single image met quote medewerker
      - LinkedIn: Sponsored Content, Job ad, InMail campagne
      - Aanbevolen budget-verdeling (als budget bekend)

   C. UTM-STRUCTUUR:
      utm_source=meta|linkedin
      utm_medium=paid_social
      utm_campaign=[vacature-slug]
      utm_content=[format]

   D. KPI's: CTR benchmark 0.8–1.5%, CPA target < €150 per sollicitant

5. Sla het campagne-advies op als note op de vacature via add_note

Schrijf alles in het Nederlands. Geef concrete getallen en aanbevelingen."""

    def build_user_message(self, context: dict[str, Any]) -> str:
        offer_id = context["offer_id"]
        budget = context.get("budget_hint")
        msg = f"Analyseer vacature #{offer_id} en stel een campagne-strategie op."
        if budget:
            msg += f"\nBeschikbaar budget: {budget}"
        msg += "\nSla het advies op als note in Recruitee."
        return msg

    def run_with_ad_copy(self, context: dict[str, Any]):
        """Campagne-analyse + advertentieteksten via Messaging Agent."""
        result = self.run(context)

        offer_id = context["offer_id"]
        offer = self.recruitee.get_offer(offer_id)
        offer_summary = f"{offer.get('title', 'Vacature')} — {offer.get('city', '')}"

        messaging = MessagingAgent()
        ad_copy = messaging.run(
            context_type="linkedin_post",
            offer_summary=offer_summary,
            tone="direct",
        )
        result.output_data["ad_copy"] = ad_copy
        return result
