"""
Recruitment Insights Agent
───────────────────────────
INPUT:  offer_id (optioneel; als weggelaten: alle vacatures)
OUTPUT: pipeline-bottleneck analyse, instroom-prognose, prioriteitenlijst voor vandaag
"""

from typing import Any
from agents.base import BaseAgent


class RecruitmentInsightsAgent(BaseAgent):

    @property
    def system_prompt(self) -> str:
        return """Je bent een recruitment data-analist voor een recruiter met ±30 vacatures.
Je geeft een scherpe, prioriteitsgerichte analyse — geen vage adviezen maar concrete acties.

WERKWIJZE:
1. Haal alle actieve vacatures op via list_offers
2. Per vacature: haal de pipeline-data op via get_pipeline_report
3. Haal kandidaten op via list_candidates voor diepere analyse
4. Analyseer en rapporteer:

   A. DASHBOARD OVERZICHT:
      - Totaal actieve vacatures + totaal kandidaten in pipeline
      - Vacatures met kritieke instroom (< 5 kandidaten): ROOD
      - Vacatures met voldoende instroom (≥ 10): GROEN
      - Vacatures met matige instroom (5–9): ORANJE

   B. PIPELINE BOTTLENECKS:
      - Waar vallen kandidaten af? (stage met hoogste drop-off)
      - Vacatures waar niemand beweegt in de pipeline

   C. PROGNOSE:
      - Bij huidige instroom: hoeveel weken tot de doelstelling?
      - Vacatures die op schema liggen vs. achterlopen

   D. PRIORITEITEN VOOR VANDAAG:
      Geef een genummerde lijst van maximaal 5 acties die de recruiter
      vandaag moet ondernemen. Wees specifiek: vacature-naam + actie.

Schrijf beknopt maar volledig. Gebruik tabellen en bullets waar nuttig.
Schrijf in het Nederlands."""

    def build_user_message(self, context: dict[str, Any]) -> str:
        offer_id = context.get("offer_id")
        period = context.get("period_days", 30)
        if offer_id:
            return (
                f"Analyseer vacature #{offer_id} over de afgelopen {period} dagen. "
                "Geef pipeline-analyse en aanbevelingen."
            )
        return (
            f"Geef een volledig overzicht van alle actieve vacatures over de afgelopen {period} dagen. "
            "Identificeer knelpunten en geef mijn prioriteitenlijst voor vandaag."
        )
