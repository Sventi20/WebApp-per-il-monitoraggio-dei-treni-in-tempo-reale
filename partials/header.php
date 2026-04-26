<?php // partials/header.php ?>
<header class="app-header">
    <div class="header-brand">
        <span class="brand-icon">🚄</span>
        <div class="brand-text">
            <span class="brand-name">TrackIT</span>
            <span class="brand-tagline">Treni in tempo reale</span>
        </div>
    </div>

    <nav class="header-nav">
        <button class="nav-btn active" id="btnPartenze" title="Partenze">
            <span class="nav-icon">↑</span>
            <span class="nav-label">Partenze</span>
        </button>
        <button class="nav-btn" id="btnArrivi" title="Arrivi">
            <span class="nav-icon">↓</span>
            <span class="nav-label">Arrivi</span>
        </button>
        <button class="nav-btn" id="btnCercaTreno" title="Cerca treno">
            <span class="nav-icon">🔍</span>
            <span class="nav-label">Treno</span>
        </button>
        <button class="nav-btn" id="btnNews" title="Notizie">
            <span class="nav-icon">📢</span>
            <span class="nav-label">News</span>
        </button>
    </nav>

    <div class="header-stats">
        <div class="stat-item">
            <span class="stat-value" id="treniCircolanti">—</span>
            <span class="stat-label">treni ora</span>
        </div>
        <div class="header-controls">
            <button class="icon-btn" id="btnTheme" title="Cambia tema" aria-label="Toggle tema">☀</button>
            <button class="icon-btn" id="btnRefresh" title="Aggiorna" aria-label="Aggiorna dati">↻</button>
        </div>
    </div>
</header>
