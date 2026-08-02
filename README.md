# Interactive AI-Powered Visual Database Management System

VDBMS Studio is a Flask, Jinja, vanilla JavaScript, CSS, and MySQL visual database management interface. It connects to a real MySQL server, introspects databases and foreign keys, supports CRUD operations, provides a guarded SQL console, and includes an AI natural-language-to-SQL assistant.

## Features

- MySQL connection screen with database selection
- Animated dashboard for database, table, record, relationship, activity, and AI status
- Table inspector with schema metadata, constraints, search, sort, pagination, insert, inline update, and delete confirmation
- Side metadata column for table triggers, stored procedures, and incoming/outgoing foreign-key data flow
- Selection-based Insert, Update Selected, and Delete Selected controls with an animated operation workflow
- Foreign-key relationship visualizer with draggable table cards, animated lines, zoom, and auto-arrange
- SQL console with query history, simple keyword highlighting, execution time, results, and error display
- AI query assistant using an OpenAI-compatible SDK, with a local demo fallback when no API key is set
- Light and dark mode, responsive layout, notifications, modal animation, row transitions, and workflow animation

## Project Structure

```text
.
├── app.py
├── config.py
├── database.py
├── routes/
├── services/
├── templates/
├── static/
│   ├── css/
│   └── js/
├── models/
├── utils/
├── database_scripts/
│   └── sample_schema.sql
├── requirements.txt
└── README.md
```

## Setup

### Quick Windows Setup

Run:

```powershell
.\setup-vdbms.cmd
.\start-vdbms.cmd
```

Then open `http://127.0.0.1:5000`.

### Manual Setup

1. Create and activate a virtual environment.

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

2. Install dependencies.

```powershell
pip install -r requirements.txt
```

3. Create the sample MySQL database.

```powershell
mysql -u root -p < database_scripts\sample_schema.sql
```

The sample schema includes foreign keys, triggers, and stored procedures so the table metadata and workflow panels have real database objects to display.

4. Copy `.env.example` to `.env` and update credentials.

```powershell
Copy-Item .env.example .env
```

5. Run the Flask app.

```powershell
flask --app app run --debug
```

Open `http://127.0.0.1:5000`.

## AI Query Assistant

Set `OPENAI_API_KEY` to enable live model-backed SQL generation. If the key is empty, the app still demonstrates the workflow with local heuristic SQL for common sample prompts.

For Grok/xAI, open Settings and fill the AI Query Provider form, or set:

```env
AI_PROVIDER=grok
GROK_API_KEY=your_grok_key_here
GROK_BASE_URL=https://api.x.ai/v1
GROK_MODEL=grok-4
```

Generated destructive statements such as `UPDATE`, `DELETE`, `DROP`, and `ALTER` require explicit confirmation before execution.

## Security Notes

- Identifiers are validated before being interpolated into SQL.
- Values are passed with parameterized queries.
- The SQL console only allows one statement at a time.
- Destructive SQL is blocked until the frontend sends explicit confirmation.
- Delete operations warn when dependent foreign-key references exist.

## Demo Prompts

- Show all customers from Hyderabad.
- Find orders placed today.
- Display products with stock less than 10.
- List customers who have never placed an order.
