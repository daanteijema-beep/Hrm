"""
Tool-definities voor de Claude agents (tool_use protocol).
Elke functie hier = één tool die een agent kan aanroepen.
"""

RECRUITEE_TOOLS = [
    {
        "name": "list_offers",
        "description": "Haal alle actieve vacatures op uit Recruitee.",
        "input_schema": {
            "type": "object",
            "properties": {
                "scope": {
                    "type": "string",
                    "enum": ["active", "archived", "draft"],
                    "description": "Filter op status van de vacature.",
                    "default": "active",
                }
            },
            "required": [],
        },
    },
    {
        "name": "get_offer",
        "description": "Haal detail op van één vacature inclusief pipeline-stages.",
        "input_schema": {
            "type": "object",
            "properties": {
                "offer_id": {"type": "integer", "description": "Recruitee offer ID"}
            },
            "required": ["offer_id"],
        },
    },
    {
        "name": "list_candidates",
        "description": "Haal kandidaten op, optioneel gefilterd op vacature of stage.",
        "input_schema": {
            "type": "object",
            "properties": {
                "offer_id": {"type": "integer", "description": "Filter op vacature ID"},
                "stage_id": {"type": "integer", "description": "Filter op pipeline stage"},
                "limit": {"type": "integer", "default": 50},
                "page": {"type": "integer", "default": 0},
            },
            "required": [],
        },
    },
    {
        "name": "get_candidate",
        "description": "Haal volledig profiel van één kandidaat op.",
        "input_schema": {
            "type": "object",
            "properties": {
                "candidate_id": {"type": "integer", "description": "Recruitee candidate ID"}
            },
            "required": ["candidate_id"],
        },
    },
    {
        "name": "add_note",
        "description": "Schrijf een AI-analyse of aantekening op een kandidaatprofiel.",
        "input_schema": {
            "type": "object",
            "properties": {
                "candidate_id": {"type": "integer"},
                "body": {"type": "string", "description": "Tekst van de noot (markdown ondersteund)"},
            },
            "required": ["candidate_id", "body"],
        },
    },
    {
        "name": "add_tags",
        "description": "Voeg tags toe aan een kandidaat voor segmentatie en filtering.",
        "input_schema": {
            "type": "object",
            "properties": {
                "candidate_id": {"type": "integer"},
                "tags": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Lijst van tags, bijv. ['prioriteit-hoog', 'werkvoorbereider', 'beschikbaar-direct']",
                },
            },
            "required": ["candidate_id", "tags"],
        },
    },
    {
        "name": "update_candidate",
        "description": "Update velden op een kandidaatprofiel (bijv. custom fields, score).",
        "input_schema": {
            "type": "object",
            "properties": {
                "candidate_id": {"type": "integer"},
                "payload": {
                    "type": "object",
                    "description": "Velden om te updaten, bijv. {'custom_fields': {'score': 85}}",
                },
            },
            "required": ["candidate_id", "payload"],
        },
    },
    {
        "name": "move_to_stage",
        "description": "Verplaats een kandidaat naar een andere pipeline stage.",
        "input_schema": {
            "type": "object",
            "properties": {
                "candidate_id": {"type": "integer"},
                "offer_id": {"type": "integer"},
                "stage_id": {"type": "integer"},
            },
            "required": ["candidate_id", "offer_id", "stage_id"],
        },
    },
    {
        "name": "get_pipeline_report",
        "description": "Haal pipeline analytics op voor een vacature (conversieratio's per stage).",
        "input_schema": {
            "type": "object",
            "properties": {
                "offer_id": {"type": "integer"}
            },
            "required": ["offer_id"],
        },
    },
    {
        "name": "create_candidate",
        "description": "Maak een nieuwe kandidaat aan in Recruitee (bijv. vanuit sourcing of bureau-CV).",
        "input_schema": {
            "type": "object",
            "properties": {
                "payload": {
                    "type": "object",
                    "description": "Kandidaatdata: name, email, phone, offer_ids, source, custom_fields",
                }
            },
            "required": ["payload"],
        },
    },
]
