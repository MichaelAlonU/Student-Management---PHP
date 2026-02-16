/**
 * components.js — reusable UI building-blocks
 *
 * Nothing here talks to the API.  It receives plain data
 * and produces DOM strings or mutates the DOM directly.
 */

const UI = (() => {

    // ── helpers ──────────────────────────────────────

    /** two-letter initials from first + last name */
    function initials(first, last) {
        return ((first || '')[0] || '') + ((last || '')[0] || '');
    }

    /** pick a GPA bar CSS class  (low / mid / high) */
    function gpaClass(gpa) {
        if (gpa == null) return 'gpa-bar-fill--mid';
        if (gpa < 2)    return 'gpa-bar-fill--low';
        if (gpa < 3)    return 'gpa-bar-fill--mid';
        return 'gpa-bar-fill--high';
    }

    /** percentage width for the GPA bar (0-4 scale) */
    function gpaPercent(gpa) {
        return gpa != null ? Math.min((gpa / 4) * 100, 100) : 0;
    }

    /** escape plain text for safe insertion into HTML */
    function esc(str) {
        const d = document.createElement('div');
        d.textContent = str ?? '';
        return d.innerHTML;
    }

    /** format a date string like  "Feb 3, 2026" */
    function fmtDate(iso) {
        if (!iso) return '—';
        return new Date(iso + 'T00:00:00').toLocaleDateString('en-US', {
            year: 'numeric', month: 'short', day: 'numeric'
        });
    }

    // ── STUDENT CARD ─────────────────────────────────

    /**
     * Returns an <article> HTML string for one student.
     * @param {object} s   – student row from the API
     * @param {number} idx – card index (used for stagger delay)
     */
    function studentCard(s, idx) {
        const delay = (idx * 0.045).toFixed(3);          // stagger
        const status = s.status || 'active';
        const gpa    = s.grade != null ? Number(s.grade).toFixed(2) : null;

        // avatar: real photo or initials fallback
        const avatarInner = s.photo
            ? `<img src="${esc(s.photo)}" alt="${esc(s.first_name)}">`
            : `<span class="avatar-init">${esc(initials(s.first_name, s.last_name))}</span>`;

        return `
        <article class="s-card" data-id="${s.id}" style="animation-delay:${delay}s">
            <div class="s-card__top">
                <div class="s-card__avatar">${avatarInner}</div>
                <div class="s-card__info">
                    <span class="s-card__name">${esc(s.first_name)} ${esc(s.last_name)}</span>
                    <span class="s-card__course">${esc(s.course)}</span>
                </div>
                <span class="badge badge--${status}">${esc(status)}</span>
            </div>

            <div class="s-card__body">
                <div class="s-card__row">
                    <span class="s-card__row-label">Email</span>
                    <span class="s-card__row-value" style="font-size:.8rem;max-width:55%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(s.email)}</span>
                </div>
                ${s.phone ? `
                <div class="s-card__row">
                    <span class="s-card__row-label">Phone</span>
                    <span class="s-card__row-value">${esc(s.phone)}</span>
                </div>` : ''}
                <div class="s-card__row">
                    <span class="s-card__row-label">Enrolled</span>
                    <span class="s-card__row-value">${fmtDate(s.enrollment_date)}</span>
                </div>

                <!-- GPA bar -->
                <div class="gpa-bar-wrap">
                    <div class="s-card__row">
                        <span class="s-card__row-label">GPA</span>
                        <span class="s-card__row-value">${gpa ?? '—'} <span style="color:var(--text-muted);font-weight:400">/&nbsp;4.00</span></span>
                    </div>
                    <div class="gpa-bar-track">
                        <div class="gpa-bar-fill ${gpaClass(s.grade)}" style="width:${gpaPercent(s.grade)}%"></div>
                    </div>
                </div>
            </div>

            <footer class="s-card__footer">
                <button class="btn btn--ghost" data-action="edit" data-id="${s.id}">✏️ Edit</button>
                <button class="btn btn--danger" data-action="delete" data-id="${s.id}">🗑️ Delete</button>
            </footer>
        </article>`;
    }

    // ── SKELETON / EMPTY / GRID toggling ─────────────

    function showSkeleton() {
        document.getElementById('skeletonGrid').removeAttribute('hidden');
        document.getElementById('emptyState').setAttribute('hidden', '');
        document.getElementById('studentGrid').setAttribute('hidden', '');
    }

    function showEmpty() {
        document.getElementById('skeletonGrid').setAttribute('hidden', '');
        document.getElementById('emptyState').removeAttribute('hidden');
        document.getElementById('studentGrid').setAttribute('hidden', '');
    }

    function showGrid(html) {
        document.getElementById('skeletonGrid').setAttribute('hidden', '');
        document.getElementById('emptyState').setAttribute('hidden', '');
        const grid = document.getElementById('studentGrid');
        grid.removeAttribute('hidden');
        grid.innerHTML = html;
    }

    // ── STATS RIBBON ─────────────────────────────────

    /**
     * Write numbers into the four stat cards.
     * @param {object} stats   – API stats payload
     */
    function renderStats(stats) {
        const set = (key, val) => {
            const el = document.querySelector(`.stats__card[data-stat="${key}"] .stats__value`);
            if (el) el.textContent = val;
        };

        set('total', stats.total ?? '—');
        set('avg_grade', stats.avg_grade != null ? stats.avg_grade.toFixed(2) : '—');

        // build a quick map from by_status array
        const map = {};
        (stats.by_status || []).forEach(row => { map[row.status] = row.count; });
        set('active',    map.active    ?? 0);
        set('graduated', map.graduated ?? 0);
    }

    // ── COURSE FILTER POPULATION ─────────────────────

    /**
     * Fill the course <select> from stats.top_courses
     * and preserve current selection.
     */
    function populateCourseFilter(courses) {
        const sel = document.getElementById('filterCourse');
        
        // saving the users value before we overwrite the options
        const previousSelection = sel.value;

        // keep the first "All Courses" option & rebuild the html
        sel.innerHTML = '<option value="">All Courses</option>' +
            (courses || []).map(c =>
                `<option value="${esc(c.course)}">${esc(c.course)}</option>`
            ).join('');
        // returting the users previous selection if it exists in the new options
        if (previousSelection) {
            sel.value = previousSelection;
        }
    }
    // ── TOAST ────────────────────────────────────────

    /**
     * Show a toast notification.
     * @param {string} message
     * @param {'success'|'error'|'warning'} type
     */
    function toast(message, type = 'success') {
        const root = document.getElementById('toastRoot');
        const icons = { success: '✅', error: '❌', warning: '⚠️' };

        const node = document.createElement('div');
        node.className = `toast toast--${type}`;
        node.innerHTML = `<span class="toast__icon">${icons[type] || '💬'}</span><span class="toast__text">${esc(message)}</span>`;
        root.appendChild(node);

        // auto-dismiss after 3 s
        setTimeout(() => {
            node.classList.add('leaving');
            node.addEventListener('transitionend', () => node.remove(), { once: true });
            // safety fallback
            setTimeout(() => node.remove(), 600);
        }, 3000);
    }

    // ── PUBLIC API ───────────────────────────────────
    return {
        studentCard,
        showSkeleton,
        showEmpty,
        showGrid,
        renderStats,
        populateCourseFilter,
        toast,
        esc                  // exported so app.js can use it in the modal
    };
})();
