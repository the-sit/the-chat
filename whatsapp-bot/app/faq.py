"""Keyword FAQ engine: load rules from JSON and match incoming text."""

from __future__ import annotations

import json
import logging
import random
import re
import unicodedata
from dataclasses import dataclass
from pathlib import Path
from typing import Any

logger = logging.getLogger(__name__)


def normalize(text: str) -> str:
    """Lowercase, strip accents/punctuation and collapse whitespace."""
    text = unicodedata.normalize("NFKC", text or "").lower()
    text = re.sub(r"[^\w\s]", " ", text, flags=re.UNICODE)
    return re.sub(r"\s+", " ", text).strip()


@dataclass(frozen=True)
class Rule:
    id: str
    patterns: tuple[str, ...]
    responses: tuple[str, ...]
    priority: int = 0


@dataclass(frozen=True)
class _CompiledRule:
    rule: Rule
    patterns: tuple[re.Pattern[str], ...]

    @property
    def longest_pattern(self) -> int:
        return max(len(p.pattern) for p in self.patterns)


class Faq:
    """Ordered collection of keyword rules plus a fallback reply."""

    def __init__(self, rules: list[Rule], fallback: str) -> None:
        self.fallback = fallback
        compiled: list[_CompiledRule] = []
        for rule in rules:
            patterns: list[re.Pattern[str]] = []
            for raw in rule.patterns:
                norm = normalize(raw)
                if norm:
                    # Word-boundary match so "hi" never fires inside "this".
                    patterns.append(re.compile(rf"\b{re.escape(norm)}\b"))
            if patterns and rule.responses:
                compiled.append(_CompiledRule(rule, tuple(patterns)))
        # Highest priority first; within the same priority, longest pattern wins
        # so "how much does it cost" beats a stray "hi".
        compiled.sort(key=lambda c: (-c.rule.priority, -c.longest_pattern))
        self.rules: tuple[_CompiledRule, ...] = tuple(compiled)

    # ── construction ──────────────────────────────────────────────────────

    @classmethod
    def load(cls, path: Path | str) -> "Faq":
        """Load rules from *path*; fall back to built-in defaults on error."""
        path = Path(path)
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
            faq = cls.from_dict(data)
            if not faq.rules:
                raise ValueError("no usable rules")
            return faq
        except FileNotFoundError:
            logger.warning("FAQ file %s not found — using built-in defaults", path)
        except (json.JSONDecodeError, ValueError, TypeError) as exc:
            logger.error("FAQ file %s unusable (%s) — using built-in defaults", path, exc)
        return cls.from_dict(DEFAULT_FAQ)

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "Faq":
        rules: list[Rule] = []
        for i, raw in enumerate(data.get("rules", [])):
            if not isinstance(raw, dict):
                continue
            responses = raw.get("responses") or []
            if isinstance(responses, str):
                responses = [responses]
            rules.append(
                Rule(
                    id=str(raw.get("id", f"rule-{i}")),
                    patterns=tuple(raw.get("patterns", []) or []),
                    responses=tuple(str(r) for r in responses),
                    priority=int(raw.get("priority", 0)),
                )
            )
        fallback = str(data.get("fallback", "") or DEFAULT_FALLBACK)
        return cls(rules, fallback)

    # ── matching ──────────────────────────────────────────────────────────

    def match(self, text: str) -> str | None:
        """Return a response for *text*, or None when nothing matches."""
        norm = normalize(text)
        if not norm:
            return None
        for compiled in self.rules:
            if any(p.search(norm) for p in compiled.patterns):
                return random.choice(compiled.rule.responses)
        return None

    def reply_for(self, text: str) -> str:
        """Like :meth:`match`, but never returns None — uses the fallback."""
        return self.match(text) or self.fallback


# ── built-in safety net (used only when faq.json is missing/broken) ────────

DEFAULT_FALLBACK = (
    "Hmm, I didn't catch that. Type HELP to see what I can do."
)

DEFAULT_FAQ: dict[str, Any] = {
    "fallback": DEFAULT_FALLBACK,
    "rules": [
        {
            "id": "help",
            "priority": 10,
            "patterns": ["help", "menu", "start", "what can you do"],
            "responses": [
                "I can help with:\n• PRICE — our prices\n• HOURS — opening hours\n"
                "• LOCATION — where to find us\n• CONTACT — reach a human\n"
                "• ORDER — how to order\n\nType any of those."
            ],
        },
        {
            "id": "greeting",
            "priority": 1,
            "patterns": ["hi", "hello", "hey", "habari", "mambo"],
            "responses": ["Hey there! 👋 Send HELP to see what I can do."],
        },
    ],
}
