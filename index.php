<?php
// TrackIT - Monitoraggio Treni in Tempo Reale
// Entry point principale
?>
<!DOCTYPE html>
<html lang="it">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>TrackIT — Treni in Tempo Reale</title>

    <!-- Leaflet CSS -->
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />

    <!-- Google Fonts -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link href="https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;600;800&display=swap" rel="stylesheet">

    <!-- CSS Principale -->
    <link rel="stylesheet" href="assets/css/main.css">
    <link rel="stylesheet" href="assets/css/map.css">
    <link rel="stylesheet" href="assets/css/components.css">
</head>
<body data-theme="dark">

    <?php include 'partials/header.php'; ?>

    <main class="app-layout">

        <!-- SIDEBAR SINISTRA -->
        <aside class="sidebar" id="sidebar">
            <?php include 'partials/search-panel.php'; ?>
            <?php include 'partials/departures-panel.php'; ?>
        </aside>

        <!-- AREA MAPPA -->
        <section class="map-section">
            <div id="map"></div>
            <?php include 'partials/map-overlay.php'; ?>
        </section>

        <!-- PANNELLO TRENO (nascosto di default) -->
        <aside class="train-detail-panel" id="trainDetailPanel">
            <?php include 'partials/train-detail.php'; ?>
        </aside>

    </main>

    <?php include 'partials/footer.php'; ?>

    <!-- Modal Notizie -->
    <?php include 'partials/news-modal.php'; ?>

    <!-- Leaflet JS -->
    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>

    <!-- Scripts -->
    <script src="assets/js/api.js"></script>
    <script src="assets/js/map.js"></script>
    <script src="assets/js/search.js"></script>
    <script src="assets/js/departures.js"></script>
    <script src="assets/js/train.js"></script>
    <script src="assets/js/news.js"></script>
    <script src="assets/js/app.js"></script>

</body>
</html>
