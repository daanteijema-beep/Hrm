"""
Interactieve chat-assistent — stelt vragen over Recruitee-data.
Aanroepen via: python main.py chat

Typ 'exit' of 'stop' om te stoppen.
"""

import json
import anthropic
from rich.console import Console
from rich.panel import Panel
from rich.markdown import Markdown
from config.settings import settings
from tools.recruitee_tools import RECRUITEE_TOOLS


def _get_client():
    if settings.recruitee_use_mock:
        from api.mock_client import MockRecruiteeClient
        return MockRecruiteeClient()
    from api.recruitee_client import RecruiteeClient
    return RecruiteeClient()


SYSTEM_PROMPT = """Je bent een persoonlijke recruitment assistent voor een senior recruiter
in de Nederlandse bouwsector. Je hebt toegang tot Recruitee-data via tools.

Je helpt met vragen zoals:
- "Wie zijn mijn beste kandidaten voor vacature X?"
- "Hoeveel kandidaten heb ik voor werkvoorbereider-vacatures?"
- "Welke vacatures hebben te weinig instroom?"
- "Wat zijn de tags van kandidaat Y?"

Gebruik altijd Recruitee-tools om actuele data op te halen.
Antwoord in het Nederlands. Wees beknopt en direct."""


def _dispatch(tool_name: str, tool_input: dict, recruitee):
    try:
        match tool_name:
            case "list_offers":
                return recruitee.list_offers(**tool_input)
            case "get_offer":
                return recruitee.get_offer(**tool_input)
            case "list_candidates":
                return recruitee.list_candidates(**tool_input)
            case "get_candidate":
                return recruitee.get_candidate(**tool_input)
            case "add_note":
                return recruitee.add_note(**tool_input)
            case "add_tags":
                return recruitee.add_tags(**tool_input)
            case "update_candidate":
                return recruitee.update_candidate(**tool_input)
            case "get_pipeline_report":
                return recruitee.get_pipeline_report(**tool_input)
            case _:
                return {"error": f"Onbekende tool: {tool_name}"}
    except Exception as e:
        return {"error": str(e)}


def run_chat():
    console = Console()
    ai = anthropic.Anthropic(api_key=settings.anthropic_api_key)
    recruitee = _get_client()
    messages: list[dict] = []

    console.print(Panel.fit(
        "[bold cyan]AI Recruitment Assistent[/bold cyan]\n"
        "[dim]Stel vragen over je Recruitee-data. Typ 'exit' om te stoppen.[/dim]",
        border_style="cyan",
    ))

    while True:
        try:
            user_input = console.input("\n[bold green]Jij:[/bold green] ").strip()
        except (EOFError, KeyboardInterrupt):
            break

        if user_input.lower() in ("exit", "stop", "quit", "q"):
            console.print("[dim]Tot de volgende keer![/dim]")
            break

        if not user_input:
            continue

        messages.append({"role": "user", "content": user_input})

        with console.status("[dim]Nadenken...[/dim]"):
            for _ in range(10):
                response = ai.messages.create(
                    model=settings.ai_model,
                    max_tokens=2000,
                    system=SYSTEM_PROMPT,
                    tools=RECRUITEE_TOOLS,
                    messages=messages,
                )

                messages.append({"role": "assistant", "content": response.content})

                if response.stop_reason == "end_turn":
                    break

                if response.stop_reason == "tool_use":
                    tool_results = []
                    for block in response.content:
                        if block.type == "tool_use":
                            result = _dispatch(block.name, block.input, recruitee)
                            tool_results.append({
                                "type": "tool_result",
                                "tool_use_id": block.id,
                                "content": json.dumps(result, ensure_ascii=False, default=str),
                            })
                    messages.append({"role": "user", "content": tool_results})
                else:
                    break

        for block in response.content:
            if hasattr(block, "text") and block.text:
                console.print("\n[bold blue]Assistent:[/bold blue]")
                console.print(Markdown(block.text))
