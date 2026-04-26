<?php // partials/search-panel.php ?>
<div class="panel search-panel">
    <div class="panel-header">
        <h2 class="panel-title">Cerca Stazione</h2>
    </div>

    <div class="search-box">
        <div class="input-wrapper">
            <span class="input-icon">📍</span>
            <input
                type="text"
                id="inputStazione"
                class="search-input"
                placeholder="Es. Milano Centrale..."
                autocomplete="off"
                spellcheck="false"
            />
            <button class="clear-btn" id="btnClearStation" title="Cancella" style="display:none">✕</button>
        </div>
        <ul class="autocomplete-list" id="autocompleteList" role="listbox" aria-label="Suggerimenti stazioni"></ul>
    </div>

    <!-- Stazione selezionata -->
    <div class="selected-station" id="selectedStation" style="display:none">
        <div class="station-badge">
            <span class="station-badge-icon">🚉</span>
            <div class="station-badge-info">
                <span class="station-badge-name" id="stationBadgeName">—</span>
                <span class="station-badge-code" id="stationBadgeCode">—</span>
            </div>
            <div class="station-weather" id="stationWeather"></div>
        </div>
    </div>

    <!-- Ultime stazioni visitate -->
    <div class="recent-stations" id="recentStations" style="display:none">
        <p class="recent-label">Recenti</p>
        <div class="recent-list" id="recentList"></div>
    </div>

    <!-- Cerca per numero treno (pannello alternativo) -->
    <div class="train-search-panel" id="trainSearchPanel" style="display:none">
        <div class="panel-header">
            <h2 class="panel-title">Cerca Treno</h2>
        </div>
        <div class="search-box">
            <div class="input-wrapper">
                <span class="input-icon">🚆</span>
                <input
                    type="text"
                    id="inputTreno"
                    class="search-input"
                    placeholder="Es. 9631..."
                    autocomplete="off"
                    inputmode="numeric"
                />
            </div>
            <ul class="autocomplete-list" id="autocompleteTrainList" role="listbox"></ul>
        </div>
        <div class="delay-threshold">
            <label for="delayThreshold">⚠ Soglia ritardo (min):</label>
            <input type="number" id="delayThreshold" class="threshold-input" value="5" min="1" max="120" />
        </div>
    </div>
</div>
