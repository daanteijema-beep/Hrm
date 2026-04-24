"""
BaseAgent — gemeenschappelijk fundament voor alle recruitment agents.

Elke agent:
- Heeft een system prompt die zijn rol/doel definieert
- Voert een agentic loop uit: denk → gebruik tool → verwerk resultaat → eindig
- Schrijft zijn output terug naar Recruitee via de beschikbare tools
- Geeft een gestructureerd AgentResult terug
"""

import json
import logging
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any

import anthropic

from config.settings import settings
from tools.recruitee_tools import RECRUITEE_TOOLS


def _make_recruitee_client():
    if settings.recruitee_use_mock:
        from api.mock_client import MockRecruiteeClient
        return MockRecruiteeClient()
    from api.recruitee_client import RecruiteeClient
    return RecruiteeClient()

logger = logging.getLogger(__name__)


@dataclass
class AgentResult:
    agent_name: str
    success: bool
    summary: str
    actions_taken: list[str] = field(default_factory=list)
    output_data: dict[str, Any] = field(default_factory=dict)
    errors: list[str] = field(default_factory=list)


class BaseAgent(ABC):
    """
    Agentic loop gebaseerd op Claude tool_use.
    Subklasses implementeren alleen `system_prompt` en `build_user_message`.
    """

    MAX_ITERATIONS = 10  # Veiligheidsgrens voor de loop

    def __init__(self):
        self.client = anthropic.Anthropic(api_key=settings.anthropic_api_key)
        self.recruitee = _make_recruitee_client()
        self.name = self.__class__.__name__
        self.actions_taken: list[str] = []

    @property
    @abstractmethod
    def system_prompt(self) -> str:
        """Rol en gedragsinstructies voor deze agent."""
        ...

    @abstractmethod
    def build_user_message(self, context: dict[str, Any]) -> str:
        """Bouw het initiële gebruikersbericht op basis van context."""
        ...

    def run(self, context: dict[str, Any]) -> AgentResult:
        """Voer de agentic loop uit en retourneer een AgentResult."""
        logger.info(f"[{self.name}] gestart met context: {list(context.keys())}")

        messages = [{"role": "user", "content": self.build_user_message(context)}]
        errors: list[str] = []
        final_text = ""

        for iteration in range(self.MAX_ITERATIONS):
            response = self.client.messages.create(
                model=settings.ai_model,
                max_tokens=settings.ai_max_tokens,
                system=self.system_prompt,
                tools=RECRUITEE_TOOLS,
                messages=messages,
            )

            logger.debug(f"[{self.name}] iteratie {iteration}: stop_reason={response.stop_reason}")

            # Voeg assistant-response toe aan berichten
            messages.append({"role": "assistant", "content": response.content})

            # Stop als het model klaar is
            if response.stop_reason == "end_turn":
                for block in response.content:
                    if hasattr(block, "text"):
                        final_text = block.text
                break

            # Verwerk tool-aanroepen
            if response.stop_reason == "tool_use":
                tool_results = []
                for block in response.content:
                    if block.type == "tool_use":
                        result = self._dispatch_tool(block.name, block.input)
                        tool_results.append({
                            "type": "tool_result",
                            "tool_use_id": block.id,
                            "content": json.dumps(result, ensure_ascii=False, default=str),
                        })
                        self.actions_taken.append(f"{block.name}({json.dumps(block.input, default=str)[:80]})")

                messages.append({"role": "user", "content": tool_results})
            else:
                break

        return AgentResult(
            agent_name=self.name,
            success=len(errors) == 0,
            summary=final_text,
            actions_taken=self.actions_taken,
            errors=errors,
        )

    def _dispatch_tool(self, tool_name: str, tool_input: dict) -> Any:
        """Router: koppelt tool-naam aan RecruiteeClient-methode."""
        try:
            match tool_name:
                case "list_offers":
                    return self.recruitee.list_offers(**tool_input)
                case "get_offer":
                    return self.recruitee.get_offer(**tool_input)
                case "list_candidates":
                    return self.recruitee.list_candidates(**tool_input)
                case "get_candidate":
                    return self.recruitee.get_candidate(**tool_input)
                case "add_note":
                    return self.recruitee.add_note(**tool_input)
                case "add_tags":
                    return self.recruitee.add_tags(**tool_input)
                case "update_candidate":
                    return self.recruitee.update_candidate(**tool_input)
                case "move_to_stage":
                    return self.recruitee.move_to_stage(**tool_input)
                case "get_pipeline_report":
                    return self.recruitee.get_pipeline_report(**tool_input)
                case "create_candidate":
                    return self.recruitee.create_candidate(**tool_input)
                case _:
                    return {"error": f"Onbekende tool: {tool_name}"}
        except Exception as e:
            logger.error(f"[{self.name}] tool {tool_name} fout: {e}")
            return {"error": str(e)}

    def __del__(self):
        if hasattr(self, "recruitee"):
            self.recruitee.close()
