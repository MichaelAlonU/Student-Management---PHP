/**
 * app.js — application orchestrator
 *
 * Depends on: API (api.js)  ·  UI (components.js)
 * Runs once DOMContentLoaded fires.
 */

(() => {

    // ── cached DOM refs ──────────────────────────────
    const searchInput   = document.getElementById('searchInput');
    const filterStatus  = document.getElementById('filterStatus');
    const filterCourse  = document.getElementById('filterCourse');
    const sortSelect    = document.getElementById('sortBy');

    const modalBackdrop = document.getElementById('modalBackdrop');
    const modalTitle    = document.getElementById('modalTitle');
    const form          = document.getElementById('studentForm');
    const btnSubmit     = document.getElementById('btnSubmit');
    const btnLabel      = btnSubmit.querySelector('.btn__label');
    const btnSpinner    = btnSubmit.querySelector('.btn__spinner');

    // form fields
    const F = {
        id:         document.getElementById('fieldId'),
        first:      document.getElementById('fieldFirst'),
        last:       document.getElementById('fieldLast'),
        email:      document.getElementById('fieldEmail'),
        phone:      document.getElementById('fieldPhone'),
        dob:        document.getElementById('fieldDob'),
        course:     document.getElementById('fieldCourse'),
        status:     document.getElementById('fieldStatus'),
        enrollment: document.getElementById('fieldEnrollment'),
        grade:      document.getElementById('fieldGrade'),
        photoInput: document.getElementById('photoInput'),
        avatarPreview: document.getElementById('avatarPreview'),
    };

    // ── state ────────────────────────────────────────
    let isEditing = false;           // false = create mode
    let photoBase64 = null;          // pending base-64 image string (or null)

    // ── BOOT ─────────────────────────────────────────
    document.addEventListener('DOMContentLoaded', async () => {
        wireEvents();
        await refresh();             // first load: stats + students
    });

    // ── DATA FETCHING ────────────────────────────────

    /** pull stats + student list; update every piece of UI */
    async function refresh() {
        UI.showSkeleton();

        try {
            // stats (also seeds the course filter)
            const stats = await API.stats();
            UI.renderStats(stats);
            UI.populateCourseFilter(stats.top_courses);

            // student list
            const [orderBy, orderDir] = (sortSelect.value || 'created_at|DESC').split('|');
            const payload = await API.list({
                search:    searchInput.value,
                status:    filterStatus.value,
                course:    filterCourse.value,
                order_by:  orderBy,
                order_dir: orderDir
            });

            const students = payload.students || [];
            if (students.length === 0) {
                UI.showEmpty();
            } else {
                UI.showGrid(students.map((s, i) => UI.studentCard(s, i)).join(''));
            }
        } catch (err) {
            UI.showEmpty();
            UI.toast(err.message || 'Failed to load data', 'error');
        }
    }

    // ── EVENT WIRING ─────────────────────────────────

    function wireEvents() {
        // search — debounced 350 ms
        let searchTimer;
        searchInput.addEventListener('input', () => {
            clearTimeout(searchTimer);
            searchTimer = setTimeout(refresh, 350);
        });

        // filters & sort — instant
        filterStatus.addEventListener('change', refresh);
        filterCourse.addEventListener('change', refresh);
        sortSelect.addEventListener('change', refresh);

        // open ADD modal
        document.getElementById('btnOpenAdd').addEventListener('click', () => openModal(null));

        // close modal — backdrop click or × button
        modalBackdrop.addEventListener('click', (e) => {
            if (e.target === modalBackdrop) closeModal();
        });
        document.getElementById('modalClose').addEventListener('click', closeModal);
        document.getElementById('modalCancel').addEventListener('click', closeModal);

        // form submit (create OR update)
        form.addEventListener('submit', handleSubmit);

        // photo file input preview
        F.photoInput.addEventListener('change', handlePhotoChange);

        // card grid — delegated click for Edit / Delete buttons
        document.getElementById('studentGrid').addEventListener('click', handleCardClick);

        // theme toggle
        document.getElementById('btnTheme').addEventListener('click', toggleTheme);
    }

    // ── MODAL HELPERS ────────────────────────────────

    function openModal(student) {
        isEditing      = !!student;
        photoBase64    = null;

        modalTitle.textContent = isEditing ? 'Edit Student' : 'Add Student';
        btnLabel.textContent   = isEditing ? 'Save Changes' : 'Add Student';

        if (isEditing) {
            F.id.value         = student.id;
            F.first.value      = student.first_name  || '';
            F.last.value       = student.last_name   || '';
            F.email.value      = student.email       || '';
            F.phone.value      = student.phone       || '';
            F.dob.value        = student.date_of_birth || '';
            F.course.value     = student.course      || '';
            F.status.value     = student.status      || 'active';
            F.enrollment.value = student.enrollment_date || '';
            F.grade.value      = student.grade != null ? student.grade : '';

            // show existing photo or initials
            if (student.photo) {
                F.avatarPreview.innerHTML = `<img src="${UI.esc(student.photo)}" alt="">`;
            } else {
                showInitialsPreview(student.first_name, student.last_name);
            }
        } else {
            form.reset();
            F.id.value = '';
            showInitialsPreview('', '');
        }

        modalBackdrop.removeAttribute('hidden');
    }

    function closeModal() {
        modalBackdrop.setAttribute('hidden', '');
        photoBase64 = null;
    }

    function showInitialsPreview(first, last) {
        const init = ((first || '')[0] || '') + ((last || '')[0] || '') || '?';
        F.avatarPreview.innerHTML =
            `<span class="avatar-init" style="font-family:'Fraunces',serif;font-size:1.4rem;font-weight:700;color:var(--gold)">${UI.esc(init.toUpperCase())}</span>`;
    }

    // update initials live while the user types in the name fields
    F.first.addEventListener('input', () => { if (!photoBase64) showInitialsPreview(F.first.value, F.last.value); });
    F.last.addEventListener('input',  () => { if (!photoBase64) showInitialsPreview(F.first.value, F.last.value); });

    // ── PHOTO PREVIEW ────────────────────────────────

    function handlePhotoChange(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (ev) => {
            photoBase64 = ev.target.result;                   // data-URI
            F.avatarPreview.innerHTML = `<img src="${photoBase64}" alt="preview">`;
        };
        reader.readAsDataURL(file);
    }

    // ── FORM SUBMIT ──────────────────────────────────

    async function handleSubmit(e) {
        e.preventDefault();
        if (!form.checkValidity()) { form.reportValidity(); return; }

        // disable / show spinner
        btnSubmit.disabled = true;
        btnLabel.classList.add('hidden');
        btnSpinner.classList.add('visible');

        try {
            const payload = {
                first_name:      F.first.value.trim(),
                last_name:       F.last.value.trim(),
                email:           F.email.value.trim(),
                phone:           F.phone.value.trim() || null,
                date_of_birth:   F.dob.value          || null,
                course:          F.course.value.trim(),
                status:          F.status.value,
                enrollment_date: F.enrollment.value   || null,
                grade:           F.grade.value !== '' ? parseFloat(F.grade.value) : null,
            };

            // attach photo only if user picked a new one
            if (photoBase64) payload.photo = photoBase64;

            if (isEditing) {
                await API.update(F.id.value, payload);
                UI.toast('Student updated successfully', 'success');
            } else {
                await API.create(payload);
                UI.toast('Student added successfully', 'success');
            }

            closeModal();
            await refresh();

        } catch (err) {
            UI.toast(err.message || 'Something went wrong', 'error');
        } finally {
            btnSubmit.disabled = false;
            btnLabel.classList.remove('hidden');
            btnSpinner.classList.remove('visible');
        }
    }

    // ── CARD ACTIONS (delegated) ─────────────────────

    async function handleCardClick(e) {
        // walk up to the actual button
        const btn = e.target.closest('[data-action]');
        if (!btn) return;

        const action = btn.dataset.action;
        const id     = btn.dataset.id;

        if (action === 'edit')   return handleEdit(id);
        if (action === 'delete') return handleDelete(id);
    }

    async function handleEdit(id) {
        try {
            const student = await API.get(id);
            openModal(student);
        } catch (err) {
            UI.toast('Could not load student', 'error');
        }
    }

    async function handleDelete(id) {
        if (!confirm('Delete this student? This cannot be undone.')) return;
        try {
            await API.remove(id);
            UI.toast('Student deleted', 'warning');
            await refresh();
        } catch (err) {
            UI.toast(err.message || 'Delete failed', 'error');
        }
    }

    // ── THEME TOGGLE ─────────────────────────────────

    function toggleTheme() {
        const html  = document.documentElement;
        const isDark = html.getAttribute('data-theme') === 'dark';
        const next  = isDark ? 'light' : 'dark';
        html.setAttribute('data-theme', next);
        document.querySelector('.theme-icon').textContent = next === 'dark' ? '🌙' : '☀️';
        localStorage.setItem('sms-theme', next);
    }

    // restore saved theme on page load (runs synchronously before first paint)
    (() => {
        const saved = localStorage.getItem('sms-theme');
        if (saved) {
            document.documentElement.setAttribute('data-theme', saved);
            document.querySelector('.theme-icon').textContent = saved === 'dark' ? '🌙' : '☀️';
        }
    })();

})();
