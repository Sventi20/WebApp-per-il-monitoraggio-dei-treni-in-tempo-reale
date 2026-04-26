<?php // partials/train-detail.php ?>
<div class="panel-header">
    <h2 class="panel-title">Dettaglio Treno</h2>
    <button class="icon-btn" id="btnCloseDetail" title="Chiudi">✕</button>
</div>

<div class="train-header" id="trainHeader">
    <div class="train-number-badge">
        <span class="train-category" id="detailCategoria">—</span>
        <span class="train-number" id="detailNumero">—</span>
    </div>
    <div class="train-route-summary">
        <span class="route-from" id="detailOrigine">—</span>
        <span class="route-arrow">→</span>
        <span class="route-to" id="detailDestinazione">—</span>
    </div>
    <div class="train-delay-badge" id="detailDelayBadge">
        <span id="detailRitardo">—</span>
    </div>
</div>

<div class="train-status-bar" id="trainStatusBar">
    <div class="status-item">
        <span class="status-label">Stato</span>
        <span class="status-value" id="detailStato">—</span>
    </div>
    <div class="status-item">
        <span class="status-label">Ultima pos.</span>
        <span class="status-value" id="detailUltimaStazione">—</span>
    </div>
    <div class="status-item">
        <span class="status-label">Aggiornato</span>
        <span class="status-value" id="detailAggiornamento">—</span>
    </div>
</div>

<!-- Progress percorso -->
<div class="route-progress" id="routeProgress">
    <div class="progress-bar">
        <div class="progress-fill" id="progressFill" style="width:0%"></div>
    </div>
</div>

<!-- Lista fermate -->
<div class="stops-container">
    <h3 class="stops-title">Fermate</h3>
    <ul class="stops-list" id="stopsList" role="list"></ul>
</div>
