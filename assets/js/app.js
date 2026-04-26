/**
 * TrackIT — app.js
 * Controller principale: inizializza i moduli,
 * gestisce la navigazione tra i pannelli e gli eventi globali.
 */

const TrackIT = (() => {

    // ── Init ──────────────────────────────────────────────────
    function init() {
        // Inizializza moduli
        MapManager.init();
        Search.init();
        Departures.init();
        TrainDetail.init();
        News.init();

        // Collega i bottoni header
        setupHeaderNav();

        // Statistiche treni
        loadStatistiche();
        setInterval(loadStatistiche, 120_000); // ogni 2 min

        // Footer: aggiorna ora
        updateLastUpdate();
        setInterval(updateLastUpdate, 60_000);

        // Tema salvato
        const savedTheme = localStorage.getItem('trackit_theme') || 'dark';
        document.body.dataset.theme = savedTheme;
        updateThemeBtn(savedTheme);

        // Keyboard shortcuts
        document.addEventListener('keydown', onKeydown);

        console.log('TrackIT avviato ✓');
    }

    // ── Header Navigation ─────────────────────────────────────
    function setupHeaderNav() {
        const btnPartenze   = document.getElementById('btnPartenze');
        const btnArrivi     = document.getElementById('btnArrivi');
        const btnCercaTreno = document.getElementById('btnCercaTreno');
        const btnNews       = document.getElementById('btnNews');
        const btnTheme      = document.getElementById('btnTheme');
        const btnRefresh    = document.getElementById('btnRefresh');

        const allNav = [btnPartenze, btnArrivi, btnCercaTreno];

        btnPartenze?.addEventListener('click', () => {
            setActiveNav(btnPartenze, allNav);
            Search.hideTrainPanel();
            const station = Search.getSelected();
            Departures.load(station, 'partenze');
        });

        btnArrivi?.addEventListener('click', () => {
            setActiveNav(btnArrivi, allNav);
            Search.hideTrainPanel();
            const station = Search.getSelected();
            Departures.load(station, 'arrivi');
        });

        btnCercaTreno?.addEventListener('click', () => {
            setActiveNav(btnCercaTreno, allNav);
            Search.showTrainPanel();
        });

        btnNews?.addEventListener('click', () => {
            News.open();
        });

        btnTheme?.addEventListener('click', toggleTheme);

        btnRefresh?.addEventListener('click', () => {
            const station = Search.getSelected();
            if (station) Departures.load(station, Departures.getMode());
            loadStatistiche();
        });
    }

    function setActiveNav(active, all) {
        all.forEach(b => b?.classList.remove('active'));
        active?.classList.add('active');
    }

    // ── Callbacks da Search ───────────────────────────────────

    /**
     * Chiamato quando l'utente seleziona una stazione.
     */
    function onStationSelected(station) {
        // Carica partenze (modalità attuale)
        const mode = Departures.getMode();
        Departures.load(station, mode);

        // Centra mappa (usiamo coordinate di default per l'Italia se non ci sono)
        // Trenitalia non restituisce lat/lon per le stazioni nell'autocomplete,
        // ma possiamo tentare con dettaglioStazione
        loadStationOnMap(station);
    }

    function onStationCleared() {
        Departures.load(null);
        MapManager.clearTrainMarkers();
    }

    async function loadStationOnMap(station) {
        try {
            const detail = await API.dettaglioStazione(station.codice);
            if (detail && detail.lat && detail.lon) {
                MapManager.setStationMarker(detail.lat, detail.lon, station.nome);
            }
        } catch (e) {
            // Ignora: la mappa rimane ferma
        }
    }

    // ── Train Detail ──────────────────────────────────────────

    /**
     * Carica il dettaglio di un treno.
     * Chiamato da popup mappa e lista partenze.
     */
    async function loadTrainDetail(codOrigine, numTreno, dataPartenza) {
        await TrainDetail.load(codOrigine, numTreno, dataPartenza);
    }

    function closeTrainDetail() {
        TrainDetail.close();
    }

    /**
     * Cerca un treno per numero (dall'input diretto).
     */
    async function searchTrainByNumber(num) {
        try {
            const results = await API.cercaTreno(num);
            if (results && results.length > 0) {
                const first = results[0];
                await loadTrainDetail(first.cod_origine, first.num_treno, first.timestamp);
            } else {
                alert('Nessun treno trovato con questo numero.');
            }
        } catch (e) {
            console.error(e);
        }
    }

    // ── Statistiche ───────────────────────────────────────────
    async function loadStatistiche() {
        try {
            const data = await API.statistiche();
            const el = document.getElementById('treniCircolanti');
            if (el && data.treni_circolanti) {
                el.textContent = data.treni_circolanti.toLocaleString('it-IT');
            }
        } catch (e) {
            // Silenzioso
        }
    }

    // ── Tema ──────────────────────────────────────────────────
    function toggleTheme() {
        const current = document.body.dataset.theme;
        const next    = current === 'dark' ? 'light' : 'dark';
        document.body.dataset.theme = next;
        localStorage.setItem('trackit_theme', next);
        updateThemeBtn(next);
    }

    function updateThemeBtn(theme) {
        const btn = document.getElementById('btnTheme');
        if (btn) btn.textContent = theme === 'dark' ? '☀' : '🌙';
    }

    // ── Footer ────────────────────────────────────────────────
    function updateLastUpdate() {
        const el = document.getElementById('lastUpdate');
        if (el) {
            el.textContent = 'Aggiornato: ' + new Date().toLocaleTimeString('it-IT', {
                hour: '2-digit', minute: '2-digit'
            });
        }
    }

    // ── Keyboard shortcuts ────────────────────────────────────
    function onKeydown(e) {
        // ESC chiude modal o pannello
        if (e.key === 'Escape') {
            News.close();
            TrainDetail.close();
        }
        // Ctrl+K focus sulla ricerca
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            document.getElementById('inputStazione')?.focus();
        }
    }

    // ── Public API ────────────────────────────────────────────
    return {
        init,
        onStationSelected,
        onStationCleared,
        loadTrainDetail,
        closeTrainDetail,
        searchTrainByNumber
    };

})();

window.TrackIT = TrackIT;

// ── Bootstrap ─────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => TrackIT.init());
