/**
 * TrackIT — departures.js
 * Gestione lista partenze/arrivi e rendering treni.
 */

const Departures = (() => {

    let currentMode    = 'partenze'; // 'partenze' | 'arrivi'
    let currentStation = null;
    let refreshTimer   = null;
    const REFRESH_MS   = 60_000;     // auto-refresh ogni minuto
    let delayThreshold = 5;          // soglia ritardo notifica

    // ── DOM refs ──────────────────────────────────────────────
    const listEl      = () => document.getElementById('trainList');
    const loadingEl   = () => document.getElementById('departuresLoading');
    const emptyEl     = () => document.getElementById('departuresEmpty');
    const countEl     = () => document.getElementById('departuresCount');
    const titleEl     = () => document.getElementById('departuresTitle');
    const refreshBtnEl = () => document.getElementById('btnRefreshDep');
    const thresholdEl  = () => document.getElementById('delayThreshold');

    // ── Init ──────────────────────────────────────────────────
    function init() {
        refreshBtnEl()?.addEventListener('click', () => load(currentStation));
        thresholdEl()?.addEventListener('change', e => {
            delayThreshold = parseInt(e.target.value) || 5;
        });
    }

    // ── Carica partenze o arrivi ──────────────────────────────
    async function load(station, mode = currentMode) {
        currentStation = station;
        currentMode    = mode;

        if (!station) { showEmpty(); return; }

        titleEl().textContent = mode === 'partenze' ? 'Partenze' : 'Arrivi';
        showLoading();
        stopAutoRefresh();

        try {
            let data;
            if (mode === 'partenze') {
                data = await API.partenze(station.codice);
            } else {
                data = await API.arrivi(station.codice);
            }
            renderList(data || []);
            startAutoRefresh(station, mode);
        } catch (e) {
            console.error('Errore caricamento:', e);
            showEmpty('Errore nel caricamento. Riprova.');
        }
    }

    // ── Rendering lista treni ─────────────────────────────────
    function renderList(trains) {
        const list = listEl();
        list.innerHTML = '';

        // PROTEZIONE: Se i dati non sono un array, c'è stato un errore lato API
        if (!Array.isArray(trains)) {
            console.warn('Dati invalidi ricevuti da ViaggiaTreno:', trains);
            showEmpty('Errore nei dati di Trenitalia. Riprova tra poco.');
            hideLoading();
            return;
        }

        if (!trains || trains.length === 0) {
            showEmpty('Nessun treno trovato per questa stazione.');
            countEl().textContent = '0';
            return;
        }
        if (!trains || trains.length === 0) {
            showEmpty('Nessun treno trovato per questa stazione.');
            countEl().textContent = '0';
            return;
        }

        hideLoading();
        emptyEl().style.display = 'none';
        countEl().textContent = trains.length;

        trains.forEach((t, idx) => {
            const item = buildTrainItem(t, idx);
            list.appendChild(item);
        });

        // Aggiungi marker sulla mappa per i treni con coordinate
        MapManager.clearTrainMarkers();
        trains.forEach(t => {
            if (t.hasOwnProperty('lat') && t.hasOwnProperty('lon') && t.lat && t.lon) {
                MapManager.addTrainMarker(t.lat, t.lon, {
                    numeroTreno: t.numeroTreno,
                    categoria:   t.categoria,
                    destinazione: t.destinazione,
                    ritardo:      t.ritardo,
                    codOrigine:   t.codOrigine,
                    dataPartenzaTreno: t.dataPartenzaTreno,
                    stazioneUltimoRilevamento: t.stazioneUltimoRilevamento
                });
            }
        });
    }

    function buildTrainItem(t, idx) {
        const ritardo = t.ritardo ?? 0;
        const stato   = getStatoClass(ritardo, t.inStazione, t.nonPartito);
        const orario  = formatTime(t.orarioPartenza || t.orarioArrivo);
        const dest    = t.destinazione || t.origine || '—';
        const num     = t.numeroTreno   || '—';
        const cat     = t.categoria     || '';

        const hasAlert = ritardo >= delayThreshold && ritardo > 0;

        const li = document.createElement('li');
        li.className  = `train-item ${stato}`;
        li.setAttribute('role', 'listitem');
        li.setAttribute('data-num', num);
        li.style.animationDelay = `${idx * 30}ms`;

        li.innerHTML = `
            <div class="train-item-header">
                <span class="train-item-num">${num}</span>
                ${cat ? `<span class="train-item-cat">${cat}</span>` : ''}
                <span class="train-item-time">${orario}</span>
            </div>
            <div class="train-item-destination">${stato === 'cancelled' ? '🚫 ' : '→ '}${dest}</div>
            <div class="train-item-footer">
                ${buildDelayBadge(ritardo, stato)}
                ${hasAlert ? `<span class="delay-alert">⚠ RITARDO</span>` : ''}
                ${t.binario ? `<span class="platform-badge">Bin. ${t.binario}</span>` : ''}
            </div>
        `;

        li.addEventListener('click', () => {
            if (t.codOrigine && t.numeroTreno) {
                window.TrackIT && TrackIT.loadTrainDetail(
                    t.codOrigine,
                    t.numeroTreno,
                    t.dataPartenzaTreno
                );
            }
        });

        return li;
    }

    function buildDelayBadge(ritardo, stato) {
        if (stato === 'cancelled') {
            return `<span class="delay-badge cancelled">Soppresso</span>`;
        }
        if (ritardo > 0) {
            const cls = ritardo >= 15 ? 'very-late' : 'late';
            return `<span class="delay-badge ${cls}">+${ritardo} min</span>`;
        }
        return `<span class="delay-badge ok">In orario</span>`;
    }

    function getStatoClass(ritardo, inStazione, nonPartito) {
        if (nonPartito) return 'cancelled';
        if (ritardo >= 15) return 'very-late';
        if (ritardo >= 5)  return 'delayed';
        return '';
    }

    function formatTime(ms) {
        if (!ms) return '—';
        const d = new Date(ms);
        return d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    }

    // ── UI states ─────────────────────────────────────────────
    function showLoading() {
        loadingEl().style.display = 'block';
        listEl().innerHTML = '';
        // Skeleton
        for (let i = 0; i < 5; i++) {
            const sk = document.createElement('div');
            sk.className = 'skeleton skeleton-train';
            listEl().appendChild(sk);
        }
        emptyEl().style.display = 'none';
    }

    function hideLoading() {
        loadingEl().style.display = 'none';
    }

    function showEmpty(msg) {
        hideLoading();
        listEl().innerHTML = '';
        emptyEl().style.display = 'flex';
        const p = emptyEl().querySelector('p');
        if (p) p.textContent = msg || 'Seleziona una stazione per vedere partenze e arrivi';
        countEl().textContent = '0';
    }

    // ── Auto-refresh ──────────────────────────────────────────
    function startAutoRefresh(station, mode) {
        refreshTimer = setInterval(() => load(station, mode), REFRESH_MS);
    }

    function stopAutoRefresh() {
        clearInterval(refreshTimer);
        refreshTimer = null;
    }

    return {
        init,
        load,
        stopAutoRefresh,
        setMode: (m) => { currentMode = m; },
        getMode: () => currentMode
    };
})();
