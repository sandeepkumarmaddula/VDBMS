from database import mysql_connection

SYSTEM_DATABASES = {"information_schema", "mysql", "performance_schema", "sys"}


def list_databases():
    with mysql_connection(database=None) as conn:
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SHOW DATABASES")
        return [row["Database"] for row in cursor.fetchall() if row["Database"] not in SYSTEM_DATABASES]


def database_exists(database_name):
    return database_name in list_databases()


def list_tables(database_name):
    with mysql_connection(database=database_name) as conn:
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'")
        key = f"Tables_in_{database_name}"
        return [row[key] for row in cursor.fetchall()]


def table_columns(database_name, table_name):
    with mysql_connection(database=database_name) as conn:
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT COLUMN_NAME, DATA_TYPE, COLUMN_TYPE, IS_NULLABLE, COLUMN_KEY,
                   COLUMN_DEFAULT, EXTRA
            FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = %s AND TABLE_NAME = %s
            ORDER BY ORDINAL_POSITION
            """,
            (database_name, table_name),
        )
        return cursor.fetchall()


def table_constraints(database_name, table_name):
    with mysql_connection(database=database_name) as conn:
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT CONSTRAINT_NAME, CONSTRAINT_TYPE
            FROM information_schema.TABLE_CONSTRAINTS
            WHERE TABLE_SCHEMA = %s AND TABLE_NAME = %s
            ORDER BY CONSTRAINT_TYPE, CONSTRAINT_NAME
            """,
            (database_name, table_name),
        )
        return cursor.fetchall()


def foreign_keys(database_name):
    with mysql_connection(database=database_name) as conn:
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT TABLE_NAME, COLUMN_NAME, CONSTRAINT_NAME,
                   REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
            FROM information_schema.KEY_COLUMN_USAGE
            WHERE TABLE_SCHEMA = %s AND REFERENCED_TABLE_NAME IS NOT NULL
            ORDER BY TABLE_NAME, COLUMN_NAME
            """,
            (database_name,),
        )
        return cursor.fetchall()


def table_triggers(database_name, table_name=None):
    params = [database_name]
    table_filter = ""
    if table_name:
        table_filter = " AND EVENT_OBJECT_TABLE = %s"
        params.append(table_name)
    with mysql_connection(database=database_name) as conn:
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            f"""
            SELECT TRIGGER_NAME, EVENT_MANIPULATION, EVENT_OBJECT_TABLE,
                   ACTION_TIMING, ACTION_STATEMENT, CREATED
            FROM information_schema.TRIGGERS
            WHERE TRIGGER_SCHEMA = %s{table_filter}
            ORDER BY EVENT_OBJECT_TABLE, ACTION_TIMING, EVENT_MANIPULATION, TRIGGER_NAME
            """,
            params,
        )
        return cursor.fetchall()


def stored_procedures(database_name):
    with mysql_connection(database=database_name) as conn:
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT ROUTINE_NAME, ROUTINE_TYPE, DTD_IDENTIFIER, CREATED, LAST_ALTERED
            FROM information_schema.ROUTINES
            WHERE ROUTINE_SCHEMA = %s
            ORDER BY ROUTINE_TYPE, ROUTINE_NAME
            """,
            (database_name,),
        )
        return cursor.fetchall()


def table_data_flow(database_name, table_name):
    relationships = foreign_keys(database_name)
    incoming = [rel for rel in relationships if rel["REFERENCED_TABLE_NAME"] == table_name]
    outgoing = [rel for rel in relationships if rel["TABLE_NAME"] == table_name]
    return {"incoming": incoming, "outgoing": outgoing, "relationships": relationships}


def primary_key_columns(database_name, table_name):
    return [col["COLUMN_NAME"] for col in table_columns(database_name, table_name) if col["COLUMN_KEY"] == "PRI"]


def dashboard_summary(database_name):
    databases = list_databases()
    tables = list_tables(database_name) if database_name else []
    total_records = 0
    with mysql_connection(database=database_name) as conn:
        cursor = conn.cursor(dictionary=True)
        for table in tables:
            cursor.execute(f"SELECT COUNT(*) AS count_value FROM `{table}`")
            total_records += cursor.fetchone()["count_value"]
    relationships = foreign_keys(database_name) if database_name else []
    triggers = table_triggers(database_name) if database_name else []
    procedures = stored_procedures(database_name) if database_name else []
    return {
        "database_count": len(databases),
        "table_count": len(tables),
        "record_count": total_records,
        "relationship_count": len(relationships),
        "trigger_count": len(triggers),
        "procedure_count": len(procedures),
        "databases": databases,
        "tables": tables,
        "relationships": relationships,
        "triggers": triggers,
        "procedures": procedures,
    }
