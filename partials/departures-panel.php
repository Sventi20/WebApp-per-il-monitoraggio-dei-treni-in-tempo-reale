<?php // partials/departures-panel.php ?>
<div class="panel departures-panel" id="departuresPanel">
    <div class="panel-header">
        <h2 class="panel-title" id="departuresTitle">Partenze</h2>
        <span class="panel-badge" id="departuresCount">0</span>
        <button class="icon-btn small" id="btnRefreshDep" title="Aggiorna partenze">↻</button>
    </div>

    <div class="departures-loading" id="departuresLoading" style="display:none">
        <div class="loader-track">
            <div class="loader-train">🚄</div>
        </div>
        <p>Caricamento...</p>
    </div>

    <div class="empty-state" id="departuresEmpty">
        <span class="empty-icon">🚉</span>
        <p>Seleziona una stazione per vedere partenze e arrivi</p>
    </div>

    <ul class="train-list" id="trainList" role="list" aria-label="Lista treni"></ul>
</div>
