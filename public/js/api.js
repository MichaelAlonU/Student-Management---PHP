/**
 * api.js — all HTTP ↔ server communication
 * 
 * Every public method returns the useful payload directly
 * (never the raw Response).  On failure it throws an Error
 * whose .message is the server's human-readable string.
 */

const API = (() => {
    const BASE = '../api/students.php';

    /** shared fetch wrapper */
    async function req(url, opts = {}) {
        const res = await fetch(url, {
            headers: { 'Content-Type': 'application/json' },
            ...opts
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.message || 'Request failed');
        return json;                       // { success, message, data }
    }

    return {
        /* ── READ ── */

        /** fetch paginated + filtered list  →  { students, total, pages } */
        async list(params = {}) {
            const qs = new URLSearchParams();
            for (const [k, v] of Object.entries(params)) {
                if (v !== '' && v != null) qs.append(k, v);
            }
            const sep = qs.toString() ? '?' + qs : '';
            return (await req(BASE + sep)).data;   // { students:[…], total, … }
        },

        /** fetch one student by id  →  student object */
        async get(id) {
            return (await req(`${BASE}?id=${id}`)).data;
        },

        /** fetch dashboard stats  →  { total, by_status, avg_grade, top_courses } */
        async stats() {
            return (await req(`${BASE}?stats=1`)).data;
        },

        /* ── WRITE ── */

        /** create  →  { id } */
        async create(payload) {
            return (await req(BASE, { method: 'POST', body: JSON.stringify(payload) })).data;
        },

        /** update  →  { success:true } */
        async update(id, payload) {
            return await req(`${BASE}?id=${id}`, { method: 'PUT', body: JSON.stringify(payload) });
        },

        /** delete  →  { success:true } */
        async remove(id) {
            return await req(`${BASE}?id=${id}`, { method: 'DELETE' });
        }
    };
})();
