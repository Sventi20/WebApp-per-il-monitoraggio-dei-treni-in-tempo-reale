<?php // partials/news-modal.php ?>
<div class="modal-overlay" id="newsModal" role="dialog" aria-modal="true" aria-label="Notizie" style="display:none">
    <div class="modal-panel">
        <div class="modal-header">
            <h2 class="modal-title">📢 Notizie e Circolazione</h2>
            <button class="icon-btn" id="btnCloseNews" title="Chiudi">✕</button>
        </div>
        <div class="modal-body">
            <div class="news-loading" id="newsLoading">
                <div class="loader-track">
                    <div class="loader-train">🚄</div>
                </div>
                <p>Caricamento notizie...</p>
            </div>
            <ul class="news-list" id="newsList" role="list"></ul>
        </div>
    </div>
</div>
