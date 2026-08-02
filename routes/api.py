from pathlib import Path

from flask import Blueprint, current_app, jsonify, request, session

from database import test_mysql_connection
from services.ai_service import generate_sql
from services.schema_service import (
    database_exists,
    dashboard_summary,
    foreign_keys,
    list_databases,
    list_tables,
    stored_procedures,
    table_columns,
    table_constraints,
    table_data_flow,
    table_triggers,
)
from services.sql_service import execute_sql
from services.table_service import delete_record, dependent_record_count, fetch_records, insert_record, update_record

api_bp = Blueprint("api", __name__)


def update_env_file(values):
    env_path = Path(current_app.root_path) / ".env"
    existing = {}
    order = []
    if env_path.exists():
        for line in env_path.read_text(encoding="utf-8").splitlines():
            if "=" in line and not line.lstrip().startswith("#"):
                key, value = line.split("=", 1)
                existing[key] = value
                order.append(key)
    for key, value in values.items():
        existing[key] = value
        if key not in order:
            order.append(key)
    env_path.write_text("\n".join(f"{key}={existing[key]}" for key in order) + "\n", encoding="utf-8")


def ok(payload=None, **extra):
    return jsonify({"ok": True, **(payload or {}), **extra})


def fail(message, status=400):
    return jsonify({"ok": False, "error": message}), status


def current_database():
    database = session.get("database") or current_app.config["MYSQL_DATABASE"]
    if not database:
        raise ValueError("Select a database first.")
    return database


@api_bp.errorhandler(Exception)
def handle_error(exc):
    return fail(str(exc), 500)


@api_bp.post("/connect")
def connect():
    data = request.json or {}
    test_mysql_connection(data.get("host"), data.get("port", 3306), data.get("user"), data.get("password", ""))
    session["connection"] = {"host": data.get("host"), "port": int(data.get("port", 3306)), "user": data.get("user"), "password": data.get("password", "")}
    databases = list_databases()
    session["database"] = data.get("database") or (databases[0] if databases else "")
    return ok({"databases": databases, "selected": session.get("database")})


@api_bp.post("/database")
def select_database():
    requested_database = (request.json or {}).get("database")
    if not requested_database:
        return fail("Database name is required.", 400)
    if not database_exists(requested_database):
        return fail(f"Database '{requested_database}' was not found on this MySQL server.", 404)
    session["database"] = requested_database
    return ok({"selected": session["database"]})


@api_bp.get("/dashboard")
def dashboard():
    return ok({"summary": dashboard_summary(current_database())})


@api_bp.get("/tables")
def tables():
    return ok({"tables": list_tables(current_database())})


@api_bp.get("/tables/<table_name>/schema")
def table_schema(table_name):
    database = current_database()
    return ok(
        {
            "columns": table_columns(database, table_name),
            "constraints": table_constraints(database, table_name),
            "relationships": foreign_keys(database),
            "triggers": table_triggers(database, table_name),
            "procedures": stored_procedures(database),
            "flow": table_data_flow(database, table_name),
        }
    )


@api_bp.get("/tables/<table_name>/records")
def records(table_name):
    data = fetch_records(
        current_database(),
        table_name,
        search=request.args.get("search", ""),
        sort=request.args.get("sort"),
        direction=request.args.get("direction", "ASC"),
        page=int(request.args.get("page", 1)),
        per_page=current_app.config["ROW_PAGE_SIZE"],
    )
    return ok(data)


@api_bp.post("/tables/<table_name>/records")
def insert(table_name):
    return ok({"inserted_id": insert_record(current_database(), table_name, request.json or {})})


@api_bp.patch("/tables/<table_name>/records/<pk>")
def update(table_name, pk):
    data = request.json or {}
    return ok({"affected": update_record(current_database(), table_name, pk, data.get("column"), data.get("value"))})


@api_bp.delete("/tables/<table_name>/records/<pk>")
def delete(table_name, pk):
    dependencies = dependent_record_count(current_database(), table_name, pk)
    if dependencies and request.args.get("force") != "1":
        return fail(f"{dependencies} dependent records reference this row.", 409)
    return ok({"affected": delete_record(current_database(), table_name, pk)})


@api_bp.get("/relationships")
def relationships():
    database = current_database()
    return ok({"tables": list_tables(database), "relationships": foreign_keys(database)})


@api_bp.post("/sql")
def run_sql():
    data = request.json or {}
    return ok({"result": execute_sql(current_database(), data.get("sql", ""), data.get("allowDestructive", False))})


@api_bp.post("/ai/generate")
def ai_generate():
    return ok({"result": generate_sql(current_database(), (request.json or {}).get("prompt", ""))})


@api_bp.post("/ai/settings")
def ai_settings():
    data = request.json or {}
    values = {
        "AI_PROVIDER": data.get("provider", "auto"),
        "GROK_API_KEY": data.get("grokApiKey", ""),
        "GROK_BASE_URL": data.get("grokBaseUrl", "https://api.x.ai/v1"),
        "GROK_MODEL": data.get("grokModel", "grok-4"),
        "GROQ_API_KEY": data.get("groqApiKey", ""),
        "GROQ_BASE_URL": data.get("groqBaseUrl", "https://api.groq.com/openai/v1"),
        "GROQ_MODEL": data.get("groqModel", "llama-3.3-70b-versatile"),
    }
    if values["GROK_API_KEY"].strip().startswith("gsk_") and not values["GROQ_API_KEY"].strip():
        values["GROQ_API_KEY"] = values["GROK_API_KEY"].strip()
        values["GROK_API_KEY"] = ""
        values["AI_PROVIDER"] = "groq"
    update_env_file(values)
    current_app.config["AI_PROVIDER"] = values["AI_PROVIDER"]
    current_app.config["GROK_API_KEY"] = values["GROK_API_KEY"]
    current_app.config["GROK_BASE_URL"] = values["GROK_BASE_URL"]
    current_app.config["GROK_MODEL"] = values["GROK_MODEL"]
    current_app.config["GROQ_API_KEY"] = values["GROQ_API_KEY"]
    current_app.config["GROQ_BASE_URL"] = values["GROQ_BASE_URL"]
    current_app.config["GROQ_MODEL"] = values["GROQ_MODEL"]
    return ok({"provider": values["AI_PROVIDER"], "model": values["GROK_MODEL"]})
