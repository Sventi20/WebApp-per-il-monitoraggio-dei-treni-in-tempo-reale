<?php // partials/map-overlay.php ?>
<div class="map-overlay-top">
    <div class="map-layer-toggle">
        <button class="layer-btn active" data-layer="osm" title="OpenStreetMap">🗺</button>
        <button class="layer-btn" data-layer="satellite" title="Satellite">🛰</button>
        <button class="layer-btn" data-layer="topo" title="Topografica">⛰</button>
    </div>
</div>

<div class="map-legend">
    <div class="legend-item"><span class="legend-dot on-time"></span> In orario</div>
    <div class="legend-item"><span class="legend-dot delayed"></span> In ritardo</div>
    <div class="legend-item"><span class="legend-dot cancelled"></span> Soppresso</div>
</div>

<div class="map-route-info" id="mapRouteInfo" style="display:none">
    <button class="close-route-btn" id="btnCloseRoute">✕</button>
    <div class="route-info-content">
        <span class="route-train-num" id="routeTrainNum">—</span>
        <span class="route-train-desc" id="routeTrainDesc">—</span>
        <span class="route-delay" id="routeDelay"></span>
    </div>
</div>
