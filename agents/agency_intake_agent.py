"""
Agency Intake Agent
────────────────────
INPUT:  ruwe CV-tekst, offer_id, source_agency
OUTPUT: nieuw kandidaatprofiel in Recruitee + automatische enrichment

Verwerkt CV's van detacheerders die per e-mail binnenkomen (copy-paste in terminal)
of via Recruitee Agency Hub (kandidaat staat al in ATS, voer dan enrichment uit).
"""

from typing import Any
from agents.base import BaseAgent
from agents.enrichment_agent import CandidateEnrichmentAgent


class AgencyIntakeAgent(BaseAgent):

    @property
    def system_prompt(self) -> str:
        return """Je bent een data-extractie specialist voor recruitment in de bouwsector.
Je taak is CV-teksten omzetten naar gestructureerde kandidaatprofielen in Recruitee.

WERKWIJZE:
1. Analyseer de ruwe CV-tekst grondig
2. Extraheer de volgende velden:
   - Naam (volledige naam)
   - E-mailadres (als aanwezig)
   - Telefoonnummer (als aanwezig)
   - Huidige functietitel
   - Aantal jaren werkervaring (totaal)
   - Top-5 vaardigheden (meest relevant voor bouwsector)
   - Opleidingsniveau (MBO/HBO/WO) en richting
   - Beschikbaarheid (als vermeld)
   - Woonplaats/regio

3. Maak de kandidaat aan in Recruitee via create_candidate met:
   - name, email, phone
   - offer_ids: [het opgegeven offer_id]
   - tags: ["bureau-{source_agency}", "ai-geanalyseerd"]
   - profile: samenvatting van bovenstaande

4. Voeg een intake-noot toe via add_note met:
   - Bron: bureau-naam
   - Datum ontvangen
   - Ruwe samenvatting van het CV

BELANGRIJK:
- Als een veld niet in het CV staat: laat het leeg, gok niet
- Namen van bureaus: gebruik altijd lowercase met koppelteken (bijv. "tempo-team")
- Schrijf altijd in het Nederlands"""

    def build_user_message(self, context: dict[str, Any]) -> str:
        cv_text = context["cv_text"]
        offer_id = context["offer_id"]
        agency = context.get("source_agency", "onbekend-bureau")
        return (
            f"Verwerk dit CV van bureau '{agency}' voor vacature #{offer_id}.\n\n"
            f"--- CV TEKST ---\n{cv_text}\n--- EINDE CV ---\n\n"
            "Maak de kandidaat aan in Recruitee en voeg de intake-noot toe."
        )

    def run_with_enrichment(self, context: dict[str, Any]):
        """Intake + directe enrichment van de nieuwe kandidaat."""
        intake_result = self.run(context)

        new_candidate_id = intake_result.output_data.get("new_candidate_id")
        if not new_candidate_id:
            candidates = self.recruitee.list_candidates(offer_id=context["offer_id"])
            if candidates:
                new_candidate_id = candidates[-1]["id"]

        if new_candidate_id:
            enrichment = CandidateEnrichmentAgent()
            enrichment_result = enrichment.run({
                "candidate_id": new_candidate_id,
                "offer_id": context["offer_id"],
                "extra_info": f"Kandidaat aangeleverd door bureau {context.get('source_agency', '')}",
            })
            intake_result.output_data["enrichment"] = enrichment_result.summary
            intake_result.actions_taken.extend(enrichment_result.actions_taken)

        return intake_result
