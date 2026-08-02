import json
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from flask import current_app

from services.schema_service import foreign_keys, list_tables, table_columns
from utils.sql_guard import destructive_sql


def schema_context(database_name):
    lines = []
    for table in list_tables(database_name):
        columns = table_columns(database_name, table)
        lines.append(f"{table}: " + ", ".join(f"{c['COLUMN_NAME']} {c['COLUMN_TYPE']}" for c in columns))
    for rel in foreign_keys(database_name):
        lines.append(
            f"FK {rel['TABLE_NAME']}.{rel['COLUMN_NAME']} -> "
            f"{rel['REFERENCED_TABLE_NAME']}.{rel['REFERENCED_COLUMN_NAME']}"
        )
    return "\n".join(lines)


def heuristic_sql(prompt):
    lowered = prompt.lower()
    if "today" in lowered and "order" in lowered:
        sql = "SELECT * FROM orders WHERE DATE(order_date) = CURDATE() LIMIT 100"
    elif "stock less than" in lowered:
        number = "".join(ch for ch in lowered if ch.isdigit()) or "10"
        sql = f"SELECT * FROM products WHERE stock < {number} LIMIT 100"
    elif "never placed" in lowered:
        sql = "SELECT c.* FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id WHERE o.order_id IS NULL LIMIT 100"
    elif "hyderabad" in lowered:
        sql = "SELECT * FROM customers WHERE city = 'Hyderabad' LIMIT 100"
    else:
        sql = "SELECT * FROM customers LIMIT 100"
    return {"sql": sql, "notes": "Generated locally because OPENAI_API_KEY is not configured.", "needs_confirmation": destructive_sql(sql), "source": "local heuristic"}


def chat_completion(base_url, api_key, model, messages):
    url = base_url.rstrip("/") + "/chat/completions"
    body = json.dumps({"model": model, "messages": messages, "temperature": 0.1}).encode("utf-8")
    request = Request(
        url,
        data=body,
        headers={
            "Authorization": f"Bearer {api_key}",
            "Accept": "application/json",
            "Content-Type": "application/json",
            "User-Agent": "VDBMS-Studio/1.0 Python",
        },
        method="POST",
    )
    try:
        with urlopen(request, timeout=45) as response:
            return json.loads(response.read().decode("utf-8"))
    except HTTPError as exc:
        details = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"AI provider returned {exc.code}: {details}") from exc
    except URLError as exc:
        raise RuntimeError(f"Could not reach AI provider: {exc.reason}") from exc


def generate_sql(database_name, prompt):
    provider = current_app.config["AI_PROVIDER"].lower()
    grok_key = current_app.config["GROK_API_KEY"].strip()
    groq_key = current_app.config["GROQ_API_KEY"].strip()
    if grok_key.startswith("gsk_") and not groq_key:
        groq_key = grok_key
        grok_key = ""
        provider = "groq"

    if provider == "groq" or (provider == "auto" and groq_key):
        api_key = groq_key
        base_url = current_app.config["GROQ_BASE_URL"]
        model = current_app.config["GROQ_MODEL"]
        source = "groq"
    elif provider == "grok" or (provider == "auto" and grok_key):
        api_key = grok_key
        base_url = current_app.config["GROK_BASE_URL"]
        model = current_app.config["GROK_MODEL"]
        source = "grok"
    else:
        api_key = current_app.config["OPENAI_API_KEY"].strip()
        base_url = current_app.config["OPENAI_BASE_URL"]
        model = current_app.config["OPENAI_MODEL"]
        source = "ai"

    if not api_key:
        return heuristic_sql(prompt)
    response = chat_completion(
        base_url,
        api_key,
        model,
        [
            {"role": "system", "content": "Generate one MySQL statement. Prefer SELECT. Return JSON only: {\"sql\":\"...\",\"notes\":\"...\"}."},
            {"role": "user", "content": f"Schema:\n{schema_context(database_name)}\n\nRequest: {prompt}"},
        ],
    )
    content = response["choices"][0]["message"]["content"]
    data = json.loads(content)
    sql = data.get("sql", "").strip()
    return {"sql": sql, "notes": data.get("notes", ""), "needs_confirmation": destructive_sql(sql), "source": source}
