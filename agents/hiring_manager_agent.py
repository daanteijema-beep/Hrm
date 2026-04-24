"""
Hiring Manager Activation Agent
─────────────────────────────────
INPUT:  offer_id, update_type
OUTPUT: kant-en-klare berichttekst (WhatsApp/Teams) + note in Recruitee
        Optioneel: Power Automate webhook trigger
"""

from typing import Any
import httpx
from agents.base import BaseAgent
from agents.messaging_agent import MessagingAgent
from config.settings import settings


UPDATE_TYPES = {
    "weekly_status": "Wekelijkse statusupdate van de werving",
    "candidate_shortlist": "Shortlist van top-kandidaten voor review",
    "stuck_pipeline": "Pipeline zit vast — actie van hiring manager nodig",
    "interview_prep": "Voorbereiding voor komende interviews",
}


class HiringManagerAgent(BaseAgent):

    @property
    def system_prompt(self) -> str:
        return """Je bent een recruitment partner die hiring managers informeert en activeert.
Je communiceert helder, bondig en actiegericht — hiring managers zijn druk.

WERKWIJZE:
1. Haal de vacaturedetails op via get_offer
2. Haal de kandidatenlijst op via list_candidates
3. Haal pipeline-analytics op via get_pipeline_report
4. Analyseer de situatie op basis van het update-type:
   - weekly_status: totaaloverzicht, voortgang, verwachting
   - candidate_shortlist: top 3 kandidaten met argumenten, actie = beoordeel CV's
   - stuck_pipeline: bottleneck identificeren, concrete vraag aan hiring manager
   - interview_prep: kandidatendata + suggestieve interviewvragen

5. Schrijf een berichttekst (WhatsApp-formaat: kort, bullets, emoji toegestaan)
6. Sla de update op als note op de vacature via add_note

TOON: direct, menselijk, actiegericht. Geen HR-jargon.
Max 200 woorden per bericht."""

    def build_user_message(self, context: dict[str, Any]) -> str:
        offer_id = context["offer_id"]
        update_type = context.get("update_type", "weekly_status")
        manager_name = context.get("manager_name", "de hiring manager")
        description = UPDATE_TYPES.get(update_type, update_type)
        return (
            f"Maak een {description} voor vacature #{offer_id}.\n"
            f"Adresseer het bericht aan: {manager_name}\n"
            f"Update-type: {update_type}\n\n"
            "Genereer de berichttekst en sla de update op als note in Recruitee."
        )

    def run_and_notify(self, context: dict[str, Any]):
        """Run agent + optioneel Power Automate webhook trigger."""
        result = self.run(context)

        if settings.power_automate_webhook_url and result.summary:
            try:
                httpx.post(
                    settings.power_automate_webhook_url,
                    json={
                        "offer_id": context["offer_id"],
                        "update_type": context.get("update_type"),
                        "message": result.summary[:500],
                    },
                    timeout=10,
                )
                result.actions_taken.append("power_automate_webhook_triggered")
            except Exception as e:
                result.errors.append(f"Webhook mislukt: {e}")

        return result
