import time

from database import mysql_connection
from utils.sql_guard import destructive_sql, require_single_statement


def execute_sql(database_name, sql, allow_destructive=False):
    statement = require_single_statement(sql)
    if destructive_sql(statement) and not allow_destructive:
        raise PermissionError("Destructive statements need explicit confirmation.")
    started = time.perf_counter()
    with mysql_connection(database=database_name) as conn:
        cursor = conn.cursor(dictionary=True)
        cursor.execute(statement)
        rows = cursor.fetchall() if cursor.with_rows else []
        columns = list(rows[0].keys()) if rows else [desc[0] for desc in (cursor.description or [])]
        affected = cursor.rowcount
        conn.commit()
    return {
        "columns": columns,
        "rows": rows,
        "affected": affected,
        "execution_ms": round((time.perf_counter() - started) * 1000, 2),
        "destructive": destructive_sql(statement),
    }
