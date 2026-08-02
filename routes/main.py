from flask import Blueprint, current_app, render_template, session

from services.schema_service import dashboard_summary, list_databases, list_tables

main_bp = Blueprint("main", __name__)


def configured_database():
    return session.get("database") or current_app.config["MYSQL_DATABASE"]


def safe_dashboard_summary(database):
    if not database:
        return None, None
    try:
        return dashboard_summary(database), None
    except Exception as exc:
        return None, str(exc)


@main_bp.route("/")
def dashboard():
    database = configured_database()
    summary, connection_error = safe_dashboard_summary(database)
    return render_template("dashboard.html", active="dashboard", database=database, summary=summary, connection_error=connection_error)


@main_bp.route("/databases")
def databases():
    database = configured_database()
    try:
        database_list = list_databases()
        connection_error = None
    except Exception as exc:
        database_list = []
        connection_error = str(exc)
    return render_template(
        "databases.html",
        active="databases",
        database=database,
        databases=database_list,
        connection_error=connection_error,
    )


@main_bp.route("/tables")
@main_bp.route("/tables/<table_name>")
def tables(table_name=None):
    database = configured_database()
    try:
        table_list = list_tables(database) if database else []
        connection_error = None
    except Exception as exc:
        table_list = []
        connection_error = str(exc)
    return render_template(
        "tables.html",
        active="tables",
        database=database,
        tables=table_list,
        current_table=table_name or (table_list[0] if table_list else None),
        connection_error=connection_error,
    )


@main_bp.route("/relationships")
def relationships():
    return render_template("relationships.html", active="relationships", database=configured_database())


@main_bp.route("/sql")
def sql_console():
    return render_template("sql_console.html", active="sql", database=configured_database())


@main_bp.route("/ai")
def ai_query():
    return render_template("ai_query.html", active="ai", database=configured_database())


@main_bp.route("/settings")
def settings():
    return render_template("settings.html", active="settings", database=configured_database())


# NEW ROUTE - Add this
@main_bp.route("/workflow")
def workflow():
    return render_template("workflow.html", active="workflow", database=configured_database())