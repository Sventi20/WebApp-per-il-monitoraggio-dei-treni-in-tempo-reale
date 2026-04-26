/**
 * TrackIT — train.js
 * Gestione pannello dettaglio treno e percorso sulla mappa.
 */

const TrainDetail = (() => {

    // ── DOM refs ──────────────────────────────────────────────
    const panelEl      = () => document.getElementById('trainDetailPanel');
    const closeBtnEl   = () => document.getElementById('btnCloseDetail');
    const catEl        = () => document.getElementById('detailCategoria');
    const numEl        = () => document.getElementById('detailNumero');
    const origEl       = () => document.getElementById('detailOrigine');
    const destEl       = () => document.getElementById('detailDestinazione');
    const delayBadgeEl = () => document.getElementById('detailDelayBadge');
    const ritardoEl    = () => document.getElementById('detailRitardo');
    const statoEl      = () => document.getElementById('detailStato');
    const ultiStEl     = () => document.getElementById('detailUltimaStazione');
    const aggiornEl    = () => document.getElementById('detailAggiornamento');
    const progressEl   = () => document.getElementById('progressFill');
    const stopsEl      = () => document.getElementById('stopsList');

    // ── Init ──────────────────────────────────────────────────
    function init() {
        closeBtnEl()?.addEventListener('click', close);
        document.getElementById('btnCloseRoute')?.addEventListener('click', () => {
            close();
            MapManager.clearRoute();
            MapManager.hideRouteOverlay();
        });
    }

    // ── Carica dettaglio treno ────────────────────────────────
    async function load(codOrigine, numTreno, dataPartenza) {
        open();
        showLoading();

        try {
            const data = await API.andamentoTreno(codOrigine, numTreno, dataPartenza);

            if (!data || data.error) {
                showError('Dettagli treno non disponibili.');
                return;
            }

            render(data);
        } catch (e) {
            console.error('Errore dettaglio treno:', e);
            showError('Errore nel caricamento dei dettagli.');
        }
    }

    // ── Render dati treno ─────────────────────────────────────
    function render(d) {
        const ritardo = d.ritardo ?? 0;

        catEl().textContent  = d.categoria    || '';
        numEl().textContent  = d.numeroTreno  || '—';
        origEl().textContent = d.origine      || '—';
        destEl().textContent = d.destinazione || '—';

        // Badge ritardo
        renderDelayBadge(ritardo, d.nonPartito);

        // Status bar
        statoEl().textContent   = d.nonPartito ? '🚫 Soppresso' : (ritardo > 0 ? `⚠ Ritardo ${ritardo} min` : '✅ In orario');
        ultiStEl().textContent  = d.stazioneUltimoRilevamento || '—';
        aggiornEl().textContent = d.oraUltimoRilevamento
            ? formatTime(d.oraUltimoRilevamento)
            : '—';

        // Progress bar
        const fermate = d.fermate || [];
        const passate = fermate.filter(f => f.actualFermataType === 1).length;
        const perc    = fermate.length > 0 ? Math.round((passate / fermate.length) * 100) : 0;
        progressEl().style.width = perc + '%';

        // Lista fermate
        renderStops(fermate);

        MapManager.showRouteOverlay(d.numeroTreno, `${d.origine} → ${d.destinazione}`, ritardo);
        
        // Avvia il caricamento delle coordinate in background
        fetchAndDrawRoute(fermate, ritardo);

        // Disegna sulla mappa
        const coords = fermate.map(f => ({ ...f, passata: f.actualFermataType === 1, corrente: f.actualFermataType === 2 }));
        MapManager.drawRoute(coords, ritardo);
        MapManager.showRouteOverlay(d.numeroTreno, `${d.origine} → ${d.destinazione}`, ritardo);
    }
    
    /**
     * Recupera le coordinate (lat, lon) per ogni fermata e disegna il percorso
     */
    async function fetchAndDrawRoute(fermate, ritardo) {
        // Esegue le chiamate API in parallelo per non far aspettare l'utente
        const promises = fermate.map(async (f) => {
            if (!f.id) return null; // f.id è il codice della stazione (es. S01700)
            
            try {
                const detail = await API.dettaglioStazione(f.id);
                if (detail && detail.lat && detail.lon) {
                    return {
                        ...f,
                        lat: detail.lat,
                        lon: detail.lon,
                        passata: f.actualFermataType === 1,
                        corrente: f.actualFermataType === 2
                    };
                }
            } catch (e) {
                return null; // Ignora gli errori delle singole stazioni
            }
            return null;
        });

        // Aspetta che tutte le stazioni abbiano risposto
        const results = await Promise.all(promises);
        
        // Rimuovi eventuali stazioni di cui non abbiamo trovato le coordinate
        const coords = results.filter(r => r !== null);
        
        // Se abbiamo almeno due punti, ordina a Leaflet di disegnare la linea
        if (coords.length > 1) {
            MapManager.drawRoute(coords, ritardo);
        }
    }

    function renderDelayBadge(ritardo, soppresso) {
        const badge = delayBadgeEl();
        const span  = ritardoEl();

        badge.className = 'train-delay-badge';

        if (soppresso) {
            span.textContent = 'Soppresso';
            badge.style.background = 'rgba(139,145,168,0.15)';
            badge.style.color = '#8b91a8';
        } else if (ritardo <= 0) {
            span.textContent = 'In orario';
            badge.style.background = 'rgba(34,209,126,0.15)';
            badge.style.color = '#22d17e';
        } else if (ritardo < 15) {
            span.textContent = `+${ritardo} min`;
            badge.style.background = 'rgba(245,200,66,0.15)';
            badge.style.color = '#f5c842';
        } else {
            span.textContent = `+${ritardo} min`;
            badge.style.background = 'rgba(232,69,69,0.15)';
            badge.style.color = '#e84545';
        }
    }

    function renderStops(fermate) {
        const ul = stopsEl();
        ul.innerHTML = '';

        fermate.forEach((f, i) => {
            const passed  = f.actualFermataType === 1;
            const current = f.actualFermataType === 2;

            const li = document.createElement('li');
            li.className = `stop-item${passed ? ' passed' : ''}${current ? ' current' : ''}`;
            li.style.animationDelay = `${i * 20}ms`;

            const arrivoP = f.programmataArrivo ? formatTime(f.programmataArrivo) : '';
            const partenzaP = f.programmataPart  ? formatTime(f.programmataPart)  : '';
            const arrivoA = f.arrivoReale        ? formatTime(f.arrivoReale)       : '';
            const partenzaA = f.partenzaReale    ? formatTime(f.partenzaReale)     : '';
            const ritardoF = f.ritardoArrivo || f.ritardoPartenza || 0;

            li.innerHTML = `
                <div class="stop-dot"></div>
                <div class="stop-info">
                    <div class="stop-name">${f.stazione || '—'}</div>
                    <div class="stop-times">
                        ${arrivoP ? `<span>arr. ${arrivoP}</span>` : ''}
                        ${arrivoA && arrivoA !== arrivoP
                            ? `<span class="stop-time-delayed">${arrivoA}</span>` : ''}
                        ${partenzaP ? `<span>part. ${partenzaP}</span>` : ''}
                        ${ritardoF > 0 ? `<span class="stop-delay-badge">+${ritardoF}'</span>` : ''}
                    </div>
                </div>
            `;
            ul.appendChild(li);
        });

        if (fermate.length === 0) {
            ul.innerHTML = '<li style="padding:12px;color:var(--text-muted);font-size:0.8rem;">Fermate non disponibili</li>';
        }
    }

    function formatTime(ms) {
        if (!ms) return '';
        const d = new Date(ms);
        return d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    }

    // ── UI states ─────────────────────────────────────────────
    function open() {
        panelEl()?.classList.add('open');
        document.querySelector('.app-layout')?.classList.add('with-detail');
    }

    function close() {
        panelEl()?.classList.remove('open');
        document.querySelector('.app-layout')?.classList.remove('with-detail');
        MapManager.hideRouteOverlay();
    }

    function showLoading() {
        stopsEl().innerHTML = `
            <div style="padding:32px;text-align:center">
                <div class="loader-track"><div class="loader-train">🚄</div></div>
                <p style="font-size:0.78rem;color:var(--text-muted);margin-top:8px">Caricamento percorso...</p>
            </div>
        `;
        numEl().textContent = '…';
        catEl().textContent = '';
    }

    function showError(msg) {
        stopsEl().innerHTML = `<li style="padding:16px;color:var(--red);font-size:0.82rem">⚠ ${msg}</li>`;
    }

    return { init, load, close };
})();
