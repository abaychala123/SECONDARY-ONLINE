
/* =========================================================
   app.js
   Shared helpers, navigation, layout and CRUD engine
   ========================================================= */

const App = {

    // ================================================
    // DOM HELPERS
    // ================================================

    $: (s, r = document) => r.querySelector(s),

    $$: (s, r = document) => [...r.querySelectorAll(s)],

    // ================================================
    // HTML SECURITY
    // ================================================

    esc(s) {

        return String(s ?? '').replace(/[&<>"']/g, c => ({

            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'

        }[c]));

    },

    // ================================================
    // DATE FORMAT
    // ================================================

    fmtDate(d) {

        if (!d) return '—';

        const dt = new Date(
            String(d).length === 10 ? d + 'T00:00:00' : d
        );

        return dt.toLocaleDateString(undefined, {

            year: 'numeric',

            month: 'short',

            day: 'numeric'

        });

    },

    hhmm: t => (t ? String(t).slice(0, 5) : ''),

    today() {

        const d = new Date();

        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    },

    isStaff: p => !!p && ['admin', 'teacher'].includes(p.role),

    // ================================================
    // NOTIFICATION
    // ================================================

    toast(msg, type = 'ok') {

        let box = document.getElementById('toasts');

        if (!box) {

            box = document.createElement('div');

            box.id = 'toasts';

            document.body.appendChild(box);

        }

        const t = document.createElement('div');

        t.className = 'toast ' + type;

        t.textContent = msg;

        box.appendChild(t);

        setTimeout(() => t.remove(), 3500);

    },

    // ================================================
    // MODAL
    // ================================================

    modal(title, html, { wide = false } = {}) {

        const o = document.createElement('div');

        o.className = 'modal-overlay';

        o.innerHTML = `

            <div class="modal ${wide ? 'wide' : ''}">

                <div class="modal-head">

                    <h3>${App.esc(title)}</h3>

                    <button class="x" aria-label="Close">×</button>

                </div>

                <div class="modal-body">

                    ${html}

                </div>

            </div>

        `;

        document.body.appendChild(o);

        const close = () => o.remove();

        o.querySelector('.x').onclick = close;

        o.addEventListener('mousedown', e => {

            if (e.target === o) close();

        });

        return {

            el: o.querySelector('.modal-body'),

            close

        };

    },

    // ================================================
    // SIDEBAR NAVIGATION
    // ================================================

    NAV: [

        {
            href: 'dashboard.html',
            label: 'Dashboard',
            icon: '🏠'
        },

        {
            href: 'admin-dashboard.html',
            label: 'Admin Dashboard',
            icon: '👨‍💼',
            roles: ['admin']
        },

        {
            href: 'teacher-dashboard.html',
            label: 'Teacher Dashboard',
            icon: '👩‍🏫',
            roles: ['admin', 'teacher']
        },

        {
            href: 'student-dashboard.html',
            label: 'Student Dashboard',
            icon: '🎓',
            roles: ['admin', 'student']
        },

        {
            href: 'parent-dashboard.html',
            label: 'Parent Dashboard',
            icon: '👪',
            roles: ['admin', 'parent']
        },

        {
            href: 'users.html',
            label: 'Users & Roles',
            icon: '🔑',
            roles: ['admin']
        },

        {
            href: 'students.html',
            label: 'Students',
            icon: '🎓',
            roles: ['admin', 'teacher']
        },

        {
            href: 'teachers.html',
            label: 'Teachers',
            icon: '👩‍🏫',
            roles: ['admin', 'teacher']
        },

        {
            href: 'parents.html',
            label: 'Parents',
            icon: '👪',
            roles: ['admin', 'teacher']
        },

        {
            href: 'classes.html',
            label: 'Classes',
            icon: '🏫'
        },

        {
            href: 'subjects.html',
            label: 'Subjects',
            icon: '📚'
        },

        {
            href: 'timetable.html',
            label: 'Timetable',
            icon: '🗓️'
        },

        {
            href: 'lessons.html',
            label: 'Lessons',
            icon: '📝'
        },

        {
            href: 'materials.html',
            label: 'Learning Materials',
            icon: '📁'
        },

        {
            href: 'upload-materials.html',
            label: 'Upload Materials',
            icon: '📤',
            roles: ['admin', 'teacher']
        },

        {
            href: 'assignments.html',
            label: 'Assignments',
            icon: '✅'
        },

        {
            href: 'quizzes.html',
            label: 'Manage Quizzes',
            icon: '❓',
            roles: ['admin', 'teacher']
        },

        {
            href: 'upload-quiz.html',
            label: 'Upload Quiz',
            icon: '📝',
            roles: ['admin', 'teacher']
        },

        {
            href: 'take-quiz.html',
            label: 'Take Quiz',
            icon: '🧠',
            roles: ['admin', 'teacher', 'student']
        },

        {
            href: 'quiz-results.html',
            label: 'Quiz Results',
            icon: '📊',
            roles: ['admin', 'teacher', 'student']
        },

        {
            href: 'attendance.html',
            label: 'Attendance',
            icon: '📋'
        },

        {
            href: 'results.html',
            label: 'Academic Results',
            icon: '📊'
        },

        {
            href: 'announcements.html',
            label: 'Announcements',
            icon: '📢'
        },

        {
            href: 'messages.html',
            label: 'Messages',
            icon: '💬'
        },

        {
            href: 'library.html',
            label: 'Library',
            icon: '📖'
        },

        {
            href: 'finance.html',
            label: 'Finance',
            icon: '💰',
            roles: ['admin', 'teacher']
        }

    ],

    // ================================================
    // START APPLICATION
    // ================================================

    async start(title) {

        try {

            const p = await Auth.guard();

            if (!p) return null;

            App.mount(title, p);

            return p;

        } catch (error) {

            console.error(error);

            App.toast(error.message || 'Unable to start application.', 'err');

            return null;

        }

    },

    // ================================================
    // BUILD APPLICATION LAYOUT
    // ================================================

    mount(title, p) {

        const content = document.getElementById('content');

        if (!content) {

            console.error('Missing #content element.');

            return;

        }

        const here =
            location.pathname.split('/').pop() || 'index.html';

        const links = App.NAV

            .filter(n => {

                const allowed = Auth.ACCESS[n.href];

                return allowed && allowed.includes(p.role);

            })

            .map(n => `

                <a href="${n.href}"
                   class="${n.href === here ? 'active' : ''}">

                    <span>${n.icon}</span>

                    ${App.esc(n.label)}

                </a>

            `).join('');

        const layout = document.createElement('div');

        layout.className = 'layout';

        layout.innerHTML = `

            <aside class="sidebar">

                <div class="brand">

                    🏫 School MS

                </div>

                <nav>

                    ${links}

                </nav>

            </aside>

            <div class="main">

                <header class="topbar">

                    <button class="menu-btn"
                            id="menu"
                            aria-label="Menu">

                        ☰

                    </button>

                    <span class="topbar-title">

                        ${App.esc(title)}

                    </span>

                    <div class="user">

                        <span>

                            ${App.esc(p.full_name || p.email)}

                        </span>

                        ${p.realRole === 'admin'

                            ? `

                                <label style="display:flex;align-items:center;gap:6px;font-size:.8rem;color:var(--muted)">

                                    View as

                                    <select id="viewAs"
                                            style="width:auto;padding:5px 8px">

                                        ${ALL.map(r => `

                                            <option value="${r}"
                                                ${r === p.role ? 'selected' : ''}>

                                                ${r[0].toUpperCase() + r.slice(1)}

                                            </option>

                                        `).join('')}

                                    </select>

                                </label>

                            `

                            : `

                                <span class="badge">

                                    ${App.esc(p.role)}

                                </span>

                            `

                        }

                        <button class="btn btn-ghost" id="logout">

                            Logout

                        </button>

                    </div>

                </header>

                <div class="content-slot"></div>

            </div>

        `;

        // Prevent duplicate application shells
        const old = document.querySelector('.layout');

        if (old) old.remove();

        document.body.prepend(layout);

        layout.querySelector('.content-slot').appendChild(content);

        // Logout
        layout.querySelector('#logout').onclick = async () => {

            try {

                await Auth.logout();

            } catch (e) {

                App.toast(e.message, 'err');

            }

        };

        // Admin portal switching
        const va = layout.querySelector('#viewAs');

        if (va) {

            va.onchange = () => {

                try {

                    if (va.value === 'admin') {

                        sessionStorage.removeItem('viewAs');

                    } else {

                        sessionStorage.setItem('viewAs', va.value);

                    }

                } catch (e) {

                    console.error(e);

                }

                location.href = 'dashboard.html';

            };

        }

        // Mobile navigation
        layout.querySelector('#menu').onclick = () => {

            layout.classList.toggle('open');

        };

        document.title = `${title} · School MS`;

    }

};


// =========================================================
// REUSABLE CRUD PAGE ENGINE
// =========================================================

async function crudPage(cfg) {

    const p = await App.start(cfg.title);

    if (!p) return;

    const { esc } = App;

    const canWrite =
        (cfg.writeRoles || ['admin', 'teacher']).includes(p.role);

    const content = App.$('#content');

    if (!content) return;

    content.innerHTML = `

        <div class="page-head">

            <div>

                <h1>${esc(cfg.title)}</h1>

                ${cfg.subtitle
                    ? `<p class="muted">${esc(cfg.subtitle)}</p>`
                    : ''
                }

            </div>

            <div class="actions">

                <input id="q"
                       class="search"
                       placeholder="Search…">

                ${canWrite
                    ? '<button id="add" class="btn">+ Add</button>'
                    : ''
                }

            </div>

        </div>

        ${cfg.extraView ? `

            <div class="tabs">

                <button class="tab active" data-v="table">Table</button>

                <button class="tab" data-v="extra">

                    ${esc(cfg.extraView.label)}

                </button>

            </div>

        ` : ''}

        <div id="summary"></div>

        <div class="card" id="view-table">

            <div class="table-wrap">

                <table>

                    <thead>

                        <tr>

                            ${cfg.columns.map(c => `<th>${esc(c.label)}</th>`).join('')}

                            <th class="right"></th>

                        </tr>

                    </thead>

                    <tbody id="rows">

                        <tr>

                            <td colspan="${cfg.columns.length + 1}" class="empty">

                                Loading…

                            </td>

                        </tr>

                    </tbody>

                </table>

            </div>

        </div>

        <div id="view-extra" class="hidden"></div>

    `;

    // Load foreign key options
    for (const f of cfg.fields || []) {

        if (!f.lookup) continue;

        const { data, error } = await db

            .from(f.lookup.table)

            .select('*')

            .order(f.lookup.order || 'created_at');

        if (error) {

            App.toast(error.message, 'err');

            continue;

        }

        f.type = 'select';

        f.options = (data || []).map(r => ({

            value: r.id,

            label: f.lookup.label

                ? f.lookup.label(r)

                : (r.full_name || r.name || r.title)

        }));

    }

    let rows = [];

    const tbody = App.$('#rows');

    // ================================================
    // TABLE CELLS
    // ================================================

    const cell = (c, r) => {

        return c.render

            ? c.render(r)

            : (c.date

                ? App.fmtDate(r[c.key])

                : esc(r[c.key] ?? '—'));

    };

    // ================================================
    // ROW ACTIONS
    // ================================================

    function actionsHtml(r) {

        const btns = [];

        (cfg.rowActions || []).forEach((a, i) => {

            if (a.staff && !App.isStaff(p)) return;

            btns.push(`

                <button class="btn btn-sm btn-ghost"
                        data-a="${i}"
                        data-id="${esc(r.id)}">

                    ${esc(a.label)}

                </button>

            `);

        });

        if (canWrite) {

            btns.push(`

                <button class="btn btn-sm btn-ghost"
                        data-a="edit"
                        data-id="${esc(r.id)}">

                    Edit

                </button>

                <button class="btn btn-sm btn-danger"
                        data-a="del"
                        data-id="${esc(r.id)}">

                    Delete

                </button>

            `);

        }

        return btns.join(' ');

    }

    // ================================================
    // RENDER TABLE
    // ================================================

    function render() {

        const term = App.$('#q').value.trim().toLowerCase();

        const list = term

            ? rows.filter(r =>
                JSON.stringify(r).toLowerCase().includes(term)
            )

            : rows;

        tbody.innerHTML = list.length

            ? list.map(r => `

                <tr>

                    ${cfg.columns.map(c => `<td>${cell(c, r)}</td>`).join('')}

                    <td class="right nowrap">

                        ${actionsHtml(r)}

                    </td>

                </tr>

            `).join('')

            : `

                <tr>

                    <td colspan="${cfg.columns.length + 1}" class="empty">

                        No records found.

                    </td>

                </tr>

            `;

        if (cfg.renderSummary) {

            App.$('#summary').innerHTML = cfg.renderSummary(rows);

        }

        if (cfg.extraView) {

            App.$('#view-extra').innerHTML = cfg.extraView.render(rows);

        }

    }

    // ================================================
    // LOAD DATABASE RECORDS
    // ================================================

    async function load() {

        let q = db.from(cfg.table).select(cfg.select || '*');

        q = cfg.order

            ? q.order(cfg.order.col, {
                ascending: cfg.order.asc !== false
            })

            : q.order('created_at', {
                ascending: false
            });

        const { data, error } = await q;

        if (error) {

            App.toast(error.message, 'err');

            tbody.innerHTML = `

                <tr>

                    <td colspan="${cfg.columns.length + 1}" class="empty">

                        ${esc(error.message)}

                    </td>

                </tr>

            `;

            return;

        }

        rows = data || [];

        render();

    }

    // ================================================
    // FORM FIELDS
    // ================================================

    function fieldHtml(f, val) {

        let v = val ?? f.default ?? '';

        if (f.type === 'time') {

            v = App.hhmm(v);

        }

        const req = f.required ? 'required' : '';

        let input;

        if (f.type === 'select') {

            const opts = (f.options || []).map(o =>

                typeof o === 'string'

                    ? { value: o, label: o }

                    : o

            );

            input = `

                <select name="${f.name}" ${req}>

                    <option value="">— Select —</option>

                    ${opts.map(o => `

                        <option value="${esc(o.value)}"
                            ${String(o.value) === String(v) ? 'selected' : ''}>

                            ${esc(o.label)}

                        </option>

                    `).join('')}

                </select>

            `;

        } else if (f.type === 'textarea') {

            input = `

                <textarea name="${f.name}"
                          rows="4"
                          ${req}>${esc(v)}</textarea>

            `;

        } else {

            input = `

                <input type="${f.type || 'text'}"
                       name="${f.name}"
                       value="${esc(v)}"
                       ${f.type === 'number' ? 'step="any"' : ''}
                       ${req}>

            `;

        }

        return `

            <label class="field ${f.full || f.type === 'textarea' ? 'full' : ''}">

                <span>

                    ${esc(f.label)}${f.required ? ' *' : ''}

                </span>

                ${input}

            </label>

        `;

    }

    // ================================================
    // ADD / EDIT FORM
    // ================================================

    function openForm(rec) {

        const m = App.modal(

            rec ? `Edit ${cfg.title}` : `Add ${cfg.title}`,

            `

                <form id="f" class="form-grid">

                    ${cfg.fields.map(f =>
                        fieldHtml(f, rec ? rec[f.name] : undefined)
                    ).join('')}

                    <div class="form-actions full">

                        <button type="button"
                                class="btn btn-ghost"
                                id="cancel">

                            Cancel

                        </button>

                        <button class="btn" id="save">

                            Save

                        </button>

                    </div>

                </form>

            `

        );

        App.$('#cancel', m.el).onclick = m.close;

        App.$('#f', m.el).onsubmit = async e => {

            e.preventDefault();

            const fd = new FormData(e.target);

            const vals = {};

            for (const f of cfg.fields) {

                let v = fd.get(f.name);

                if (v === '' || v === null) {

                    v = null;

                } else if (f.type === 'number') {

                    v = Number(v);

                }

                vals[f.name] = v;

            }

            if (cfg.beforeSave) {

                cfg.beforeSave(vals, rec);

            }

            const btn = App.$('#save', m.el);

            btn.disabled = true;

            const res = rec

                ? await db.from(cfg.table)
                    .update(vals)
                    .eq('id', rec.id)

                : await db.from(cfg.table)
                    .insert(vals);

            btn.disabled = false;

            if (res.error) {

                return App.toast(res.error.message, 'err');

            }

            App.toast('Saved successfully');

            m.close();

            load();

        };

    }

    // ================================================
    // TABLE BUTTON EVENTS
    // ================================================

    tbody.addEventListener('click', async e => {

        const b = e.target.closest('button[data-a]');

        if (!b) return;

        const r = rows.find(x => x.id === b.dataset.id);

        if (!r) return;

        if (b.dataset.a === 'edit') {

            return openForm(r);

        }

        if (b.dataset.a === 'del') {

            if (!confirm('Delete this record? This cannot be undone.')) {

                return;

            }

            const { error } = await db

                .from(cfg.table)

                .delete()

                .eq('id', r.id);

            if (error) {

                return App.toast(error.message, 'err');

            }

            App.toast('Deleted successfully');

            return load();

        }

        const action = cfg.rowActions?.[Number(b.dataset.a)];

        if (action?.run) {

            action.run(r, load);

        }

    });

    // ================================================
    // SEARCH
    // ================================================

    App.$('#q').addEventListener('input', render);

    if (canWrite) {

        App.$('#add').onclick = () => openForm(null);

    }

    // ================================================
    // EXTRA VIEW
    // ================================================

    if (cfg.extraView) {

        App.$$('.tab').forEach(t => {

            t.onclick = () => {

                App.$$('.tab').forEach(x =>
                    x.classList.toggle('active', x === t)
                );

                App.$('#view-table').classList.toggle(
                    'hidden',
                    t.dataset.v !== 'table'
                );

                App.$('#view-extra').classList.toggle(
                    'hidden',
                    t.dataset.v !== 'extra'
                );

            };

        });

    }

    await load();

}
