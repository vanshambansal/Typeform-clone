"""Build the documentation SVG from an isolated, fully migrated SQLite database.

Run with the backend virtual environment. Never opens the application database.
"""

from __future__ import annotations

import os
import re
import subprocess
import sys
import tempfile
import textwrap
from pathlib import Path
from xml.sax.saxutils import escape

from sqlalchemy import URL, create_engine, inspect
from sqlalchemy import text as sql_text

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = Path(__file__).with_name("database-schema.svg")
ORDER = [
    "forms",
    "form_versions",
    "submissions",
    "response_sessions",
    "question_options",
    "questions",
    "answers",
    "attachments",
]
RELATIONS = [
    ("forms", "form_versions"),
    ("form_versions", "questions"),
    ("questions", "question_options"),
    ("form_versions", "submissions"),
    ("submissions", "answers"),
    ("questions", "answers"),
    ("question_options", "answers"),
    ("answers", "attachments"),
    ("form_versions", "response_sessions"),
    ("submissions", "response_sessions"),
]
COLORS = {
    "forms": "#2563eb",
    "form_versions": "#2563eb",
    "questions": "#7c3aed",
    "question_options": "#7c3aed",
    "submissions": "#0f766e",
    "answers": "#0f766e",
    "attachments": "#b45309",
    "response_sessions": "#b45309",
}
CAPTIONS = {
    "forms": "Stable identity and public link",
    "form_versions": "Editable draft / immutable published content",
    "questions": "Ordered, version-owned questions",
    "question_options": "Ordered, question-owned choices",
    "submissions": "Completed, retry-safe responses",
    "answers": "Typed values bound to the submitted version",
    "attachments": "Transactional file bytes",
    "response_sessions": "Partial progress and completion tracking",
}
WIDTH, MARGIN, CARD, GAP = 3370, 80, 720, 110
ROW, LINE = 32, 23
parts: list[str] = []


def text(x, y, value, size=18, color="#334155", weight=400, mono=False, anchor="start"):
    family = (
        "Consolas, Liberation Mono, monospace"
        if mono
        else "Inter, Segoe UI, Arial, sans-serif"
    )
    parts.append(
        f'<text x="{x}" y="{y}" font-family="{family}" font-size="{size}" '
        f'fill="{color}" font-weight="{weight}" text-anchor="{anchor}">{escape(str(value))}</text>'
    )


def rect(x, y, w, h, fill, stroke="none", radius=14, extra=""):
    parts.append(
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{radius}" '
        f'fill="{fill}" stroke="{stroke}" {extra}/>'
    )


def line(x1, y1, x2, y2, color="#e2e8f0", width=1):
    parts.append(
        f'<path d="M{x1},{y1} H{x2}" stroke="{color}" stroke-width="{width}"/>'
        if y1 == y2
        else f'<path d="M{x1},{y1} L{x2},{y2}" stroke="{color}" stroke-width="{width}"/>'
    )


def wrapped(value, width=67):
    value = re.sub(r",\s*", ", ", str(value))
    return textwrap.wrap(
        value, width=width, break_long_words=False, break_on_hyphens=False
    )


def load_schema():
    scratch = ROOT / ".playwright-mcp"
    scratch.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="schema-", dir=scratch) as directory:
        directory = Path(directory).resolve()
        assert directory.is_relative_to(scratch.resolve())
        database = directory / "diagram.db"
        environment = {**os.environ, "DATABASE_PATH": str(database)}
        subprocess.run(
            [sys.executable, "-m", "alembic", "upgrade", "head"],
            cwd=ROOT / "backend",
            env=environment,
            check=True,
            capture_output=True,
        )
        engine = create_engine(URL.create("sqlite+pysqlite", database=str(database)))
        reader = inspect(engine)
        assert set(reader.get_table_names()) - {"alembic_version"} == set(ORDER)
        schema = {
            name: {
                "columns": reader.get_columns(name),
                "pk": reader.get_pk_constraint(name)["constrained_columns"],
                "fk": reader.get_foreign_keys(name),
                "unique": reader.get_unique_constraints(name),
                "checks": reader.get_check_constraints(name),
                "indexes": reader.get_indexes(name),
            }
            for name in ORDER
        }
        with engine.connect() as connection:
            revision = connection.scalar(
                sql_text("SELECT version_num FROM alembic_version")
            )
        engine.dispose()
    return schema, revision


def details(table):
    result = [("PK", ", ".join(table["pk"]))]
    for column in table["columns"]:
        if column["default"] is not None:
            result.append(("DEFAULT", f"{column['name']} = {column['default']}"))
    for item in table["unique"]:
        label = f"{item['name']}: " if item["name"] else ""
        result.append(("UNIQUE", label + "(" + ", ".join(item["column_names"]) + ")"))
    for item in table["checks"]:
        result.append(("CHECK", item["name"]))
        result.append(("sql", item["sqltext"]))
    for item in table["indexes"]:
        kind = "UNIQUE INDEX" if item["unique"] else "INDEX"
        value = f"{item['name']} ({', '.join(item['column_names'])})"
        where = item.get("dialect_options", {}).get("sqlite_where")
        if where is not None:
            value += f" WHERE {where}"
        result.append((kind, value))
    return result


def detail_rows(table):
    rows = []
    for kind, value in details(table):
        if kind == "sql":
            rows.extend(("sql", item) for item in wrapped(value))
        else:
            rows.append(("label", kind))
            rows.extend(("body", item) for item in wrapped(value))
    return rows


def card_height(table):
    return 142 + len(table["columns"]) * ROW + 48 + len(detail_rows(table)) * LINE + 24


def card(name, table, x, y):
    height = card_height(table)
    color = COLORS[name]
    parts.append(f'<g id="table-{name}">')
    rect(x, y, CARD, height, "#ffffff", "#dbe3ef", extra='filter="url(#shadow)"')
    rect(x, y, CARD, 6, color, radius=3)
    text(x + 24, y + 45, name, 28, "#0f172a", 700)
    text(x + 24, y + 76, CAPTIONS[name], 17, "#64748b")
    line(x, y + 96, x + CARD, y + 96)
    for offset, label, anchor in [
        (24, "KEY", "start"),
        (142, "COLUMN", "start"),
        (500, "DECLARED TYPE", "start"),
        (698, "NULL", "end"),
    ]:
        text(x + offset, y + 122, label, 13, "#64748b", 700, anchor=anchor)
    fk_columns = {column for fk in table["fk"] for column in fk["constrained_columns"]}
    unique_columns = {
        u["column_names"][0] for u in table["unique"] if len(u["column_names"]) == 1
    }
    for index, column in enumerate(table["columns"]):
        baseline = y + 151 + index * ROW
        if index % 2 == 0:
            rect(x + 12, baseline - 22, CARD - 24, ROW, "#f8fafc", radius=5)
        tags = []
        if column["name"] in table["pk"]:
            tags.append(("PK", "#fff1cf", "#92400e"))
        if column["name"] in fk_columns:
            tags.append(("FK", "#e8f0fe", "#1d4ed8"))
        if column["name"] in unique_columns:
            tags.append(("UQ", "#ede9fe", "#6d28d9"))
        offset = 24
        for label, background, foreground in tags:
            rect(x + offset, baseline - 18, 30, 23, background, radius=5)
            text(
                x + offset + 15,
                baseline - 1,
                label,
                12,
                foreground,
                700,
                anchor="middle",
            )
            offset += 35
        text(x + 142, baseline, column["name"], 19, "#0f172a", mono=True)
        text(x + 500, baseline, column["type"], 16, "#475569", mono=True)
        text(
            x + 698,
            baseline,
            "yes" if column["nullable"] else "no",
            16,
            "#64748b" if column["nullable"] else "#334155",
            anchor="end",
        )
    cursor = y + 151 + len(table["columns"]) * ROW + 4
    line(x + 24, cursor, x + CARD - 24, cursor)
    text(x + 24, cursor + 28, "CONSTRAINTS & EXPLICIT INDEXES", 13, color, 700)
    cursor += 54
    for kind, value in detail_rows(table):
        text(
            x + 24,
            cursor,
            value,
            15 if kind == "label" else 16,
            color if kind == "label" else "#334155",
            700 if kind == "label" else 400,
            mono=kind != "label",
        )
        cursor += LINE
    parts.append("</g>")


def relationship(schema, parent, child):
    fk = next(item for item in schema[child]["fk"] if item["referred_table"] == parent)
    nullable = {
        column["name"] for column in schema[child]["columns"] if column["nullable"]
    }
    parent_count = "0..1" if nullable.intersection(fk["constrained_columns"]) else "1"
    unique_sets = [set(schema[child]["pk"])] + [
        set(u["column_names"]) for u in schema[child]["unique"]
    ]
    child_count = (
        "0..1"
        if any(u <= set(fk["constrained_columns"]) for u in unique_sets)
        else "0..*"
    )
    return fk, parent_count, child_count


def edge(points, number, parent_count, child_count, color, label=None):
    path = "M" + " L".join(f"{x},{y}" for x, y in points)
    parts.append(
        f'<path d="{path}" fill="none" stroke="{color}" stroke-width="3" '
        'stroke-linejoin="round"/>'
    )
    for (x, y), count, following in [
        (points[0], parent_count, points[1]),
        (points[-1], child_count, points[-2]),
    ]:
        parts.append(
            f'<circle cx="{x}" cy="{y}" r="5" fill="white" stroke="{color}" stroke-width="2"/>'
        )
        dx = 12 if following[0] > x else -12 if following[0] < x else 12
        dy = -12 if following[1] == y else 20 if following[1] > y else -12
        text(x + dx, y + dy, count, 15, color, 700, anchor="start" if dx > 0 else "end")
    bx, by = label or points[len(points) // 2]
    rect(bx - 25, by - 15, 50, 29, "#ffffff", color, radius=9)
    text(bx, by + 5, f"R{number}", 15, color, 700, anchor="middle")


def note_panel(x, y, title, paragraphs, color="#475569"):
    lines = []
    for paragraph in paragraphs:
        lines.extend(wrapped(paragraph, 65))
        lines.append("")
    height = 74 + len(lines) * 24
    rect(x, y, CARD, height, "#f1f5f9", "#e2e8f0")
    text(x + 24, y + 39, title, 20, color, 700)
    for index, value in enumerate(lines):
        text(x + 24, y + 76 + index * 24, value, 18, "#475569")


def build(schema, revision):
    parts.clear()
    top = 260
    xs = [MARGIN + i * (CARD + GAP) for i in range(4)]
    lower = top + max(card_height(schema[name]) for name in ORDER[:4]) + 155
    positions = {
        name: (xs[index % 4], top if index < 4 else lower)
        for index, name in enumerate(ORDER)
    }
    bottom = lower + max(card_height(schema[name]) for name in ORDER[4:])
    ledger = bottom + 145
    height = ledger + 760
    parts.append(
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{WIDTH}" height="{height}" '
        f'viewBox="0 0 {WIDTH} {height}" role="img" aria-labelledby="title description">'
    )
    parts.append('<title id="title">Typeform Clone — complete SQLite schema</title>')
    parts.append(
        '<desc id="description">All 8 application tables, columns, SQL types, nullability, primary and foreign keys, '
        "unique and check constraints, SQL defaults, explicit indexes, cardinalities and ON DELETE policies. "
        "Generated from a temporary database built with Alembic migrations; no live database is read.</desc>"
    )
    parts.append(
        '<defs><filter id="shadow" x="-5%" y="-5%" width="110%" height="115%">'
        '<feDropShadow dx="0" dy="5" stdDeviation="8" flood-color="#0f172a" flood-opacity=".05"/>'
        "</filter></defs>"
    )
    rect(0, 0, WIDTH, height, "#f8fafc", radius=0)
    rect(0, 0, WIDTH, 10, "#2563eb", radius=0)
    text(MARGIN, 82, "TYPEFORM CLONE", 18, "#2563eb", 700)
    text(MARGIN, 144, "Database schema", 51, "#0f172a", 700)
    counts = {
        key: sum(len(t[key]) for t in schema.values())
        for key in ["columns", "fk", "checks", "indexes"]
    }
    text(
        MARGIN,
        188,
        f"8 tables  /  {counts['columns']} columns  /  {counts['fk']} foreign keys  /  "
        f"{counts['checks']} CHECK constraints  /  {counts['indexes']} explicit indexes",
        23,
        "#475569",
    )
    text(
        WIDTH - MARGIN,
        82,
        "NATIVE SQLITE · ALEMBIC HEAD",
        17,
        "#64748b",
        600,
        anchor="end",
    )
    text(
        WIDTH - MARGIN,
        116,
        "PK → FK relationships · cardinalities shown at each endpoint",
        18,
        "#64748b",
        anchor="end",
    )
    text(
        WIDTH - MARGIN,
        148,
        "Definitions / versions     Responses / files / sessions",
        18,
        "#64748b",
        anchor="end",
    )

    # Route connectors through gutters, never through the table cards.
    routes = {
        1: (
            [(xs[0] + CARD, top + 151), (xs[1], top + 183)],
            (xs[0] + CARD + GAP / 2, top + 167),
        ),
        2: (
            [
                (xs[1] + 200, top + card_height(schema["form_versions"])),
                (xs[1] + 200, lower),
            ],
            (xs[1] + 200, lower - 75),
        ),
        3: (
            [(xs[1], lower + 151), (xs[0] + CARD, lower + 183)],
            (xs[0] + CARD + GAP / 2, lower + 167),
        ),
        4: (
            [(xs[1] + CARD, top + 151), (xs[2], top + 183)],
            (xs[1] + CARD + GAP / 2, top + 167),
        ),
        5: (
            [
                (xs[2] + 220, top + card_height(schema["submissions"])),
                (xs[2] + 220, lower),
            ],
            (xs[2] + 220, lower - 75),
        ),
        6: (
            [(xs[1] + CARD, lower + 151), (xs[2], lower + 183)],
            (xs[1] + CARD + GAP / 2, lower + 167),
        ),
        7: (
            [
                (xs[0] + 240, lower + card_height(schema["question_options"])),
                (xs[0] + 240, bottom + 60),
                (xs[2] + 300, bottom + 60),
                (xs[2] + 300, lower + card_height(schema["answers"])),
            ],
            (xs[1] + 350, bottom + 60),
        ),
        8: (
            [(xs[2] + CARD, lower + 151), (xs[3], lower + 151)],
            (xs[2] + CARD + GAP / 2, lower + 151),
        ),
        9: (
            [
                (xs[1] + 320, top),
                (xs[1] + 320, top - 48),
                (xs[3] + 320, top - 48),
                (xs[3] + 320, top),
            ],
            (xs[2] + 350, top - 48),
        ),
        10: (
            [(xs[2] + CARD, top + 151), (xs[3], top + 311)],
            (xs[2] + CARD + GAP / 2, top + 231),
        ),
    }
    for number, (parent, child) in enumerate(RELATIONS, 1):
        _, parent_count, child_count = relationship(schema, parent, child)
        points, label = routes[number]
        edge(points, number, parent_count, child_count, COLORS[parent], label)
    for name in ORDER:
        card(name, schema[name], *positions[name])
    note_panel(
        xs[0],
        top + card_height(schema["forms"]) + 48,
        "Reading this schema",
        [
            "PK = primary key; FK = foreign-key participant; UQ = single-column uniqueness. Composite keys are listed in full below each table and in the relationship register.",
            "NULL yes = optional column. Endpoint 1 = exactly one; 0..1 = optional one; 0..* = zero or many. Connectors identify table relationships; R1–R10 give exact column tuples below.",
            "INDEX = ordinary lookup index. UNIQUE INDEX with WHERE = filtered uniqueness. Implicit SQLite PK/UNIQUE auto-indexes are represented by their key constraints.",
        ],
    )
    note_panel(
        xs[3],
        top + card_height(schema["response_sessions"]) + 48,
        "Database / application boundary",
        [
            "SQL constraints and declared types are reflected from the migrated database. UUIDs, timestamps and most defaults are supplied by Python; only SQL DEFAULT values are shown.",
            "VARCHAR(n) does not enforce length in SQLite. Python validates lengths, email/finite numbers, JSON configuration, forward-only logic, 100 questions / 50 choices, ratings 3–10 and uploads (2 MiB/file; 3 upload questions).",
            "Services create a draft for each new form. SQL does not require parents to have children. Published content is immutable through services; the active flag can change.",
        ],
    )
    text(MARGIN, ledger, "Foreign-key relationship register", 32, "#0f172a", 700)
    text(
        MARGIN,
        ledger + 35,
        "Complete column pairs, database cardinality and deletion policy — including composite and optional relationships.",
        20,
        "#64748b",
    )
    for index, (parent, child) in enumerate(RELATIONS):
        fk, parent_count, child_count = relationship(schema, parent, child)
        col, row = index // 5, index % 5
        x = MARGIN + col * 1630
        y = ledger + 66 + row * 112
        rect(x, y, 1580, 100, "#ffffff", "#e2e8f0", radius=12)
        rect(x + 14, y + 14, 52, 28, COLORS[parent], radius=7)
        text(x + 40, y + 34, f"R{index + 1}", 15, "#ffffff", 700, anchor="middle")
        text(x + 84, y + 33, f"{parent} → {child}", 21, "#0f172a", 600)
        text(
            x + 1556,
            y + 33,
            f"{parent_count} : {child_count}   ·   ON DELETE {fk['options'].get('ondelete', 'NO ACTION')}",
            17,
            COLORS[parent],
            600,
            anchor="end",
        )
        text(
            x + 24,
            y + 65,
            f"PARENT  {parent} ({', '.join(fk['referred_columns'])})",
            18,
            "#475569",
            mono=True,
        )
        text(
            x + 24,
            y + 89,
            f"CHILD   {child} ({', '.join(fk['constrained_columns'])})",
            18,
            "#475569",
            mono=True,
        )
    line(MARGIN, height - 88, WIDTH - MARGIN, height - 88)
    text(
        MARGIN,
        height - 52,
        "Source: backend/migrations/ + backend/app/models/  ·  Generated from a new, empty migration-built database.",
        18,
        "#64748b",
    )
    text(
        WIDTH - MARGIN,
        height - 52,
        f"Head: {revision}  ·  alembic_version bookkeeping omitted",
        18,
        "#64748b",
        anchor="end",
    )
    parts.append("</svg>")
    OUTPUT.write_text("\n".join(parts) + "\n", encoding="utf-8")
    print(f"Generated {OUTPUT.relative_to(ROOT)}: {WIDTH} × {height}; {counts}")


if __name__ == "__main__":
    build(*load_schema())
