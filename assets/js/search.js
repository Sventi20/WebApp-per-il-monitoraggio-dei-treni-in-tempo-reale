/**
 * TrackIT — search.js
 * Gestione ricerca stazione con autocomplete,
 * cronologia recenti (localStorage), ricerca per numero treno.
 */

const Search = (() => {

    const MAX_RECENT = 6;
    const STORAGE_KEY = 'trackit_recent_stations';

    let debounceTimer = null;
    let selectedStation = null;  // { nome, codice }
    let acItems = [];            // lista corrente autocomplete
    let acIndex = -1;            // indice keyboard nav

    // ── Elementi DOM ──────────────────────────────────────────
    const inputEl      = () => document.getElementById('inputStazione');
    const acListEl     = () => document.getElementById('autocompleteList');
    const clearBtnEl   = () => document.getElementById('btnClearStation');
    const selectedEl   = () => document.getElementById('selectedStation');
    const badgeNameEl  = () => document.getElementById('stationBadgeName');
    const badgeCodeEl  = () => document.getElementById('stationBadgeCode');
    const recentEl     = () => document.getElementById('recentStations');
    const recentListEl = () => document.getElementById('recentList');

    // ── Train search elements ─────────────────────────────────
    const trainPanelEl    = () => document.getElementById('trainSearchPanel');
    const inputTrainEl    = () => document.getElementById('inputTreno');
    const acTrainListEl   = () => document.getElementById('autocompleteTrainList');

    // ── Init ──────────────────────────────────────────────────
    function init() {
        const inp = inputEl();
        if (!inp) return;

        inp.addEventListener('input', onStationInput);
        inp.addEventListener('keydown', onStationKeydown);
        inp.addEventListener('blur', () => setTimeout(closeAC, 200));

        clearBtnEl()?.addEventListener('click', clearStation);

        // Train number search
        const tinp = inputTrainEl();
        if (tinp) {
            tinp.addEventListener('input', onTrainInput);
            tinp.addEventListener('keydown', onTrainKeydown);
            tinp.addEventListener('blur', () => setTimeout(closeTrainAC, 200));
        }

        loadRecents();
    }

    // ── Station Autocomplete ──────────────────────────────────
    async function onStationInput() {
        const val = inputEl().value.trim();
        clearBtnEl().style.display = val ? 'flex' : 'none';

        if (val.length < 2) { closeAC(); return; }

        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(async () => {
            try {
                const results = await API.autocompleteStazione(val);
                showAC(results);
            } catch (e) {
                console.warn('Autocomplete error:', e);
            }
        }, 280);
    }

    function showAC(items) {
        acItems = items;
        acIndex = -1;
        const list = acListEl();
        list.innerHTML = '';

        if (!items || items.length === 0) { closeAC(); return; }

        items.slice(0, 8).forEach((item, i) => {
            const li = document.createElement('li');
            li.className  = 'autocomplete-item';
            li.setAttribute('role', 'option');
            li.innerHTML  = `
                <span class="autocomplete-item-icon">🚉</span>
                <span class="autocomplete-item-name">${item.nome}</span>
                <span class="autocomplete-item-code">${item.codice}</span>
            `;
            li.addEventListener('mousedown', () => selectStation(item));
            list.appendChild(li);
        });

        list.classList.add('open');
    }

    function closeAC() {
        acListEl().classList.remove('open');
        acListEl().innerHTML = '';
        acItems = [];
        acIndex = -1;
    }

    function onStationKeydown(e) {
        const list = acListEl();
        const items = list.querySelectorAll('.autocomplete-item');
        if (!items.length) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            acIndex = Math.min(acIndex + 1, items.length - 1);
            highlightAC(items);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            acIndex = Math.max(acIndex - 1, 0);
            highlightAC(items);
        } else if (e.key === 'Enter' && acIndex >= 0) {
            e.preventDefault();
            selectStation(acItems[acIndex]);
        } else if (e.key === 'Escape') {
            closeAC();
        }
    }

    function highlightAC(items) {
        items.forEach((it, i) => it.classList.toggle('active', i === acIndex));
        if (acIndex >= 0) items[acIndex].scrollIntoView({ block: 'nearest' });
    }

    // ── Seleziona stazione ────────────────────────────────────
    function selectStation(station) {
        selectedStation = station;
        inputEl().value = station.nome;
        clearBtnEl().style.display = 'flex';
        closeAC();

        // Mostra badge
        badgeNameEl().textContent = station.nome;
        badgeCodeEl().textContent = `Codice: ${station.codice}`;
        selectedEl().style.display = 'block';

        // Salva nelle recenti
        addRecent(station);

        // Carica meteo stazione
        loadStationWeather(station.codice);

        // Notifica il controller principale
        window.TrackIT && TrackIT.onStationSelected(station);
    }

    function clearStation() {
        selectedStation = null;
        inputEl().value = '';
        clearBtnEl().style.display = 'none';
        selectedEl().style.display = 'none';
        closeAC();
        window.TrackIT && TrackIT.onStationCleared();
    }

    // ── Meteo stazione ────────────────────────────────────────
    async function loadStationWeather(codice) {
        const el = document.getElementById('stationWeather');
        if (!el) return;
        try {
            const data = await API.meteo(codice);
            if (data && data.descMeteo) {
                el.innerHTML = `${getWeatherEmoji(data.idMeteo)} ${data.descMeteo}<br>${data.temperatura || ''}°C`;
            }
        } catch (e) { el.innerHTML = ''; }
    }

    function getWeatherEmoji(id) {
        const map = { 1:'☀️', 2:'⛅', 3:'☁️', 4:'🌧️', 5:'❄️', 6:'⛈️', 7:'🌫️' };
        return map[id] || '🌡️';
    }

    // ── Recenti (localStorage) ────────────────────────────────
    function getRecents() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        } catch { return []; }
    }

    function saveRecents(list) {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch {}
    }

    function addRecent(station) {
        let recents = getRecents().filter(r => r.codice !== station.codice);
        recents.unshift(station);
        recents = recents.slice(0, MAX_RECENT);
        saveRecents(recents);
        renderRecents(recents);
    }

    function loadRecents() {
        const recents = getRecents();
        renderRecents(recents);
    }

    function renderRecents(recents) {
        const container = recentEl();
        const list = recentListEl();
        if (!recents.length) { container.style.display = 'none'; return; }

        container.style.display = 'block';
        list.innerHTML = recents.map(s =>
            `<button class="recent-chip" data-codice="${s.codice}" data-nome="${s.nome}">${s.nome}</button>`
        ).join('');

        list.querySelectorAll('.recent-chip').forEach(btn => {
            btn.addEventListener('click', () => {
                selectStation({ nome: btn.dataset.nome, codice: btn.dataset.codice });
                inputEl().value = btn.dataset.nome;
            });
        });
    }

    // ── Train Number Autocomplete ─────────────────────────────
    async function onTrainInput() {
        const val = inputTrainEl().value.trim();
        if (val.length < 1) { closeTrainAC(); return; }
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(async () => {
            try {
                const results = await API.cercaTreno(val);
                showTrainAC(results);
            } catch (e) { console.warn(e); }
        }, 350);
    }

    function showTrainAC(items) {
        const list = acTrainListEl();
        list.innerHTML = '';
        if (!items || !items.length) { closeTrainAC(); return; }

        items.slice(0, 6).forEach(item => {
            const li = document.createElement('li');
            li.className = 'autocomplete-item';
            li.innerHTML = `
                <span class="autocomplete-item-icon">🚆</span>
                <span class="autocomplete-item-name">${item.label}</span>
            `;
            li.addEventListener('mousedown', () => {
                closeTrainAC();
                inputTrainEl().value = item.num_treno;
                window.TrackIT && TrackIT.loadTrainDetail(item.cod_origine, item.num_treno, item.timestamp);
            });
            list.appendChild(li);
        });
        list.classList.add('open');
    }

    function closeTrainAC() {
        const list = acTrainListEl();
        if (list) { list.classList.remove('open'); list.innerHTML = ''; }
    }

    function onTrainKeydown(e) {
        if (e.key === 'Enter') {
            const val = inputTrainEl().value.trim();
            if (val) window.TrackIT && TrackIT.searchTrainByNumber(val);
        }
    }

    // ── Toggle Train search panel ─────────────────────────────
    function showTrainPanel() {
        trainPanelEl() && (trainPanelEl().style.display = 'block');
    }
    function hideTrainPanel() {
        trainPanelEl() && (trainPanelEl().style.display = 'none');
    }

    return {
        init,
        selectStation,
        clearStation,
        showTrainPanel,
        hideTrainPanel,
        getSelected: () => selectedStation
    };
})();
