"""
Recruitee API client — thin wrapper rondom de REST API.
Dekt de endpoints die de agents nodig hebben.
Docs: https://docs.recruitee.com/reference
"""

import httpx
from tenacity import retry, stop_after_attempt, wait_exponential
from typing import Any
from config.settings import settings


class RecruiteeClient:
    def __init__(self):
        self.base_url = settings.recruitee_api_url
        self.headers = {
            "Authorization": f"Bearer {settings.recruitee_api_token}",
            "Content-Type": "application/json",
        }
        self._client = httpx.Client(headers=self.headers, timeout=30)

    # ── Offers (vacatures) ────────────────────────────────────────────────────

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(min=1, max=8))
    def list_offers(self, scope: str = "active") -> list[dict]:
        """Haal alle actieve vacatures op."""
        r = self._client.get(f"{self.base_url}/offers", params={"scope": scope})
        r.raise_for_status()
        return r.json().get("offers", [])

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(min=1, max=8))
    def get_offer(self, offer_id: int) -> dict:
        r = self._client.get(f"{self.base_url}/offers/{offer_id}")
        r.raise_for_status()
        return r.json().get("offer", {})

    # ── Candidates ────────────────────────────────────────────────────────────

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(min=1, max=8))
    def list_candidates(
        self,
        offer_id: int | None = None,
        stage_id: int | None = None,
        limit: int = 100,
        page: int = 0,
    ) -> list[dict]:
        params: dict[str, Any] = {"limit": limit, "offset": page * limit}
        if offer_id:
            params["offer_id"] = offer_id
        if stage_id:
            params["stage_id"] = stage_id
        r = self._client.get(f"{self.base_url}/candidates", params=params)
        r.raise_for_status()
        return r.json().get("candidates", [])

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(min=1, max=8))
    def get_candidate(self, candidate_id: int) -> dict:
        r = self._client.get(f"{self.base_url}/candidates/{candidate_id}")
        r.raise_for_status()
        return r.json().get("candidate", {})

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(min=1, max=8))
    def update_candidate(self, candidate_id: int, payload: dict) -> dict:
        r = self._client.patch(
            f"{self.base_url}/candidates/{candidate_id}",
            json={"candidate": payload},
        )
        r.raise_for_status()
        return r.json().get("candidate", {})

    # ── Tags ──────────────────────────────────────────────────────────────────

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(min=1, max=8))
    def add_tags(self, candidate_id: int, tags: list[str]) -> dict:
        r = self._client.post(
            f"{self.base_url}/candidates/{candidate_id}/tags",
            json={"tags": tags},
        )
        r.raise_for_status()
        return r.json()

    # ── Notes ─────────────────────────────────────────────────────────────────

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(min=1, max=8))
    def add_note(self, candidate_id: int, body: str) -> dict:
        r = self._client.post(
            f"{self.base_url}/candidates/{candidate_id}/notes",
            json={"note": {"body": body}},
        )
        r.raise_for_status()
        return r.json()

    # ── Pipeline / Stage moves ────────────────────────────────────────────────

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(min=1, max=8))
    def move_to_stage(self, candidate_id: int, stage_id: int, offer_id: int) -> dict:
        r = self._client.post(
            f"{self.base_url}/offers/{offer_id}/candidates/{candidate_id}/move",
            json={"stage_id": stage_id},
        )
        r.raise_for_status()
        return r.json()

    # ── Analytics ─────────────────────────────────────────────────────────────

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(min=1, max=8))
    def get_pipeline_report(self, offer_id: int) -> dict:
        r = self._client.get(
            f"{self.base_url}/analytics/pipeline",
            params={"offer_id": offer_id},
        )
        r.raise_for_status()
        return r.json()

    # ── Sourcing / Referrals ──────────────────────────────────────────────────

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(min=1, max=8))
    def create_candidate(self, payload: dict) -> dict:
        """Maak een nieuwe kandidaat aan (bijv. vanuit sourcing of agency intake)."""
        r = self._client.post(
            f"{self.base_url}/candidates",
            json={"candidate": payload},
        )
        r.raise_for_status()
        return r.json().get("candidate", {})

    def close(self):
        self._client.close()

    def __enter__(self):
        return self

    def __exit__(self, *_):
        self.close()
