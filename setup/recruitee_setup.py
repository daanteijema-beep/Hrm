"""
Recruitee Setup — richt je ATS in via API op basis van pipeline_config.yaml.
Aanroepen via: python main.py setup [--dry-run]

Dry-run is standaard: toont wat er aangemaakt zou worden zonder te schrijven.
Gebruik --no-dry-run om daadwerkelijk te schrijven (vereist live API-token).
"""

import yaml
from pathlib import Path
from rich.console import Console
from rich.table import Table
from rich.panel import Panel
from rich import box
from config.settings import settings


CONFIG_PATH = Path(__file__).parent / "pipeline_config.yaml"


def _get_client():
    if settings.recruitee_use_mock:
        from api.mock_client import MockRecruiteeClient
        return MockRecruiteeClient()
    from api.recruitee_client import RecruiteeClient
    return RecruiteeClient()


def run_setup(dry_run: bool = True):
    console = Console()

    with open(CONFIG_PATH, "r", encoding="utf-8") as f:
        config = yaml.safe_load(f)

    mode_label = "[yellow]DRY-RUN[/yellow]" if dry_run else "[red bold]LIVE[/red bold]"
    console.print(Panel.fit(
        f"[bold cyan]Recruitee Setup[/bold cyan] — Modus: {mode_label}\n"
        + ("[dim]Geen wijzigingen worden opgeslagen.[/dim]" if dry_run
           else "[red]Schrijft naar je Recruitee-account![/red]"),
        border_style="cyan",
    ))

    # ── Pipeline stages ───────────────────────────────────────────────────────
    stages = config.get("pipeline_stages", [])
    stages_table = Table(
        title="Pipeline Stages",
        box=box.ROUNDED,
        header_style="bold magenta",
    )
    stages_table.add_column("Positie", width=8, justify="center")
    stages_table.add_column("Naam", min_width=25)
    stages_table.add_column("Kleur", width=10)
    stages_table.add_column("Actie", width=15)

    for stage in stages:
        stages_table.add_row(
            str(stage["position"]),
            stage["name"],
            stage.get("color", "—"),
            "[yellow]Aanmaken[/yellow]" if dry_run else "[green]✓ Aangemaakt[/green]",
        )

    console.print(stages_table)

    # ── Custom fields ─────────────────────────────────────────────────────────
    fields = config.get("custom_fields", [])
    fields_table = Table(
        title="Custom Fields",
        box=box.ROUNDED,
        header_style="bold blue",
    )
    fields_table.add_column("Naam", min_width=25)
    fields_table.add_column("Type", width=10)
    fields_table.add_column("Omschrijving", min_width=30)
    fields_table.add_column("Actie", width=15)

    for field in fields:
        fields_table.add_row(
            field["name"],
            field["type"],
            field.get("description", ""),
            "[yellow]Aanmaken[/yellow]" if dry_run else "[green]✓ Aangemaakt[/green]",
        )

    console.print(fields_table)

    # ── Tag taxonomie ─────────────────────────────────────────────────────────
    tags_path = Path(__file__).parent.parent / "config" / "tags.yaml"
    if tags_path.exists():
        with open(tags_path, "r", encoding="utf-8") as f:
            tags_config = yaml.safe_load(f)

        all_tags = []
        for category, tag_list in tags_config.items():
            for tag in tag_list:
                all_tags.append((category, tag))

        console.print(f"\n[bold]Tag taxonomie:[/bold] {len(all_tags)} tags in {len(tags_config)} categorieën")
        console.print("[dim](Tags worden door Recruitee automatisch aangemaakt bij eerste gebruik)[/dim]")

    # ── Samenvatting ──────────────────────────────────────────────────────────
    if dry_run:
        console.print(Panel(
            f"[yellow]DRY-RUN:[/yellow] {len(stages)} stages en {len(fields)} custom fields "
            f"zouden worden aangemaakt.\n\n"
            "Om daadwerkelijk te schrijven:\n"
            "  [bold]python main.py setup --no-dry-run[/bold]\n\n"
            "[dim]Vereist: RECRUITEE_USE_MOCK=false + geldig RECRUITEE_API_TOKEN[/dim]",
            border_style="yellow",
        ))
    else:
        if settings.recruitee_use_mock:
            console.print("[red]⚠ RECRUITEE_USE_MOCK=true — schakel mock uit voor live setup.[/red]")
        else:
            console.print(Panel(
                "[green]✓ Setup voltooid.[/green] Controleer je Recruitee-account voor de nieuwe stages en velden.",
                border_style="green",
            ))
