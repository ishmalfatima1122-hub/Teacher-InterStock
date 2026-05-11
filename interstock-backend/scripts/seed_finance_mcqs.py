"""Seed finance MCQs into MongoDB from a Hugging Face dataset.

This script loads a dataset, filters for futures/options/call/put/short/long
content, transforms the examples into the target schema, writes a JSON export,
and inserts the records into MongoDB.

Required packages:
  pip install datasets pymongo

Environment variables:
  MONGO_URI=<your MongoDB connection string>
  MONGO_DB_NAME=<your database name>

Example:
  python scripts/seed_finance_mcqs.py --dataset amphora/fin-instruct-v2
"""

from __future__ import annotations

import argparse
import dns.resolver
import hashlib
import json
import os
import random
import re
from pathlib import Path
from typing import Any, Iterable

from datasets import load_dataset
from pymongo import MongoClient

# Set DNS fallback for MongoDB connection
dns.resolver.default_resolver = dns.resolver.Resolver()
dns.resolver.default_resolver.nameservers = ['8.8.8.8', '1.1.1.1']

DEFAULT_DATASET = "amphora/fin-instruct-v2"
DEFAULT_COLLECTION = "quiz_question_bank"
DEFAULT_OUTPUT = "seeded_finance_mcqs.json"
MAX_OPTION_LENGTH = 120  # Max characters per option (roughly 2 lines) - NTS format
MAX_QUESTION_LENGTH = 180  # Max characters for question

QUESTION_FIELDS = ("question", "instruction", "INSTRUCTION", "prompt", "query", "input", "text")
ANSWER_FIELDS = ("answer", "output", "response", "RESPONSE", "completion", "target", "solution")
EXPLANATION_FIELDS = ("explanation", "rationale", "reasoning", "justification", "analysis", "details")
OPTION_FIELDS = ("options", "choices", "choice", "candidates", "answers")

KEYWORD_PATTERN = re.compile(r"\b(futures?|options?|calls?|puts?|short(?:ing)?|long)\b", re.IGNORECASE)

FALLBACK_DISTRACTORS = {
    "futures": ["A spot trade settled immediately", "A dividend reinvestment plan", "A fixed bank deposit"],
    "options": ["A guaranteed-profit contract", "A mandatory purchase agreement", "A treasury bond coupon"],
    "call": ["The obligation to sell shares", "A short stock sale", "A fixed-rate savings account"],
    "put": ["The right to buy the asset", "A long-only cash position", "A stock split event"],
    "short": ["Buying first and selling later", "Holding the asset until maturity", "Receiving a dividend only"],
    "long": ["Borrowing shares to sell immediately", "Writing an uncovered call", "A margin call trigger"],
    "default": ["A savings account", "A mutual fund prospectus", "A government bond"],
}


def first_text(example: dict[str, Any], field_names: Iterable[str]) -> str:
    for field_name in field_names:
        value = example.get(field_name)
        if isinstance(value, str) and value.strip():
            return value.strip()
        if isinstance(value, (int, float)):
            return str(value)
        if isinstance(value, (dict, list)):
            compact = stringify(value)
            if compact:
                return compact
    return ""


def extract_chat_qa(example: dict[str, Any]) -> tuple[str, str, str]:
    """Extract question/answer/explanation from chat-style records."""
    candidates = example.get("messages") or example.get("conversations") or example.get("conversation")
    if not isinstance(candidates, list):
        return "", "", ""

    user_chunks: list[str] = []
    assistant_chunks: list[str] = []

    for item in candidates:
        if isinstance(item, dict):
            role = str(item.get("role") or item.get("from") or "").lower()
            content = item.get("content") or item.get("value") or item.get("text") or ""
            content_text = stringify(content)
            if not content_text:
                continue
            if role in ("user", "human", "prompt"):
                user_chunks.append(content_text)
            elif role in ("assistant", "gpt", "bot", "response"):
                assistant_chunks.append(content_text)

    question = user_chunks[0] if user_chunks else ""
    answer = assistant_chunks[0] if assistant_chunks else ""
    explanation = assistant_chunks[1] if len(assistant_chunks) > 1 else ""
    return question, answer, explanation


def stringify(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, str):
        return value.strip()
    if isinstance(value, (int, float, bool)):
        return str(value)
    if isinstance(value, dict):
        return json.dumps(value, ensure_ascii=True)
    if isinstance(value, list):
        return " | ".join(part for part in (stringify(item) for item in value) if part)
    return str(value).strip()


def flatten_options(example: dict[str, Any]) -> list[str]:
    for field_name in OPTION_FIELDS:
        raw = example.get(field_name)
        if isinstance(raw, dict):
            ordered_keys = ["A", "B", "C", "D"] if all(key in raw for key in ["A", "B", "C", "D"]) else list(raw.keys())
            options = [stringify(raw.get(key)) for key in ordered_keys]
            options = [option for option in options if option]
            if len(options) >= 4:
                return options[:4]
        elif isinstance(raw, list):
            options = [stringify(item) for item in raw if stringify(item)]
            if len(options) >= 4:
                return options[:4]
        elif isinstance(raw, str):
            pieces = [piece.strip() for piece in re.split(r"\n+|\s*\|\s*|\s*;\s*", raw) if piece.strip()]
            if len(pieces) >= 4:
                return pieces[:4]
    return []


def stable_rng(seed_text: str) -> random.Random:
    seed = int(hashlib.sha256(seed_text.encode("utf-8")).hexdigest()[:16], 16)
    return random.Random(seed)


def detect_topic(text: str) -> str:
    lowered = text.lower()
    if "options" in lowered:
        return "options"
    if "futures" in lowered:
        return "futures"
    if re.search(r"\bcall\b", lowered):
        return "call"
    if re.search(r"\bput\b", lowered):
        return "put"
    if re.search(r"\bshort\b", lowered):
        return "short"
    if re.search(r"\blong\b", lowered):
        return "long"
    return "default"


def guess_difficulty(question: str, explanation: str) -> str:
    text = f"{question} {explanation}".lower()
    if any(marker in text for marker in ("hedge", "arbitrage", "margin", "expiration", "premium", "greeks", "volatility", "leverage")):
        return "hard"
    if any(marker in text for marker in ("define", "meaning", "what is", "basic", "simple")):
        return "easy"
    return "medium"


def pick_distractors(correct_answer: str, topic: str, candidate_answers: list[str], rng: random.Random) -> list[str]:
    seen = {correct_answer.strip().lower()}
    distractors: list[str] = []

    pool = [answer.strip() for answer in candidate_answers if answer and answer.strip().lower() not in seen]
    rng.shuffle(pool)
    for answer in pool:
        lowered = answer.lower()
        if lowered in seen or len(answer) < 2:
            continue
        distractors.append(answer)
        seen.add(lowered)
        if len(distractors) == 3:
            return distractors

    for fallback in FALLBACK_DISTRACTORS.get(topic, FALLBACK_DISTRACTORS["default"]):
        lowered = fallback.lower()
        if lowered not in seen:
            distractors.append(fallback)
            seen.add(lowered)
        if len(distractors) == 3:
            break

    while len(distractors) < 3:
        filler = f"Plausible distractor {len(distractors) + 1}"
        if filler.lower() not in seen:
            distractors.append(filler)
            seen.add(filler.lower())

    return distractors[:3]


def is_relevant(text: str) -> bool:
    if KEYWORD_PATTERN.search(text):
        return True
    lower_text = text.lower()
    extra_terms = ("derivative", "strike", "expiry", "expiration", "hedge", "premium", "underlying")
    return any(term in lower_text for term in extra_terms)


def truncate_option(option_text: str, max_length: int = MAX_OPTION_LENGTH) -> str:
    """Truncate option to max_length, breaking at sentence boundaries if possible."""
    option_text = option_text.strip()
    
    if len(option_text) <= max_length:
        return option_text
    
    # Try to break at sentence boundary (period, question mark, exclamation)
    sentences = re.split(r'(?<=[.!?])\s+', option_text)
    result = ""
    
    for sentence in sentences:
        if len(result) + len(sentence) + (1 if result else 0) <= max_length:
            if result:
                result += " " + sentence
            else:
                result = sentence
        else:
            break
    
    if result and len(result) > max_length // 2:  # At least got a decent chunk
        return result
    
    # If no sentence break works, truncate at word boundary
    words = option_text.split()
    result = ""
    for word in words:
        if len(result) + len(word) + (1 if result else 0) <= max_length:
            if result:
                result += " " + word
            else:
                result = word
        else:
            break
    
    if result:
        return result
    
    # Last resort: hard truncate and add ellipsis
    truncated = option_text[:max_length-3].rsplit(' ', 1)[0] if ' ' in option_text[:max_length] else option_text[:max_length-3]
    return truncated.strip() + "..." if len(option_text) > max_length else option_text


def is_option_acceptable(option_text: str) -> bool:
    """Check if option is acceptable (short and concise like NTS tests)."""
    option_text = option_text.strip()
    
    # Check length
    if len(option_text) > MAX_OPTION_LENGTH:
        return False
    
    # Check for excessive newlines (multi-paragraph)
    newline_count = option_text.count('\n')
    if newline_count > 2:
        return False
    
    # Check for code blocks or excessive formatting
    if '```' in option_text or '```' in option_text:
        return False
    
    # Minimum length check
    if len(option_text) < 3:
        return False
    
    return True


def are_options_acceptable(options: list[str]) -> bool:
    """Check if all options meet NTS test standards."""
    if len(options) < 4:
        return False
    
    for option in options[:4]:
        if not is_option_acceptable(option):
            return False
    
    return True


def build_mcq(example: dict[str, Any], candidate_answers: list[str], source_dataset: str, source_split: str, source_index: int) -> dict[str, Any] | None:
    question = first_text(example, QUESTION_FIELDS)
    answer_text = first_text(example, ANSWER_FIELDS)
    explanation = first_text(example, EXPLANATION_FIELDS)

    if not question or not answer_text:
        chat_question, chat_answer, chat_explanation = extract_chat_qa(example)
        question = question or chat_question
        answer_text = answer_text or chat_answer
        explanation = explanation or chat_explanation

    if not question or not answer_text:
        return None

    # Truncate very long questions
    if len(question) > MAX_QUESTION_LENGTH * 2:
        return None
    
    full_text = " ".join(part for part in (question, answer_text, explanation, stringify(example)) if part)
    if not is_relevant(full_text):
        return None

    rng = stable_rng(f"{source_dataset}:{source_split}:{source_index}:{question}")
    topic = detect_topic(full_text)
    normalized_answer = truncate_option(answer_text.strip())  # Truncate answer too
    explicit_options = flatten_options(example)

    if explicit_options:
        # Truncate options to acceptable length
        options = [truncate_option(opt) for opt in explicit_options[:4]]
        
        if len(options) < 4:
            return None
        
        # Check if all options are acceptable (short and concise)
        if not are_options_acceptable(options):
            return None

        # Find matching correct option
        correct_option = None
        normalized_ans_lower = normalized_answer.lower().strip()
        
        for option in options:
            if option.lower().strip() == normalized_ans_lower:
                correct_option = option
                break
        
        # If no exact match, try partial match
        if not correct_option:
            for option in options:
                if len(normalized_ans_lower) > 10 and normalized_ans_lower[:20] in option.lower():
                    correct_option = option
                    break
        
        # If still no match, skip this example
        if not correct_option:
            return None

        rng.shuffle(options)
        
        # Re-verify correct_option is in shuffled list
        if correct_option not in options:
            return None
        
        answer_letter = ["A", "B", "C", "D"][options.index(correct_option)]
    else:
        # Use distractors if no explicit options
        distractors = pick_distractors(normalized_answer, topic, candidate_answers, rng)
        options = [normalized_answer, *distractors]
        
        # Truncate options
        options = [truncate_option(opt) for opt in options]
        
        # Check if options meet NTS standards
        if not are_options_acceptable(options):
            return None
        
        rng.shuffle(options)
        
        # Find where normalized_answer ended up in the shuffled list
        answer_letter_index = None
        for idx, opt in enumerate(options):
            if opt.lower().strip() == normalized_answer.lower().strip():
                answer_letter_index = idx
                break
        
        if answer_letter_index is None:
            return None
        
        answer_letter = ["A", "B", "C", "D"][answer_letter_index]

    option_map = {letter: option for letter, option in zip(["A", "B", "C", "D"], options)}

    return {
        "question": question,
        "options": option_map,
        "answer": answer_letter,
        "explanation": explanation or f"Source answer: {answer_text.strip()}",
        "difficulty": guess_difficulty(question, explanation),
        "sourceDataset": source_dataset,
        "sourceSplit": source_split,
        "sourceIndex": source_index,
    }


def iter_examples(dataset: Any) -> list[tuple[str, dict[str, Any]]]:
    if hasattr(dataset, "items"):
        rows: list[tuple[str, dict[str, Any]]] = []
        for split_name, split in dataset.items():
            for index, example in enumerate(split):
                rows.append((split_name, example))
        return rows
    return [("train", example) for example in dataset]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Seed finance MCQs into MongoDB.")
    parser.add_argument("--dataset", default=DEFAULT_DATASET, help="Hugging Face dataset id to load")
    parser.add_argument("--collection", default=DEFAULT_COLLECTION, help="MongoDB collection name")
    parser.add_argument("--output", default=DEFAULT_OUTPUT, help="Write transformed JSON here")
    parser.add_argument("--limit", type=int, default=250, help="Max number of MCQs to insert")
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    mongo_uri = os.getenv("MONGO_URI", "<YOUR_MONGO_URI>")
    db_name = os.getenv("MONGO_DB_NAME", "<YOUR_DATABASE_NAME>")

    if "<YOUR_MONGO_URI>" in mongo_uri or "<YOUR_DATABASE_NAME>" in db_name:
        raise ValueError("Set MONGO_URI and MONGO_DB_NAME before running this script.")

    dataset = load_dataset(args.dataset)
    examples = iter_examples(dataset)

    candidate_answers: list[str] = []
    for _, example in examples:
        question = first_text(example, QUESTION_FIELDS)
        answer = first_text(example, ANSWER_FIELDS)
        explanation = first_text(example, EXPLANATION_FIELDS)
        haystack = " ".join(part for part in (question, answer, explanation, stringify(example)) if part)
        if answer and is_relevant(haystack):
            candidate_answers.append(answer.strip())

    transformed: list[dict[str, Any]] = []
    for index, (split_name, example) in enumerate(examples):
        if len(transformed) >= args.limit:
            break
        mcq = build_mcq(example, candidate_answers, args.dataset, split_name, index)
        if mcq:
            transformed.append(mcq)

    if not transformed:
        raise RuntimeError(
            f"No matching finance MCQs were produced from dataset '{args.dataset}'. Try a dataset with clearer Q&A fields."
        )

    output_path = Path(args.output)
    output_path.write_text(json.dumps(transformed, indent=2, ensure_ascii=True), encoding="utf-8")

    client = MongoClient(mongo_uri)
    collection = client[db_name][args.collection]
    result = collection.insert_many(transformed)

    print(f"Prepared {len(transformed)} MCQs from {args.dataset}")
    print(f"Wrote JSON to: {output_path.resolve()}")
    print(f"Inserted {len(result.inserted_ids)} documents into {db_name}.{args.collection}")


if __name__ == "__main__":
    main()