"""
Mock Recruitee client voor development zonder live API-token.
Activeer via: RECRUITEE_USE_MOCK=true in .env

Zelfde interface als RecruiteeClient — agents merken geen verschil.
"""

from datetime import datetime, timedelta


_OFFERS = [
    {"id": 1, "title": "Werkvoorbereider Utiliteitsbouw", "city": "Amsterdam", "status": "published",
     "candidates_count": 7, "created_at": "2026-03-01", "pipeline_template_id": 10},
    {"id": 2, "title": "Werkvoorbereider Infrastractuur", "city": "Rotterdam", "status": "published",
     "candidates_count": 4, "created_at": "2026-03-10", "pipeline_template_id": 10},
    {"id": 3, "title": "Werkvoorbereider Woningbouw", "city": "Utrecht", "status": "published",
     "candidates_count": 12, "created_at": "2026-02-15", "pipeline_template_id": 10},
    {"id": 4, "title": "Calculator Bouwbedrijf", "city": "Den Haag", "status": "published",
     "candidates_count": 3, "created_at": "2026-03-20", "pipeline_template_id": 10},
]

_CANDIDATES = [
    {"id": 1, "name": "Jan de Vries", "email": "jan@example.com", "phone": "0612345678",
     "tags": ["werkvoorbereider", "medior"], "offer_ids": [1],
     "created_at": (datetime.now() - timedelta(days=2)).isoformat(),
     "stage_id": 101,
     "profile": {
         "summary": "7 jaar ervaring als werkvoorbereider utiliteitsbouw. Gewerkt bij BAM en Heijmans. "
                    "Bekend met Autocad, MS Project en BIM (Revit basis). HBO Bouwkunde afgerond. "
                    "Beschikbaar per 1 juni 2026. Regio Amsterdam/Utrecht.",
         "experience_years": 7,
         "education": "HBO Bouwkunde",
         "skills": ["Autocad", "MS Project", "BIM/Revit", "bestekken", "UTA"],
     }},
    {"id": 2, "name": "Fatima El Amrani", "email": "fatima@example.com", "phone": "0698765432",
     "tags": ["werkvoorbereider", "senior"], "offer_ids": [1, 3],
     "created_at": (datetime.now() - timedelta(days=5)).isoformat(),
     "stage_id": 102,
     "profile": {
         "summary": "12 jaar werkvoorbereider, waarvan 5 jaar projectleider. Groot netwerk in bouwsector. "
                    "Beschikbaar direct. Rijbewijs B. Woonplaats Utrecht.",
         "experience_years": 12,
         "education": "HBO Civiele Techniek",
         "skills": ["Autocad", "plannen", "calculatie", "BIM", "aanbesteding"],
     }},
    {"id": 3, "name": "Pieter Bakker", "email": "pieter@example.com", "phone": "0623456789",
     "tags": ["junior"], "offer_ids": [2],
     "created_at": (datetime.now() - timedelta(days=30)).isoformat(),
     "stage_id": 101,
     "profile": {
         "summary": "MBO Bouwkunde afgerond, 1 jaar stage bij aannemersbedrijf. Weinig werkervaring. "
                    "Leergierig, beschikbaar direct.",
         "experience_years": 1,
         "education": "MBO Bouwkunde",
         "skills": ["Autocad basis", "tekeningen lezen"],
     }},
    {"id": 4, "name": "Sandra Jansen", "email": "sandra@example.com", "phone": "0645678901",
     "tags": ["werkvoorbereider", "medior", "bureau-tempo-team"], "offer_ids": [3],
     "created_at": (datetime.now() - timedelta(days=45)).isoformat(),
     "stage_id": 103,
     "profile": {
         "summary": "5 jaar werkvoorbereider woningbouw via Tempo-Team. Eigen netwerk in woningcorporaties. "
                    "Beschikbaar over 2 maanden. Vraagt €4.500 bruto.",
         "experience_years": 5,
         "education": "HBO Bouwkunde",
         "skills": ["tekeningen", "plannen", "calculatie", "woningbouw"],
     }},
]

_NOTES: dict[int, list[dict]] = {}
_TAGS: dict[int, list[str]] = {c["id"]: list(c["tags"]) for c in _CANDIDATES}
_CUSTOM_FIELDS: dict[int, dict] = {}

_PIPELINE_STAGES = [
    {"id": 101, "name": "Nieuw", "position": 1},
    {"id": 102, "name": "Intake gepland", "position": 2},
    {"id": 103, "name": "Interview", "position": 3},
    {"id": 104, "name": "Shortlist", "position": 4},
    {"id": 105, "name": "Aanbod", "position": 5},
    {"id": 106, "name": "Geplaatst", "position": 6},
]


class MockRecruiteeClient:

    # ── Offers ────────────────────────────────────────────────────────────────

    def list_offers(self, scope: str = "active") -> list[dict]:
        return [o for o in _OFFERS if o["status"] == "published"]

    def get_offer(self, offer_id: int) -> dict:
        offer = next((o for o in _OFFERS if o["id"] == offer_id), None)
        if not offer:
            return {"error": f"Offer {offer_id} niet gevonden"}
        return {**offer, "pipeline_stages": _PIPELINE_STAGES}

    # ── Candidates ────────────────────────────────────────────────────────────

    def list_candidates(self, offer_id: int | None = None, stage_id: int | None = None,
                        limit: int = 100, page: int = 0) -> list[dict]:
        result = list(_CANDIDATES)
        if offer_id:
            result = [c for c in result if offer_id in c.get("offer_ids", [])]
        if stage_id:
            result = [c for c in result if c.get("stage_id") == stage_id]
        start = page * limit
        return result[start: start + limit]

    def get_candidate(self, candidate_id: int) -> dict:
        c = next((c for c in _CANDIDATES if c["id"] == candidate_id), None)
        if not c:
            return {"error": f"Kandidaat {candidate_id} niet gevonden"}
        return {**c, "tags": _TAGS.get(candidate_id, []),
                "custom_fields": _CUSTOM_FIELDS.get(candidate_id, {}),
                "notes": _NOTES.get(candidate_id, [])}

    def update_candidate(self, candidate_id: int, payload: dict) -> dict:
        c = next((c for c in _CANDIDATES if c["id"] == candidate_id), None)
        if not c:
            return {"error": f"Kandidaat {candidate_id} niet gevonden"}
        if "custom_fields" in payload:
            _CUSTOM_FIELDS.setdefault(candidate_id, {}).update(payload["custom_fields"])
        print(f"  [MOCK] kandidaat {candidate_id} geüpdatet: {payload}")
        return self.get_candidate(candidate_id)

    # ── Tags ──────────────────────────────────────────────────────────────────

    def add_tags(self, candidate_id: int, tags: list[str]) -> dict:
        existing = _TAGS.setdefault(candidate_id, [])
        for t in tags:
            if t not in existing:
                existing.append(t)
        print(f"  [MOCK] tags toegevoegd aan kandidaat {candidate_id}: {tags}")
        return {"tags": existing}

    # ── Notes ─────────────────────────────────────────────────────────────────

    def add_note(self, candidate_id: int, body: str) -> dict:
        note = {"id": len(_NOTES.get(candidate_id, [])) + 1,
                "body": body, "created_at": datetime.now().isoformat()}
        _NOTES.setdefault(candidate_id, []).append(note)
        print(f"  [MOCK] noot toegevoegd aan kandidaat {candidate_id} ({len(body)} tekens)")
        return note

    # ── Pipeline ──────────────────────────────────────────────────────────────

    def move_to_stage(self, candidate_id: int, stage_id: int, offer_id: int) -> dict:
        c = next((c for c in _CANDIDATES if c["id"] == candidate_id), None)
        if c:
            c["stage_id"] = stage_id
        print(f"  [MOCK] kandidaat {candidate_id} naar stage {stage_id}")
        return {"success": True}

    # ── Analytics ─────────────────────────────────────────────────────────────

    def get_pipeline_report(self, offer_id: int) -> dict:
        candidates = self.list_candidates(offer_id=offer_id)
        stage_counts: dict[int, int] = {}
        for c in candidates:
            s = c.get("stage_id", 101)
            stage_counts[s] = stage_counts.get(s, 0) + 1
        return {
            "offer_id": offer_id,
            "total_candidates": len(candidates),
            "stages": [
                {**stage, "count": stage_counts.get(stage["id"], 0)}
                for stage in _PIPELINE_STAGES
            ],
            "conversion_rate": round(len(candidates) / max(len(candidates) * 2, 1) * 100, 1),
        }

    # ── Sourcing ──────────────────────────────────────────────────────────────

    def create_candidate(self, payload: dict) -> dict:
        new_id = max(c["id"] for c in _CANDIDATES) + 1
        new_candidate = {
            "id": new_id,
            "name": payload.get("name", "Onbekend"),
            "email": payload.get("email", ""),
            "phone": payload.get("phone", ""),
            "tags": payload.get("tags", []),
            "offer_ids": payload.get("offer_ids", []),
            "created_at": datetime.now().isoformat(),
            "stage_id": 101,
            "profile": payload.get("profile", {}),
        }
        _CANDIDATES.append(new_candidate)
        _TAGS[new_id] = new_candidate["tags"]
        print(f"  [MOCK] kandidaat aangemaakt: #{new_id} — {new_candidate['name']}")
        return new_candidate

    def close(self):
        pass

    def __enter__(self):
        return self

    def __exit__(self, *_):
        pass
