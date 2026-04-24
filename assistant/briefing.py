"""
Dagelijkse Briefing — ochtendroutine voor de recruiter.
Aanroepen via: python main.py briefing

Combineert: Insights Agent + Rediscovery Agent + Hiring Manager Agent.
Output: prioriteitenlijst voor vandaag.
"""

from datetime import date
from rich.console import Console
from rich.panel import Panel
from rich.markdown import Markdown
from rich.rule import Rule
from agents.insights_agent import RecruitmentInsightsAgent
from agents.rediscovery_agent import TalentRediscoveryAgent
from agents.hiring_manager_agent import HiringManagerAgent


def run_briefing():
    console = Console()
    today = date.today().strftime("%A %d %B %Y")

    console.print(Panel.fit(
        f"[bold cyan]Dagelijkse Briefing — {today}[/bold cyan]\n"
        "[dim]Automatisch gegenereerd op basis van Recruitee-data[/dim]",
        border_style="cyan",
    ))

    # ── Stap 1: Pipeline insights ─────────────────────────────────────────────
    console.print(Rule("[bold magenta]1. Pipeline Analyse[/bold magenta]"))
    with console.status("[dim]Insights Agent analyseert pipeline...[/dim]"):
        insights = RecruitmentInsightsAgent()
        insights_result = insights.run({"period_days": 7})

    console.print(Markdown(insights_result.summary))

    # ── Stap 2: Slapende kandidaten ───────────────────────────────────────────
    console.print(Rule("[bold yellow]2. Heractivatie Kandidaten[/bold yellow]"))
    with console.status("[dim]Rediscovery Agent zoekt slapende kandidaten...[/dim]"):
        rediscovery = TalentRediscoveryAgent()
        rediscovery_result = rediscovery.run({"days_inactive": 14})

    console.print(Markdown(rediscovery_result.summary))

    # ── Stap 3: Hiring manager acties ─────────────────────────────────────────
    console.print(Rule("[bold green]3. Hiring Manager Updates[/bold green]"))

    def _get_client():
        from config.settings import settings
        if settings.recruitee_use_mock:
            from api.mock_client import MockRecruiteeClient
            return MockRecruiteeClient()
        from api.recruitee_client import RecruiteeClient
        return RecruiteeClient()

    client = _get_client()
    offers = client.list_offers()
    stuck = [
        o for o in offers
        if o.get("candidates_count", 0) >= 3
    ][:2]

    if stuck:
        for offer in stuck:
            with console.status(f"[dim]Update voor vacature {offer['title']}...[/dim]"):
                hm_agent = HiringManagerAgent()
                hm_result = hm_agent.run({
                    "offer_id": offer["id"],
                    "update_type": "weekly_status",
                })
            console.print(f"\n[bold]{offer['title']}:[/bold]")
            console.print(Markdown(hm_result.summary[:600] + ("..." if len(hm_result.summary) > 600 else "")))
    else:
        console.print("[dim]Geen vacatures met voldoende data voor hiring manager updates.[/dim]")

    # ── Samenvatting ──────────────────────────────────────────────────────────
    console.print(Rule())
    acties = []
    for r in [insights_result, rediscovery_result]:
        acties.extend(r.actions_taken[:3])

    if acties:
        console.print(Panel(
            "\n".join(f"  • {a}" for a in acties[:8]),
            title="[bold]Uitgevoerde acties[/bold]",
            border_style="dim",
        ))

    console.print(f"\n[dim]Briefing gegenereerd op {today}. Goeie dag![/dim]\n")
