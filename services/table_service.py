from database import mysql_connection
from services.schema_service import primary_key_columns, table_columns
from utils.sql_guard import safe_identifier


def fetch_records(database_name, table_name, search="", sort=None, direction="ASC", page=1, per_page=25):
    table = safe_identifier(table_name)
    columns = table_columns(database_name, table_name)
    column_names = [col["COLUMN_NAME"] for col in columns]
    params = []
    where = ""
    if search and column_names:
        where = " WHERE " + " OR ".join([f"CAST(`{name}` AS CHAR) LIKE %s" for name in column_names])
        params.extend([f"%{search}%"] * len(column_names))
    order = ""
    if sort in column_names:
        order = f" ORDER BY `{sort}` {'DESC' if direction.upper() == 'DESC' else 'ASC'}"
    offset = max(page - 1, 0) * per_page
    with mysql_connection(database=database_name) as conn:
        cursor = conn.cursor(dictionary=True)
        cursor.execute(f"SELECT COUNT(*) AS total FROM `{table}`{where}", params)
        total = cursor.fetchone()["total"]
        cursor.execute(f"SELECT * FROM `{table}`{where}{order} LIMIT %s OFFSET %s", params + [per_page, offset])
        return {
            "columns": columns,
            "rows": cursor.fetchall(),
            "total": total,
            "page": page,
            "per_page": per_page,
            "primary_keys": primary_key_columns(database_name, table_name),
        }


def insert_record(database_name, table_name, payload):
    table = safe_identifier(table_name)
    valid_columns = [col["COLUMN_NAME"] for col in table_columns(database_name, table_name)]
    clean = {key: value for key, value in payload.items() if key in valid_columns and value != ""}
    if not clean:
        raise ValueError("No valid fields were provided.")
    fields = ", ".join(f"`{safe_identifier(key)}`" for key in clean)
    placeholders = ", ".join(["%s"] * len(clean))
    with mysql_connection(database=database_name) as conn:
        cursor = conn.cursor()
        cursor.execute(f"INSERT INTO `{table}` ({fields}) VALUES ({placeholders})", list(clean.values()))
        conn.commit()
        return cursor.lastrowid


def update_record(database_name, table_name, pk, column_name, value):
    table = safe_identifier(table_name)
    column = safe_identifier(column_name)
    pks = primary_key_columns(database_name, table_name)
    if len(pks) != 1:
        raise ValueError("Inline editing requires a single-column primary key.")
    if column in pks:
        raise ValueError("Primary keys cannot be edited inline.")
    valid_columns = [col["COLUMN_NAME"] for col in table_columns(database_name, table_name)]
    if column_name not in valid_columns:
        raise ValueError("Unknown column.")
    with mysql_connection(database=database_name) as conn:
        cursor = conn.cursor()
        cursor.execute(f"UPDATE `{table}` SET `{column}` = %s WHERE `{pks[0]}` = %s", (value, pk))
        conn.commit()
        return cursor.rowcount


def dependent_record_count(database_name, table_name, pk_value):
    pks = primary_key_columns(database_name, table_name)
    if len(pks) != 1:
        return 0
    with mysql_connection(database=database_name) as conn:
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT TABLE_NAME, COLUMN_NAME
            FROM information_schema.KEY_COLUMN_USAGE
            WHERE TABLE_SCHEMA = %s AND REFERENCED_TABLE_NAME = %s
            """,
            (database_name, table_name),
        )
        total = 0
        for ref in cursor.fetchall():
            ref_table = safe_identifier(ref["TABLE_NAME"])
            ref_col = safe_identifier(ref["COLUMN_NAME"])
            cursor.execute(f"SELECT COUNT(*) AS total FROM `{ref_table}` WHERE `{ref_col}` = %s", (pk_value,))
            total += cursor.fetchone()["total"]
        return total


def delete_record(database_name, table_name, pk_value):
    table = safe_identifier(table_name)
    pks = primary_key_columns(database_name, table_name)
    if len(pks) != 1:
        raise ValueError("Delete requires a single-column primary key.")
    with mysql_connection(database=database_name) as conn:
        cursor = conn.cursor()
        cursor.execute(f"DELETE FROM `{table}` WHERE `{pks[0]}` = %s", (pk_value,))
        conn.commit()
        return cursor.rowcount
