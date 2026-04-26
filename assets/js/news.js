/**
 * TrackIT — news.js
 * Gestione modale notizie circolazione.
 */

const News = (() => {

    let loaded = false;

    const modalEl   = () => document.getElementById('newsModal');
    const listEl    = () => document.getElementById('newsList');
    const loadingEl = () => document.getElementById('newsLoading');

    function init() {
        document.getElementById('btnCloseNews')?.addEventListener('click', close);
        modalEl()?.addEventListener('click', e => {
            if (e.target === modalEl()) close();
        });
    }

    async function open() {
        modalEl().style.display = 'flex';
        document.body.style.overflow = 'hidden';

        if (!loaded) {
            await loadNews();
            loaded = true;
        }
    }

    function close() {
        modalEl().style.display = 'none';
        document.body.style.overflow = '';
    }

    async function loadNews() {
        loadingEl().style.display = 'block';
        listEl().innerHTML = '';

        try {
            const data = await API.news();
            renderNews(data);
        } catch (e) {
            listEl().innerHTML = `<li style="color:var(--text-muted);font-size:0.82rem">Notizie non disponibili al momento.</li>`;
        } finally {
            loadingEl().style.display = 'none';
        }
    }

    function renderNews(items) {
        if (!items || items.length === 0) {
            listEl().innerHTML = `<li style="color:var(--text-muted);font-size:0.82rem;padding:8px 0">Nessuna notizia disponibile.</li>`;
            return;
        }

        listEl().innerHTML = '';
        items.slice(0, 20).forEach((item, i) => {
            const li = document.createElement('li');
            li.className = 'news-item';
            li.style.animationDelay = `${i * 40}ms`;

            const title = item.titolo || item.title || 'Notizia';
            const body  = item.testo  || item.text  || item.descrizione || '';
            const date  = item.dataInizio ? formatDate(item.dataInizio) : '';

            li.innerHTML = `
                <div class="news-item-title">${escapeHtml(title)}</div>
                ${body ? `<div class="news-item-body">${escapeHtml(body).substring(0, 200)}${body.length > 200 ? '…' : ''}</div>` : ''}
                ${date ? `<div class="news-item-date">📅 ${date}</div>` : ''}
            `;
            listEl().appendChild(li);
        });
    }

    function formatDate(ms) {
        try {
            return new Date(ms).toLocaleDateString('it-IT', {
                day: '2-digit', month: 'short', year: 'numeric'
            });
        } catch { return ''; }
    }

    function escapeHtml(str) {
        const d = document.createElement('div');
        d.textContent = str;
        return d.innerHTML;
    }

    return { init, open, close };
})();
