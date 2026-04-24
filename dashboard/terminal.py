"""
Terminal Dashboard — rich overzicht van alle vacatures en kandidaten.
Aanroepen via: python main.py dashboard
"""

from rich.console import Console
from rich.table import Table
from rich.panel import Panel
from rich.columns import Columns
from rich import box
from rich.text import Text
from config.settings import settings


def _get_client():
    if settings.recruitee_use_mock:
        from api.mock_client import MockRecruiteeClient
        return MockRecruiteeClient()
    from api.recruitee_client import RecruiteeClient
    return RecruiteeClient()


def _instroom_kleur(count: int) -> str:
    if count < 5:
        return "red"
    if count < 10:
        return "yellow"
    return "green"


def _instroom_label(count: int) -> str:
    if count < 5:
        return f"[red]{count} ⚠[/red]"
    if count < 10:
        return f"[yellow]{count} ~[/yellow]"
    return f"[green]{count} ✓[/green]"


def render_dashboard(console: Console | None = None):
    if console is None:
        console = Console()

    client = _get_client()

    console.print(Panel.fit(
        "[bold cyan]AI Recruitment Dashboard[/bold cyan]\n"
        "[dim]Bovenop Recruitee — beslissingslaag[/dim]",
        border_style="cyan",
    ))

    # ── Vacatures tabel ───────────────────────────────────────────────────────
    offers = client.list_offers()

    offers_table = Table(
        title="Actieve Vacatures",
        box=box.ROUNDED,
        show_lines=False,
        header_style="bold magenta",
    )
    offers_table.add_column("ID", style="dim", width=5)
    offers_table.add_column("Vacature", min_width=30)
    offers_table.add_column("Locatie", width=12)
    offers_table.add_column("Kandidaten", justify="center", width=12)
    offers_table.add_column("Status", justify="center", width=10)

    kritiek = []
    for offer in offers:
        count = offer.get("candidates_count", 0)
        kleur = _instroom_kleur(count)
        status_text = "🔴 Kritiek" if count < 5 else ("🟡 Matig" if count < 10 else "🟢 OK")
        offers_table.add_row(
            str(offer["id"]),
            offer["title"],
            offer.get("city", "—"),
            _instroom_label(count),
            status_text,
        )
        if count < 5:
            kritiek.append(offer)

    console.print(offers_table)

    # ── Waarschuwingen ────────────────────────────────────────────────────────
    if kritiek:
        warn_text = "\n".join(
            f"  [red]⚠[/red]  [bold]{o['title']}[/bold] ({o.get('city','')}) — "
            f"slechts {o.get('candidates_count', 0)} kandidaten"
            for o in kritiek
        )
        console.print(Panel(
            warn_text,
            title="[red bold]Kritieke instroom[/red bold]",
            border_style="red",
        ))

    # ── Top kandidaten ────────────────────────────────────────────────────────
    all_candidates = client.list_candidates()
    from api.mock_client import _TAGS  # noqa: alleen voor mock; echte API gebruikt tags uit kandidaat
    top = []
    for c in all_candidates:
        tags = _TAGS.get(c["id"], c.get("tags", []))
        if "prio-hoog" in tags or "ai-topkandidaat" in tags:
            top.append((c, tags))

    if top:
        top_table = Table(
            title="Top Kandidaten (prio-hoog / ai-topkandidaat)",
            box=box.SIMPLE_HEAD,
            header_style="bold green",
        )
        top_table.add_column("Naam", min_width=20)
        top_table.add_column("Tags", min_width=30)
        top_table.add_column("Aangemeld", width=12)
        for c, tags in top:
            tag_str = ", ".join(t for t in tags if not t.startswith("bureau-"))
            created = c.get("created_at", "")[:10]
            top_table.add_row(c["name"], tag_str, created)
        console.print(top_table)
    else:
        console.print("[dim]Nog geen topkandidaten getagd (run 'enrich' op kandidaten).[/dim]\n")

    # ── Samenvatting ──────────────────────────────────────────────────────────
    totaal_kandidaten = sum(o.get("candidates_count", 0) for o in offers)
    console.print(
        f"\n[bold]Samenvatting:[/bold] {len(offers)} vacatures · "
        f"{totaal_kandidaten} kandidaten in pipeline · "
        f"[red]{len(kritiek)} met kritieke instroom[/red]\n"
    )
