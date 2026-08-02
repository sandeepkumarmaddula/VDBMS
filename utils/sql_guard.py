import re

IDENTIFIER_RE = re.compile(r"^[A-Za-z0-9_]+$")
DESTRUCTIVE_RE = re.compile(r"\b(UPDATE|DELETE|DROP|ALTER|TRUNCATE|CREATE|INSERT|REPLACE)\b", re.I)


def safe_identifier(value):
    if not IDENTIFIER_RE.match(value or ""):
        raise ValueError("Unsafe SQL identifier.")
    return value


def require_single_statement(sql):
    statement = (sql or "").strip()
    if not statement:
        raise ValueError("SQL is required.")
    compact = statement.rstrip(";")
    if ";" in compact:
        raise ValueError("Only one SQL statement can be executed at a time.")
    return compact


def destructive_sql(sql):
    return bool(DESTRUCTIVE_RE.search(sql or ""))
