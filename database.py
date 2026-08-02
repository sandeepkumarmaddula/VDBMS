from contextlib import contextmanager

import mysql.connector
from flask import current_app, session
from mysql.connector import Error


def active_connection_config(database=None):
    config = session.get("connection", {})
    selected_database = database if database is not None else session.get("database")
    return {
        "host": config.get("host") or current_app.config["MYSQL_HOST"],
        "port": int(config.get("port") or current_app.config["MYSQL_PORT"]),
        "user": config.get("user") or current_app.config["MYSQL_USER"],
        "password": config.get("password", current_app.config["MYSQL_PASSWORD"]),
        "database": selected_database or current_app.config["MYSQL_DATABASE"] or None,
        "autocommit": False,
    }


@contextmanager
def mysql_connection(database=None):
    conn = None
    try:
        conn = mysql.connector.connect(**active_connection_config(database))
        yield conn
    except Error as exc:
        if conn:
            conn.rollback()
        raise RuntimeError(str(exc)) from exc
    finally:
        if conn and conn.is_connected():
            conn.close()


def test_mysql_connection(host, port, user, password):
    conn = mysql.connector.connect(
        host=host,
        port=int(port),
        user=user,
        password=password,
        autocommit=True,
    )
    conn.close()
