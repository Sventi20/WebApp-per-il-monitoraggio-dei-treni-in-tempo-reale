/**
 * TrackIT — map.js
 * Gestione della mappa Leaflet:
 * inizializzazione, layer, marker, percorsi.
 */

const MapManager = (() => {

    let map = null;
    let currentLayer = null;
    let routeLayer  = null;    // polyline percorso attivo
    let stationMarker = null;  // marker stazione selezionata
    const trainMarkers = [];   // marker treni presenti

    // ── Layer Tile definitons ─────────────────────────────────
    const TILE_LAYERS = {
        osm: {
            url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
            opts: { attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', maxZoom: 19 }
        },
        satellite: {
            url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
            opts: { attribution: '© Esri', maxZoom: 19 }
        },
        topo: {
            url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
            opts: { attribution: '© OpenTopoMap', maxZoom: 17 }
        }
    };

    // ── Init mappa ────────────────────────────────────────────
    function init() {
        map = L.map('map', {
            center:  [41.9, 12.5],   // Centro Italia
            zoom:    6,
            zoomControl: true,
        });

        // Sposta i controlli zoom in basso a destra (evita conflitto con overlay)
        map.zoomControl.setPosition('bottomright');

        // Layer OSM di default
        setLayer('osm');

        // Click su mappa: chiude il pannello dettaglio
        map.on('click', () => {
            window.TrackIT && TrackIT.closeTrainDetail();
        });

        // Toggle layer buttons
        document.querySelectorAll('.layer-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.layer-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                setLayer(btn.dataset.layer);
            });
        });

        return map;
    }

    function setLayer(name) {
        if (currentLayer) map.removeLayer(currentLayer);
        const cfg = TILE_LAYERS[name] || TILE_LAYERS.osm;
        currentLayer = L.tileLayer(cfg.url, cfg.opts).addTo(map);
    }

    // ── Crea icona HTML personalizzata ────────────────────────
    function createTrainIcon(stato) {
        let cls = 'on-time';
        if (stato === 'cancelled') cls = 'cancelled';
        else if (stato === 'very-late') cls = 'delayed';
        else if (stato === 'late') cls = 'delayed';

        return L.divIcon({
            className: '',
            html: `<div class="custom-marker ${cls}">🚄</div>`,
            iconSize: [32, 32],
            iconAnchor: [16, 16],
            popupAnchor: [0, -18]
        });
    }

    function createStationIcon() {
        return L.divIcon({
            className: '',
            html: `<div class="station-marker">S</div>`,
            iconSize: [28, 28],
            iconAnchor: [14, 14],
            popupAnchor: [0, -16]
        });
    }

    // ── Posiziona marker stazione ─────────────────────────────
    function setStationMarker(lat, lon, nome) {
        if (stationMarker) map.removeLayer(stationMarker);
        stationMarker = L.marker([lat, lon], { icon: createStationIcon() })
            .addTo(map)
            .bindPopup(`<div class="train-popup"><strong>${nome}</strong></div>`);
        map.setView([lat, lon], 12, { animate: true });
    }

    // ── Aggiungi marker treno con popup ───────────────────────
    // ── Aggiungi marker treno con popup ───────────────────────
    function addTrainMarker(lat, lon, info, onDetailClick) {
        if (!lat || !lon) return null;

        const stato = getStato(info.ritardo);
        const icon  = createTrainIcon(stato);

        const ritardoHtml = buildDelayHtml(info.ritardo, stato);
        const popupHtml = `
            <div class="train-popup">
                <div class="train-popup-header">
                    <span class="train-popup-num">${info.numeroTreno || '—'}</span>
                    <span class="train-popup-cat">${info.categoria || ''}</span>
                </div>
                <div class="train-popup-body">
                    <strong>→ ${info.destinazione || '—'}</strong><br>
                    Ritardo: ${ritardoHtml}<br>
                    Ultima pos.: ${info.stazioneUltimoRilevamento || '—'}
                </div>
                <button class="popup-action-btn" onclick="TrackIT.loadTrainDetail('${info.codOrigine}','${info.numeroTreno}','${info.dataPartenzaTreno}')">
                    📋 Dettaglio percorso
                </button>
            </div>
        `;

        const marker = L.marker([lat, lon], { icon })
            .addTo(map)
            .bindPopup(popupHtml, { maxWidth: 240 });

        // AGGIUNGI QUESTO BLOCCO: Apertura diretta al click
        marker.on('click', () => {
            if (info.codOrigine && info.numeroTreno) {
                // Se la funzione onDetailClick è stata passata, usala. Altrimenti usa l'API globale.
                if (onDetailClick && typeof onDetailClick === 'function') {
                    onDetailClick(info.codOrigine, info.numeroTreno, info.dataPartenzaTreno);
                } else if (window.TrackIT && typeof window.TrackIT.loadTrainDetail === 'function') {
                    window.TrackIT.loadTrainDetail(info.codOrigine, info.numeroTreno, info.dataPartenzaTreno);
                }
            }
        });

        trainMarkers.push(marker);
        return marker;
    }

    function getStato(ritardo) {
        if (ritardo === null || ritardo === undefined) return 'on-time';
        if (ritardo < 0) return 'on-time';
        if (ritardo < 5)  return 'on-time';
        if (ritardo < 15) return 'late';
        return 'very-late';
    }

    function buildDelayHtml(ritardo, stato) {
        if (ritardo === null || ritardo === undefined || ritardo <= 0) {
            return `<span class="popup-delay ok">In orario</span>`;
        }
        const cls = stato === 'very-late' ? 'very-late' : 'late';
        return `<span class="popup-delay ${cls}">+${ritardo} min</span>`;
    }

    // ── Disegna percorso treno sulla mappa ────────────────────
    function drawRoute(fermate, ritardo) {
        clearRoute();

        const coords = fermate
            .filter(f => f.lat && f.lon)
            .map(f => [f.lat, f.lon]);

        if (coords.length < 2) return;

        const stato  = getStato(ritardo);
        const colors = { 'on-time': '#22d17e', 'late': '#f5c842', 'very-late': '#e84545' };
        const color  = colors[stato] || '#22d17e';

        routeLayer = L.polyline(coords, {
            color,
            weight: 4,
            opacity: 0.8,
            dashArray: ritardo > 15 ? '8, 4' : null,
            lineJoin: 'round'
        }).addTo(map);

        // Aggiungi marker fermata
        fermate.forEach(f => {
            if (!f.lat || !f.lon) return;
            const c = f.passata ? '#8b91a8' : (f.corrente ? '#f05a28' : '#e8eaf0');
            L.circleMarker([f.lat, f.lon], {
                radius: f.corrente ? 7 : 5,
                color: c,
                fillColor: c,
                fillOpacity: 1,
                weight: 2
            })
            .addTo(map)
            .bindPopup(`<div class="train-popup"><strong>${f.stazione}</strong><br><span style="font-size:0.75rem;color:#8b91a8">${f.orario || ''}</span></div>`);

            trainMarkers.push({ remove: () => map.removeLayer(this) }); // for cleanup
        });

        // Centra la mappa sul percorso
        map.fitBounds(routeLayer.getBounds(), { padding: [40, 40] });
    }

    function clearRoute() {
        if (routeLayer) { map.removeLayer(routeLayer); routeLayer = null; }
    }

    function clearTrainMarkers() {
        trainMarkers.forEach(m => { try { map.removeLayer(m); } catch(e) {} });
        trainMarkers.length = 0;
    }

    // ── Aggiorna info overlay percorso ────────────────────────
    function showRouteOverlay(num, desc, ritardo) {
        const el = document.getElementById('mapRouteInfo');
        if (!el) return;
        document.getElementById('routeTrainNum').textContent  = num  || '—';
        document.getElementById('routeTrainDesc').textContent = desc || '—';
        const delayEl = document.getElementById('routeDelay');
        if (ritardo > 0) {
            delayEl.textContent = `+${ritardo} min`;
            delayEl.style.background = ritardo >= 15 ? 'rgba(232,69,69,0.15)' : 'rgba(245,200,66,0.15)';
            delayEl.style.color      = ritardo >= 15 ? '#e84545' : '#f5c842';
        } else {
            delayEl.textContent = 'In orario';
            delayEl.style.background = 'rgba(34,209,126,0.15)';
            delayEl.style.color = '#22d17e';
        }
        el.style.display = 'flex';
    }

    function hideRouteOverlay() {
        const el = document.getElementById('mapRouteInfo');
        if (el) el.style.display = 'none';
    }

    function getMap() { return map; }

    return {
        init,
        setLayer,
        setStationMarker,
        addTrainMarker,
        drawRoute,
        clearRoute,
        clearTrainMarkers,
        showRouteOverlay,
        hideRouteOverlay,
        getStato,
        getMap
    };
})();
