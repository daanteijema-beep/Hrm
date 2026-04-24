"""
AI Recruitment Agent Systeem — CLI entry point
══════════════════════════════════════════════
Gebruik:
  python main.py dashboard                          Overzicht alle vacatures
  python main.py enrich --candidate 123             Analyseer kandidaat
  python main.py enrich --candidate 123 --offer 1   Analyseer t.o.v. vacature
  python main.py source --offer 1                   Sourcingstrategie
  python main.py source --offer 1 --target 20       Doel: 20 kandidaten
  python main.py intake --offer 1                   Bureau-CV verwerken
  python main.py campaign --offer 1                 Campagne-advies
  python main.py hiring-update --offer 1            Hiring manager update
  python main.py rediscover --offer 1               Slapende kandidaten
  python main.py insights                           Pipeline-analyse
  python main.py insights --offer 1                 Analyse één vacature
  python main.py chat                               Interactieve assistent
  python main.py briefing                           Dagelijkse briefing
  python main.py setup                              Recruitee inrichten (dry-run)
  python main.py setup --no-dry-run                 Recruitee inrichten (live)
"""

import typer
from typing import Optional
from rich.console import Console
from rich.panel import Panel
from rich.markdown import Markdown

app = typer.Typer(
    name="hrm",
    help="AI Recruitment Agent Systeem — bovenop Recruitee",
    no_args_is_help=True,
)
console = Console()


def _print_result(result):
    """Standaard output van AgentResult."""
    if result.summary:
        console.print(Markdown(result.summary))
    if result.actions_taken:
        console.print(f"\n[dim]Acties uitgevoerd: {', '.join(result.actions_taken[:5])}[/dim]")
    if result.errors:
        for e in result.errors:
            console.print(f"[red]Fout: {e}[/red]")


# ── dashboard ─────────────────────────────────────────────────────────────────

@app.command()
def dashboard():
    """Toon overzicht van alle vacatures, instroom en topkandidaten."""
    from dashboard.terminal import render_dashboard
    render_dashboard(console)


# ── enrich ────────────────────────────────────────────────────────────────────

@app.command()
def enrich(
    candidate: int = typer.Option(..., "--candidate", "-c", help="Recruitee candidate ID"),
    offer: Optional[int] = typer.Option(None, "--offer", "-o", help="Recruitee offer ID"),
):
    """Analyseer en scoor een kandidaat (tags + note in Recruitee)."""
    from agents.enrichment_agent import CandidateEnrichmentAgent
    console.print(f"[dim]Enrichment Agent analyseert kandidaat #{candidate}...[/dim]")
    agent = CandidateEnrichmentAgent()
    context = {"candidate_id": candidate}
    if offer:
        context["offer_id"] = offer
    result = agent.run(context)
    _print_result(result)


# ── source ────────────────────────────────────────────────────────────────────

@app.command()
def source(
    offer: int = typer.Option(..., "--offer", "-o", help="Recruitee offer ID"),
    target: int = typer.Option(15, "--target", "-t", help="Gewenst aantal kandidaten"),
    with_templates: bool = typer.Option(False, "--templates", help="Genereer ook outreach-templates"),
):
    """Genereer sourcingstrategie + Boolean-strings voor een vacature."""
    from agents.sourcing_agent import SourcingAgent
    console.print(f"[dim]Sourcing Agent analyseert vacature #{offer}...[/dim]")
    agent = SourcingAgent()
    context = {"offer_id": offer, "target_count": target}
    if with_templates:
        result = agent.run_with_messaging(context)
        if "inmail_templates" in result.output_data:
            console.print(Panel(result.output_data["inmail_templates"],
                                title="[bold]InMail Templates[/bold]", border_style="blue"))
    else:
        result = agent.run(context)
    _print_result(result)


# ── intake ────────────────────────────────────────────────────────────────────

@app.command()
def intake(
    offer: int = typer.Option(..., "--offer", "-o", help="Recruitee offer ID"),
    agency: str = typer.Option("onbekend", "--agency", "-a", help="Naam van het bureau"),
    skip_enrich: bool = typer.Option(False, "--skip-enrich", help="Sla automatische enrichment over"),
):
    """Verwerk een bureau-CV: plak de tekst en druk op Enter+Ctrl-D (of Ctrl-Z op Windows)."""
    import sys
    from agents.agency_intake_agent import AgencyIntakeAgent

    console.print(
        Panel(
            "[bold]Plak hieronder de CV-tekst (of typ het in).[/bold]\n"
            "Klaar? Druk op [bold]Enter[/bold] gevolgd door [bold]Ctrl-D[/bold] "
            "(Mac/Linux) of [bold]Ctrl-Z + Enter[/bold] (Windows).",
            border_style="cyan",
        )
    )

    lines = []
    try:
        while True:
            line = input()
            lines.append(line)
    except EOFError:
        pass

    cv_text = "\n".join(lines).strip()
    if not cv_text:
        console.print("[red]Geen CV-tekst ontvangen. Afgebroken.[/red]")
        raise typer.Exit(1)

    console.print(f"\n[dim]Agency Intake Agent verwerkt CV ({len(cv_text)} tekens)...[/dim]")
    agent = AgencyIntakeAgent()
    context = {"cv_text": cv_text, "offer_id": offer, "source_agency": agency}

    if skip_enrich:
        result = agent.run(context)
    else:
        result = agent.run_with_enrichment(context)

    _print_result(result)


# ── campaign ──────────────────────────────────────────────────────────────────

@app.command()
def campaign(
    offer: int = typer.Option(..., "--offer", "-o", help="Recruitee offer ID"),
    budget: Optional[str] = typer.Option(None, "--budget", "-b", help="Budget indicatie, bijv. '€500/week'"),
    with_copy: bool = typer.Option(False, "--copy", help="Genereer ook advertentieteksten"),
):
    """Genereer campagne-advies voor Meta/LinkedIn voor een vacature."""
    from agents.campaign_agent import CampaignAgent
    console.print(f"[dim]Campaign Agent analyseert vacature #{offer}...[/dim]")
    agent = CampaignAgent()
    context = {"offer_id": offer}
    if budget:
        context["budget_hint"] = budget
    if with_copy:
        result = agent.run_with_ad_copy(context)
        if "ad_copy" in result.output_data:
            console.print(Panel(result.output_data["ad_copy"],
                                title="[bold]Advertentieteksten[/bold]", border_style="blue"))
    else:
        result = agent.run(context)
    _print_result(result)


# ── hiring-update ─────────────────────────────────────────────────────────────

@app.command(name="hiring-update")
def hiring_update(
    offer: int = typer.Option(..., "--offer", "-o", help="Recruitee offer ID"),
    update_type: str = typer.Option(
        "weekly_status",
        "--type", "-t",
        help="weekly_status | candidate_shortlist | stuck_pipeline | interview_prep",
    ),
    manager: str = typer.Option("de hiring manager", "--manager", "-m", help="Naam van de hiring manager"),
):
    """Genereer een update-bericht voor de hiring manager."""
    from agents.hiring_manager_agent import HiringManagerAgent
    console.print(f"[dim]Hiring Manager Agent maakt update voor vacature #{offer}...[/dim]")
    agent = HiringManagerAgent()
    result = agent.run_and_notify({
        "offer_id": offer,
        "update_type": update_type,
        "manager_name": manager,
    })
    _print_result(result)


# ── rediscover ────────────────────────────────────────────────────────────────

@app.command()
def rediscover(
    offer: Optional[int] = typer.Option(None, "--offer", "-o", help="Filter op vacature ID"),
    days: int = typer.Option(30, "--days", "-d", help="Inactief since X dagen"),
    with_messages: bool = typer.Option(False, "--messages", help="Genereer ook heractivatie-berichten"),
):
    """Zoek slapende kandidaten en maak een heractivatielijst."""
    from agents.rediscovery_agent import TalentRediscoveryAgent
    console.print("[dim]Rediscovery Agent zoekt slapende kandidaten...[/dim]")
    agent = TalentRediscoveryAgent()
    context = {"days_inactive": days}
    if offer:
        context["offer_id"] = offer
    if with_messages:
        result = agent.run_with_messages(context)
        if "heractivatie_bericht_template" in result.output_data:
            console.print(Panel(
                result.output_data["heractivatie_bericht_template"],
                title="[bold]Heractivatie Bericht Template[/bold]",
                border_style="yellow",
            ))
    else:
        result = agent.run(context)
    _print_result(result)


# ── insights ──────────────────────────────────────────────────────────────────

@app.command()
def insights(
    offer: Optional[int] = typer.Option(None, "--offer", "-o", help="Filter op één vacature (standaard: alle)"),
    days: int = typer.Option(30, "--days", "-d", help="Analyseperiode in dagen"),
):
    """Pipeline-analyse: bottlenecks, prognose en prioriteitenlijst voor vandaag."""
    from agents.insights_agent import RecruitmentInsightsAgent
    console.print("[dim]Insights Agent analyseert pipeline...[/dim]")
    agent = RecruitmentInsightsAgent()
    context = {"period_days": days}
    if offer:
        context["offer_id"] = offer
    result = agent.run(context)
    _print_result(result)


# ── chat ──────────────────────────────────────────────────────────────────────

@app.command()
def chat():
    """Start interactieve chat-assistent (stel vrije vragen over Recruitee-data)."""
    from assistant.chat import run_chat
    run_chat()


# ── briefing ──────────────────────────────────────────────────────────────────

@app.command()
def briefing():
    """Dagelijkse briefing: pipeline-analyse + heractivatie + hiring manager updates."""
    from assistant.briefing import run_briefing
    run_briefing()


# ── setup ─────────────────────────────────────────────────────────────────────

@app.command()
def setup(
    dry_run: bool = typer.Option(True, "--dry-run/--no-dry-run",
                                 help="Dry-run (standaard): toont wijzigingen zonder te schrijven"),
):
    """Richt Recruitee in: pipeline-stages, custom fields (gebruik eerst --dry-run)."""
    from setup.recruitee_setup import run_setup
    run_setup(dry_run=dry_run)


# ── entrypoint ────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    app()
