const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

// ============================================
// DRAGON CURSOR
// ============================================
function initDragonCursor() {
    const cursor = document.createElement('div');
    cursor.className = 'dragon-cursor';
    cursor.innerHTML = `
        <div class="dragon-sprite">
            <div class="dragon-body">
                <div class="dragon-scales"></div>
                <div class="dragon-eye left"></div>
                <div class="dragon-eye right"></div>
                <div class="dragon-mouth"></div>
                <div class="dragon-fire"></div>
                <div class="dragon-horn left"></div>
                <div class="dragon-horn right"></div>
            </div>
            <div class="dragon-wing left"></div>
            <div class="dragon-wing right"></div>
        </div>
    `;
    document.body.appendChild(cursor);

    let mouseX = 0, mouseY = 0;
    let cursorX = 0, cursorY = 0;

    document.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        createTrail(mouseX, mouseY);
        createFireParticles(mouseX, mouseY);
    });

    function animateCursor() {
        cursorX += (mouseX - cursorX) * 0.12;
        cursorY += (mouseY - cursorY) * 0.12;
        cursor.style.left = cursorX + 'px';
        cursor.style.top = cursorY + 'px';
        requestAnimationFrame(animateCursor);
    }
    animateCursor();

    // Hide on touch devices
    if ('ontouchstart' in window) {
        cursor.style.display = 'none';
        document.body.style.cursor = 'auto';
    }

    // Create trail effect
    function createTrail(x, y) {
        const trail = document.createElement('div');
        trail.className = 'cursor-trail';
        trail.style.left = x + 'px';
        trail.style.top = y + 'px';
        document.body.appendChild(trail);
        setTimeout(() => trail.remove(), 1000);
    }

    // Create fire particles
    function createFireParticles(x, y) {
        if (Math.random() > 0.3) return;
        const particle = document.createElement('div');
        particle.className = 'fire-particle';
        const angle = Math.random() * Math.PI * 2;
        const distance = 20 + Math.random() * 40;
        particle.style.left = x + 'px';
        particle.style.top = y + 'px';
        particle.style.setProperty('--tx', Math.cos(angle) * distance + 'px');
        particle.style.setProperty('--ty', Math.sin(angle) * distance - 30 + 'px');
        const size = 2 + Math.random() * 4;
        particle.style.width = size + 'px';
        particle.style.height = size + 'px';
        document.body.appendChild(particle);
        setTimeout(() => particle.remove(), 1200);
    }
}

// ============================================
// DRAGON REALM PARTICLES
// ============================================
function initDragonRealm() {
    const bg = document.createElement('div');
    bg.className = 'animated-bg';
    bg.innerHTML = `
        <div class="realm-particle"></div>
        <div class="realm-particle"></div>
        <div class="realm-particle"></div>
        <div class="realm-particle"></div>
        <div class="realm-particle"></div>
    `;
    document.body.prepend(bg);

    // Floating embers
    const embersContainer = document.createElement('div');
    embersContainer.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 0;
        overflow: hidden;
    `;
    document.body.appendChild(embersContainer);

    for (let i = 0; i < 15; i++) {
        const ember = document.createElement('div');
        ember.className = 'ember';
        const size = 2 + Math.random() * 6;
        const colors = ['#fbbf24', '#f59e0b', '#ef4444', '#f472b6'];
        ember.style.cssText = `
            position: absolute;
            width: ${size}px;
            height: ${size}px;
            left: ${Math.random() * 100}%;
            bottom: ${Math.random() * 20}%;
            animation-delay: ${Math.random() * 10}s;
            animation-duration: ${6 + Math.random() * 8}s;
            background: radial-gradient(circle, ${colors[Math.floor(Math.random() * colors.length)]}, transparent);
            border-radius: 50%;
            opacity: 0;
            pointer-events: none;
        `;
        embersContainer.appendChild(ember);
    }
}

// ============================================
// ORIGINAL FUNCTIONS (Enhanced)
// ============================================
async function api(path, options = {}) {
    const response = await fetch(path, { 
        headers: { "Content-Type": "application/json", ...(options.headers || {}) }, 
        ...options 
    });
    const payload = await response.json();
    if (!payload.ok) throw new Error(payload.error || "Request failed");
    return payload;
}

function toast(message, type = "success") {
    const stack = $("#toastStack");
    if (!stack) return;
    const item = document.createElement("div");
    item.className = `toast ${type}`;
    item.textContent = message;
    stack.appendChild(item);
    
    // Animate in
    item.style.animation = 'none';
    requestAnimationFrame(() => {
        item.style.animation = 'toastIn 0.4s cubic-bezier(0.4, 0, 0.2, 1)';
    });
    
    setTimeout(() => {
        item.style.opacity = '0';
        item.style.transform = 'translateY(20px)';
        setTimeout(() => item.remove(), 300);
    }, 3600);
}

function renderTable(target, columns, rows, options = {}) {
    if (!target) return;
    const names = columns.map((col) => typeof col === "string" ? col : col.COLUMN_NAME || col);
    const selectHead = options.selectable ? "<th class=\"select-column\"><input type=\"checkbox\" id=\"selectAllRows\" aria-label=\"Select all rows\"></th>" : "";
    const head = `<thead><tr>${selectHead}${names.map((name) => `<th data-column="${name}">${name}</th>`).join("")}</tr></thead>`;
    const body = rows.map((row) => {
        const pkValue = options.primaryKey ? row[options.primaryKey] : "";
        const selectCell = options.selectable ? `<td class="select-column"><input type="checkbox" class="row-select" value="${pkValue}" aria-label="Select row"></td>` : "";
        const cells = names.map((name) => {
            return `<td data-column="${name}" data-pk="${pkValue}">${row[name] ?? ""}</td>`;
        }).join("");
        return `<tr data-pk="${pkValue}">${selectCell}${cells}</tr>`;
    }).join("");
    const colspan = names.length + (options.selectable ? 1 : 0);
    target.innerHTML = `${head}<tbody>${body || `<tr><td colspan="${colspan}">No rows found.</td></tr>`}</tbody>`;
}

function animateCounts() {
    $$("[data-count]").forEach((node) => {
        const target = Number(node.dataset.count || 0);
        const start = performance.now();
        function tick(now) {
            const progress = Math.min((now - start) / 900, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            node.textContent = Math.floor(target * eased).toLocaleString();
            if (progress < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    });
}

function initTheme() {
    const savedTheme = localStorage.getItem("theme") || "light";
    document.documentElement.dataset.theme = savedTheme;
    updateThemeIcon(savedTheme);
    
    $("#themeToggle")?.addEventListener("click", () => {
        const current = document.documentElement.dataset.theme;
        const next = current === "dark" ? "light" : "dark";
        document.documentElement.dataset.theme = next;
        localStorage.setItem("theme", next);
        updateThemeIcon(next);
        toast(`Switched to ${next} mode`);
    });
    
    $("#compactMode")?.addEventListener("change", (event) => 
        document.body.classList.toggle("compact", event.target.checked)
    );
}

function updateThemeIcon(theme) {
    const toggle = $("#themeToggle");
    if (!toggle) return;
    toggle.textContent = theme === "dark" ? "☀️" : "🌙";
}

function initCursorGlow() {
    const glow = $("#cursorGlow");
    if (!glow) return;
    document.addEventListener("pointermove", (event) => {
        glow.style.left = `${event.clientX}px`;
        glow.style.top = `${event.clientY}px`;
    });
}

function initSettings() {
    $("#connectionForm")?.addEventListener("submit", async (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget));
        try {
            const result = await api("/api/connect", { method: "POST", body: JSON.stringify(data) });
            toast(`Connected to ${result.selected || "MySQL"}`);
            setTimeout(() => location.href = "/", 500);
        } catch (error) {
            toast(error.message, "error");
        }
    });
    
    $("#aiSettingsForm")?.addEventListener("submit", async (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget));
        try {
            const result = await api("/api/ai/settings", {
                method: "POST",
                body: JSON.stringify({
                    provider: data.provider,
                    grokApiKey: data.grokApiKey,
                    grokBaseUrl: data.grokBaseUrl,
                    grokModel: data.grokModel,
                    groqApiKey: data.groqApiKey,
                    groqBaseUrl: data.groqBaseUrl,
                    groqModel: data.groqModel,
                }),
            });
            toast(`AI provider saved: ${result.provider}`);
        } catch (error) {
            toast(error.message, "error");
        }
    });
}

function initDatabases() {
    $("#databaseSwitchForm")?.addEventListener("submit", async (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget));
        try {
            await api("/api/database", { method: "POST", body: JSON.stringify({ database: data.database }) });
            toast(`Selected ${data.database}`);
            setTimeout(() => location.href = "/", 350);
        } catch (error) {
            toast(error.message, "error");
        }
    });
    
    $$(".database-tile").forEach((tile) => {
        tile.addEventListener("click", async () => {
            try {
                await api("/api/database", { method: "POST", body: JSON.stringify({ database: tile.dataset.database }) });
                toast(`Selected ${tile.dataset.database}`);
                setTimeout(() => location.href = "/", 350);
            } catch (error) {
                toast(error.message, "error");
            }
        });
    });
}

function initTablePage() {
    const page = $("[data-table-page]");
    if (!page || !page.dataset.currentTable) return;
    const tableName = page.dataset.currentTable;
    const state = { page: 1, sort: "", direction: "ASC", primaryKey: "", columns: [] };
    const recordsTable = $("#recordsTable");

    async function playWorkflow(label) {
        const steps = $$("#tableWorkflow span");
        $("#workflowStatus") && ($("#workflowStatus").textContent = label);
        steps.forEach((step) => step.classList.remove("active"));
        for (const step of steps) {
            step.classList.add("active");
            await new Promise((resolve) => setTimeout(resolve, 120));
        }
        setTimeout(() => steps.forEach((step) => step.classList.remove("active")), 900);
    }

    function renderLogicPanel(data) {
        const triggers = data.triggers || [];
        const procedures = data.procedures || [];
        const flow = data.flow || { incoming: [], outgoing: [] };
        $("#triggerCount") && ($("#triggerCount").textContent = triggers.length);
        $("#procedureCount") && ($("#procedureCount").textContent = procedures.length);
        $("#triggerList") && ($("#triggerList").innerHTML = triggers.length ? triggers.map((trigger) => `
            <details class="logic-item">
                <summary>${trigger.TRIGGER_NAME}</summary>
                <p>${trigger.ACTION_TIMING} ${trigger.EVENT_MANIPULATION} on ${trigger.EVENT_OBJECT_TABLE}</p>
                <pre>${trigger.ACTION_STATEMENT || ""}</pre>
            </details>
        `).join("") : "<p class=\"muted\">No triggers for this table.</p>");
        $("#procedureList") && ($("#procedureList").innerHTML = procedures.length ? procedures.map((routine) => `
            <article class="logic-item">
                <strong>${routine.ROUTINE_NAME}</strong>
                <span>${routine.ROUTINE_TYPE}${routine.DTD_IDENTIFIER ? ` · ${routine.DTD_IDENTIFIER}` : ""}</span>
            </article>
        `).join("") : "<p class=\"muted\">No stored procedures in this database.</p>");
        const outgoing = flow.outgoing.map((rel) => `<li><strong>${rel.TABLE_NAME}.${rel.COLUMN_NAME}</strong> → <strong>${rel.REFERENCED_TABLE_NAME}.${rel.REFERENCED_COLUMN_NAME}</strong></li>`);
        const incoming = flow.incoming.map((rel) => `<li><strong>${rel.TABLE_NAME}.${rel.COLUMN_NAME}</strong> ← <strong>${rel.REFERENCED_TABLE_NAME}.${rel.REFERENCED_COLUMN_NAME}</strong></li>`);
        $("#tableFlowList") && ($("#tableFlowList").innerHTML = `
            <h3>📤 Outgoing</h3>
            <ul>${outgoing.join("") || "<li>No outgoing foreign keys.</li>"}</ul>
            <h3>📥 Incoming</h3>
            <ul>${incoming.join("") || "<li>No incoming foreign keys.</li>"}</ul>
        `);
    }

    async function loadSchema() {
        const data = await api(`/api/tables/${tableName}/schema`);
        state.columns = data.columns;
        $("#schemaStrip").innerHTML = data.columns.map((col) => `<span class="schema-chip"><strong>${col.COLUMN_NAME}</strong> ${col.COLUMN_TYPE} ${col.COLUMN_KEY || ""}</span>`).join("");
        $("#insertFields").innerHTML = data.columns.map((col) => `<label>${col.COLUMN_NAME}<input name="${col.COLUMN_NAME}" placeholder="${col.COLUMN_TYPE}"></label>`).join("");
        renderLogicPanel(data);
    }

    async function loadRows() {
        const params = new URLSearchParams({ page: state.page, search: $("#tableSearch")?.value || "", sort: state.sort, direction: state.direction });
        const data = await api(`/api/tables/${tableName}/records?${params}`);
        state.primaryKey = data.primary_keys[0] || "";
        state.columns = data.columns;
        renderTable(recordsTable, data.columns, data.rows, { primaryKey: state.primaryKey, selectable: Boolean(state.primaryKey) });
        $("#pageLabel").textContent = `Page ${data.page}`;
        updateSelectionLabel();
        attachRowEvents();
    }

    function selectedRows() {
        return $$(".row-select:checked", recordsTable).map((checkbox) => checkbox.closest("tr"));
    }

    function updateSelectionLabel() {
        const count = selectedRows().length;
        $("#selectionLabel") && ($("#selectionLabel").textContent = `✨ ${count} selected`);
    }

    function rowToPayload(row) {
        const payload = {};
        $$("td[data-column]", row).forEach((cell) => {
            payload[cell.dataset.column] = cell.textContent;
        });
        return payload;
    }

    function attachRowEvents() {
        $$("th[data-column]", recordsTable).forEach((th) => th.addEventListener("click", () => {
            state.direction = state.sort === th.dataset.column && state.direction === "ASC" ? "DESC" : "ASC";
            state.sort = th.dataset.column;
            loadRows().catch((error) => toast(error.message, "error"));
        }));
        $("#selectAllRows")?.addEventListener("change", (event) => {
            $$(".row-select", recordsTable).forEach((checkbox) => {
                checkbox.checked = event.target.checked;
                checkbox.closest("tr").classList.toggle("selected-row", checkbox.checked);
            });
            updateSelectionLabel();
        });
        $$(".row-select", recordsTable).forEach((checkbox) => checkbox.addEventListener("change", () => {
            checkbox.closest("tr").classList.toggle("selected-row", checkbox.checked);
            updateSelectionLabel();
        }));
    }

    $("#tableSearch")?.addEventListener("input", () => {
        state.page = 1;
        clearTimeout(window.searchTimer);
        window.searchTimer = setTimeout(() => loadRows().catch((error) => toast(error.message, "error")), 250);
    });
    $("#prevPage")?.addEventListener("click", () => { state.page = Math.max(1, state.page - 1); loadRows(); });
    $("#nextPage")?.addEventListener("click", () => { state.page += 1; loadRows(); });
    $("#openInsertModal")?.addEventListener("click", () => $("#insertModal").showModal());
    $("#openUpdateModal")?.addEventListener("click", () => {
        const rows = selectedRows();
        if (!state.primaryKey) return toast("This table needs a single-column primary key for updates.", "error");
        if (rows.length !== 1) return toast("Select exactly one row to update.", "error");
        const payload = rowToPayload(rows[0]);
        $("#updateFields").innerHTML = state.columns.map((col) => {
            const name = col.COLUMN_NAME;
            const disabled = name === state.primaryKey ? "disabled" : "";
            return `<label>${name}<input name="${name}" value="${payload[name] ?? ""}" data-original="${payload[name] ?? ""}" ${disabled}></label>`;
        }).join("");
        $("#updateModal").dataset.pk = rows[0].dataset.pk;
        $("#updateModal").showModal();
    });
    $$("[data-close-modal]").forEach((button) => button.addEventListener("click", () => $("#insertModal").close()));
    $$("[data-close-modal]").forEach((button) => button.addEventListener("click", () => $("#updateModal")?.close()));
    $("#insertSubmit")?.addEventListener("click", async () => {
        const data = Object.fromEntries($$("input", $("#insertFields")).map((input) => [input.name, input.value]));
        try {
            await playWorkflow("Inserting row");
            await api(`/api/tables/${tableName}/records`, { method: "POST", body: JSON.stringify(data) });
            $("#insertModal").close();
            await loadRows();
            $("tbody tr", recordsTable)?.classList.add("row-new");
            toast("🎉 Row inserted successfully!");
        } catch (error) {
            toast(error.message, "error");
        }
    });
    $("#updateSubmit")?.addEventListener("click", async () => {
        const pk = $("#updateModal").dataset.pk;
        const changedInputs = $$("input:not(:disabled)", $("#updateFields")).filter((input) => input.value !== input.dataset.original);
        if (!changedInputs.length) return toast("No values changed.", "error");
        if (!confirm(`Update ${changedInputs.length} field(s) on the selected row?`)) return;
        try {
            await playWorkflow("Updating selected row");
            for (const input of changedInputs) {
                await api(`/api/tables/${tableName}/records/${encodeURIComponent(pk)}`, {
                    method: "PATCH",
                    body: JSON.stringify({ column: input.name, value: input.value }),
                });
            }
            $("#updateModal").close();
            await loadRows();
            toast("✅ Selected row updated");
        } catch (error) {
            toast(error.message, "error");
        }
    });
    $("#deleteSelectedButton")?.addEventListener("click", async () => {
        const rows = selectedRows();
        if (!state.primaryKey) return toast("This table needs a single-column primary key for deletes.", "error");
        if (!rows.length) return toast("Select at least one row to delete.", "error");
        if (!confirm(`Delete ${rows.length} selected row(s)?`)) return;
        try {
            await playWorkflow("Deleting selected rows");
            for (const row of rows) {
                await api(`/api/tables/${tableName}/records/${encodeURIComponent(row.dataset.pk)}`, { method: "DELETE" });
                row.style.opacity = "0";
                row.style.transform = "scale(0.95)";
            }
            setTimeout(loadRows, 250);
            toast("🗑️ Selected rows deleted");
        } catch (error) {
            toast(error.message, "error");
        }
    });
    loadSchema().then(loadRows).catch((error) => toast(error.message, "error"));
}

function initSqlConsole() {
    const editor = $("#sqlEditor");
    const resultTable = $("#sqlResults") || $("#aiResults");
    const historyList = $("#queryHistory");
    const history = JSON.parse(localStorage.getItem("queryHistory") || "[]");
    
    function paintHighlight() {
        const highlight = $("#sqlHighlight");
        if (!highlight || !editor) return;
        highlight.innerHTML = editor.value
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/\b(SELECT|FROM|WHERE|JOIN|LEFT|RIGHT|ORDER BY|GROUP BY|LIMIT|UPDATE|DELETE|INSERT|ALTER|DROP)\b/gi, "<span class=\"kw\">$1</span>");
    }
    
    function paintHistory() {
        if (!historyList || !editor) return;
        historyList.innerHTML = history.slice(-8).reverse().map((sql) => `<li><button type="button">📜 ${sql}</button></li>`).join("");
        $$("button", historyList).forEach((button) => button.addEventListener("click", () => { 
            editor.value = button.textContent.replace('📜 ', ''); 
            paintHighlight();
            toast("Query loaded from history");
        }));
    }
    
    async function run(sql) {
        const destructive = /\b(update|delete|drop|alter|truncate|insert|replace|create)\b/i.test(sql);
        if (destructive && !confirm("⚠️ This statement can change data. Execute it?")) return;
        try {
            const data = await api("/api/sql", { method: "POST", body: JSON.stringify({ sql, allowDestructive: destructive }) });
            renderTable(resultTable, data.result.columns, data.result.rows);
            $("#executionTime") && ($("#executionTime").textContent = `⚡ ${data.result.execution_ms} ms`);
            $("#affectedRows") && ($("#affectedRows").textContent = `${data.result.affected} affected`);
            $("#sqlError") && ($("#sqlError").textContent = "");
            history.push(sql);
            localStorage.setItem("queryHistory", JSON.stringify(history.slice(-20)));
            paintHistory();
            toast("✅ Query executed");
        } catch (error) {
            $("#sqlError") && ($("#sqlError").textContent = error.message);
            toast(error.message, "error");
        }
    }
    
    editor?.addEventListener("input", paintHighlight);
    $("#runSql")?.addEventListener("click", () => run(editor.value));
    $("#clearSql")?.addEventListener("click", () => { editor.value = ""; paintHighlight(); toast("🧹 Cleared"); });
    $("#runGeneratedSql")?.addEventListener("click", () => run($("#generatedSql").value));
    paintHighlight();
    paintHistory();
}

function initAi() {
    $("#generateSql")?.addEventListener("click", async () => {
        const prompt = $("#aiPrompt").value.trim();
        if (!prompt) return toast("Enter a prompt first", "error");
        const steps = $$("#workflow span");
        steps.forEach((step) => step.classList.remove("active"));
        try {
            for (const step of steps.slice(0, 2)) {
                step.classList.add("active");
                await new Promise((resolve) => setTimeout(resolve, 220));
            }
            const data = await api("/api/ai/generate", { method: "POST", body: JSON.stringify({ prompt }) });
            $("#generatedSql").value = data.result.sql;
            $("#aiSource").textContent = data.result.source;
            $("#aiWarning").textContent = data.result.needs_confirmation ? "⚠️ Confirmation required" : data.result.notes;
            steps[2].classList.add("active");
            toast("✨ SQL generated");
        } catch (error) {
            toast(error.message, "error");
        }
    });
}

function initRelationships() {
    const canvas = $("#relationshipCanvas");
    if (!canvas) return;
    const world = $("#relationshipWorld");
    const svg = $("#relationshipLines");
    let scale = 1;
    let relData = [];
    
    async function load() {
        const data = await api("/api/relationships");
        relData = data.relationships;
        world.innerHTML = data.tables.map((table, index) => {
            const angle = (index / Math.max(data.tables.length, 1)) * Math.PI * 2;
            const x = 360 + Math.cos(angle) * 260;
            const y = 240 + Math.sin(angle) * 180;
            const related = data.relationships.filter((rel) => rel.TABLE_NAME === table || rel.REFERENCED_TABLE_NAME === table);
            return `<article class="relation-card" data-table="${table}" style="left:${x}px;top:${y}px">
                <h3>📊 ${table}</h3>
                <ul>${related.map((rel) => `<li>🔗 ${rel.COLUMN_NAME || rel.REFERENCED_COLUMN_NAME}</li>`).join("")}</ul>
            </article>`;
        }).join("");
        attachDrag();
        draw();
    }
    
    function center(card) {
        return { x: parseFloat(card.style.left) + card.offsetWidth / 2, y: parseFloat(card.style.top) + card.offsetHeight / 2 };
    }
    
    function draw() {
        svg.innerHTML = relData.map((rel) => {
            const from = $(`[data-table="${rel.TABLE_NAME}"]`, world);
            const to = $(`[data-table="${rel.REFERENCED_TABLE_NAME}"]`, world);
            if (!from || !to) return "";
            const a = center(from);
            const b = center(to);
            return `<line class="relationship-line" x1="${a.x * scale}" y1="${a.y * scale}" x2="${b.x * scale}" y2="${b.y * scale}"></line>`;
        }).join("");
    }
    
    function attachDrag() {
        let active = null;
        $$(".relation-card", world).forEach((card) => {
            card.addEventListener("pointerdown", (event) => {
                active = { card, dx: event.offsetX, dy: event.offsetY };
                card.setPointerCapture(event.pointerId);
                card.style.cursor = 'grabbing';
            });
            card.addEventListener("pointermove", (event) => {
                if (!active || active.card !== card) return;
                card.style.left = `${event.offsetX + card.offsetLeft - active.dx}px`;
                card.style.top = `${event.offsetY + card.offsetTop - active.dy}px`;
                draw();
            });
            card.addEventListener("pointerup", () => { 
                active = null;
                card.style.cursor = 'grab';
            });
        });
    }
    
    $("#zoomIn")?.addEventListener("click", () => { 
        scale = Math.min(scale + 0.1, 1.7); 
        world.style.transform = `scale(${scale})`; 
        draw();
        toast("🔍 Zoomed in");
    });
    $("#zoomOut")?.addEventListener("click", () => { 
        scale = Math.max(scale - 0.1, 0.5); 
        world.style.transform = `scale(${scale})`; 
        draw();
        toast("🔍 Zoomed out");
    });
    $("#autoArrange")?.addEventListener("click", () => load().then(() => toast("✨ Layout arranged")));
    load().catch((error) => toast(error.message, "error"));
}

// ============================================
// WORKFLOW PAGE INITIALIZATION
// ============================================
function initWorkflowPage() {
    const workflowPage = $("[data-workflow-page]");
    if (!workflowPage) return;
    
    // This is handled in the workflow.html template
    // The workflow page has its own JavaScript
    console.log('🐉 Workflow page loaded');
}

// ============================================
// INITIALIZATION
// ============================================
document.addEventListener("DOMContentLoaded", () => {
    // Dragon cursor first
    initDragonCursor();
    initDragonRealm();
    
    // Original functionality
    animateCounts();
    initTheme();
    initCursorGlow();
    initSettings();
    initDatabases();
    initTablePage();
    initSqlConsole();
    initAi();
    initRelationships();
    initWorkflowPage();
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        // Ctrl+K for search focus
        if (e.ctrlKey && e.key === 'k') {
            e.preventDefault();
            const search = $('input[type="search"]');
            if (search) search.focus();
        }
        // Escape to close modals
        if (e.key === 'Escape') {
            $$('dialog[open]').forEach(dialog => dialog.close());
        }
    });
    
    console.log('🐉 VDBMS Studio with Dragon Cursor loaded!');
});