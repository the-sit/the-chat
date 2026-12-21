"""Tests for the keyword FAQ engine."""

from __future__ import annotations

import json

from app.faq import Faq, Rule, normalize

from .conftest import PROJECT_ROOT


def test_normalize_strips_case_punctuation_and_spacing():
    assert normalize("  PRICE!!  ") == "price"
    assert normalize("Habari,\nhabari?") == "habari habari"
    assert normalize("HOW   MUCH?") == "how much"


def test_greeting_matches_and_ignores_substrings(faq: Faq):
    assert faq.match("Hello!") is not None
    assert faq.match("habari") is not None
    # "hi" must not fire inside the word "this"
    assert faq.match("this is a test") is None


def test_fallback_used_for_gibberish(faq: Faq):
    assert faq.match("xyzzy plugh gibberish") is None
    assert faq.reply_for("xyzzy plugh gibberish") == faq.fallback


def test_longer_phrase_beats_short_greeting():
    faq = Faq(
        rules=[
            Rule(id="g", patterns=("hi",), responses=("greeting!",)),
            Rule(id="p", patterns=("how much does it cost", "price"), responses=("price!",)),
        ],
        fallback="?",
    )
    assert faq.match("hi there") == "greeting!"
    assert faq.match("hello, how much does it cost?") == "price!"


def test_higher_priority_rule_wins():
    faq = Faq(
        rules=[
            Rule(id="low", patterns=("help",), responses=("low",), priority=0),
            Rule(id="high", patterns=("help me buy",), responses=("high",), priority=10),
        ],
        fallback="?",
    )
    assert faq.match("please help me buy this") == "high"


def test_shipped_faq_json_covers_main_intents(faq: Faq):
    for text, needle in [
        ("PRICE", "price"),
        ("what are your hours", "open"),
        ("where are you", "find us"),
        ("ORDER", "order"),
        ("thanks", "welcome"),
    ]:
        reply = faq.reply_for(text)
        assert reply != faq.fallback, f"{text!r} fell through to the fallback"


def test_rules_with_empty_responses_are_dropped():
    faq = Faq.from_dict(
        {"fallback": "fb", "rules": [{"id": "bad", "patterns": ["x"], "responses": []}]}
    )
    assert faq.rules == ()
    assert faq.match("x") is None


def test_load_missing_file_returns_defaults(tmp_path):
    faq = Faq.load(tmp_path / "nope.json")
    assert faq.rules  # built-in help + greeting survive
    assert faq.match("help") is not None


def test_load_broken_json_returns_defaults(tmp_path):
    bad = tmp_path / "faq.json"
    bad.write_text("{ not json", encoding="utf-8")
    faq = Faq.load(bad)
    assert faq.match("hello") is not None


def test_load_custom_file(tmp_path):
    path = tmp_path / "faq.json"
    path.write_text(
        json.dumps(
            {
                "fallback": "fb",
                "rules": [
                    {
                        "id": "jokes",
                        "patterns": ["joke"],
                        "responses": ["Why did the chicken…"],
                    }
                ],
            }
        ),
        encoding="utf-8",
    )
    faq = Faq.load(path)
    assert faq.match("tell me a joke") == "Why did the chicken…"
    # "PRICE" matches no rule → reply_for falls back
    assert faq.match("PRICE") is None
    assert faq.reply_for("PRICE") == "fb"


def test_default_faq_is_valid():
    # The shipped faq.json must parse and contain at least a fallback + rules.
    faq = Faq.load(PROJECT_ROOT / "faq.json")
    assert faq.fallback
    assert len(faq.rules) >= 8
