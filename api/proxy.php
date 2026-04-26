<?php
/**
 * TrackIT — API Proxy PHP
 * Fa da intermediario verso le API non ufficiali di Viaggiatreno/Trenitalia
 * Evita problemi CORS e centralizza la logica di chiamata.
 *
 * Endpoint base: http://www.viaggiatreno.it/infomobilita/resteasy/viaggiatreno/
 *
 * Uso: api/proxy.php?action=AZIONE&param1=valore1...
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

// Base URL Viaggiatreno
define('VT_BASE', 'http://www.viaggiatreno.it/infomobilita/resteasy/viaggiatreno/');

/**
 * Effettua una chiamata GET all'endpoint Viaggiatreno.
 * Restituisce la stringa della risposta o false in caso di errore.
 */
function callVT(string $endpoint, bool $json = true): mixed {
    $url = VT_BASE . $endpoint;
    $ctx = stream_context_create([
        'http' => [
            'timeout'        => 10,
            'ignore_errors'  => true,
            'header'         => "User-Agent: TrackIT/1.0\r\n"
        ]
    ]);
    $raw = @file_get_contents($url, false, $ctx);
    if ($raw === false) return null;

    if ($json) {
        $decoded = json_decode($raw, true);
        return ($decoded !== null) ? $decoded : $raw; // alcune risposte sono testo puro
    }
    return $raw;
}

/**
 * Risposta di errore standardizzata.
 */
function errorResponse(string $msg, int $code = 400): never {
    http_response_code($code);
    echo json_encode(['error' => true, 'message' => $msg]);
    exit;
}

// ── Leggo l'azione richiesta ──────────────────────────────────────────────────
$action = $_GET['action'] ?? '';

switch ($action) {

    // ── Autocomplete stazioni ────────────────────────────────────────────────
    case 'autocomplete_stazione':
        $testo = urlencode($_GET['testo'] ?? '');
        if (!$testo) errorResponse('Parametro testo mancante');
        $raw = callVT("autocompletaStazione/{$testo}", false);
        // La risposta è testo separato da pipe e newline
        // Formato: "NOME STAZIONE|CODICE\n"
        $righe = array_filter(explode("\n", trim($raw)));
        $stazioni = [];
        foreach ($righe as $riga) {
            $parti = explode('|', $riga);
            if (count($parti) >= 2) {
                $stazioni[] = [
                    'nome'   => trim($parti[0]),
                    'codice' => trim($parti[1])
                ];
            }
        }
        echo json_encode($stazioni);
        break;

    // ── Partenze da una stazione ─────────────────────────────────────────────
 case 'partenze':
        $codice = $_GET['codice'] ?? '';
        if (!$codice) errorResponse('Codice stazione mancante');
        $ts = isset($_GET['ts']) ? rawurlencode($_GET['ts']) : rawurlencode(
            gmdate('D M d Y H:i:s', time()) . ' GMT+0200 (ora legale dell\'Europa centrale)'
        );
        $data = callVT("partenze/{$codice}/{$ts}");
        echo json_encode($data ?? []);
        break;

    // ── Arrivi in una stazione ───────────────────────────────────────────────
case 'arrivi':
        $codice = $_GET['codice'] ?? '';
        if (!$codice) errorResponse('Codice stazione mancante');
        $ts = isset($_GET['ts']) ? rawurlencode($_GET['ts']) : rawurlencode(
            gmdate('D M d Y H:i:s', time()) . ' GMT+0200 (ora legale dell\'Europa centrale)'
        );
        $data = callVT("arrivi/{$codice}/{$ts}");
        echo json_encode($data ?? []);
        break;

    // ── Andamento / dettaglio treno ──────────────────────────────────────────
    case 'andamento':
        $codOrigine = $_GET['cod_origine'] ?? '';
        $numTreno   = $_GET['num_treno']   ?? '';
        $dataP      = $_GET['data']        ?? date('Y-m-d') . 'T00:00:00';
        if (!$codOrigine || !$numTreno) errorResponse('Parametri mancanti: cod_origine, num_treno');
        $data = callVT("andamentoTreno/{$codOrigine}/{$numTreno}/" . urlencode($dataP));
        echo json_encode($data ?? ['error' => 'Treno non trovato']);
        break;

    // ── Cerca numero treno (autocomplete) ───────────────────────────────────
    case 'cerca_treno':
        $num = $_GET['num'] ?? '';
        if (!$num) errorResponse('Numero treno mancante');
        $raw = callVT("cercaNumeroTrenoTrenoAutocomplete/{$num}", false);
        // Risposta: "NUMERO - DESCRIZIONE|CODICE_ORIGINE-NUMERO-TIMESTAMP\n"
        $righe = array_filter(explode("\n", trim($raw)));
        $treni = [];
        foreach ($righe as $riga) {
            $parti = explode('|', $riga);
            if (count($parti) >= 2) {
                // Formato reale: NUMERO-CODICE_STAZIONE-TIMESTAMP
                $infoTreno = explode('-', trim($parti[1]));
                $treni[] = [
                    'label'       => trim($parti[0]),
                    'raw'         => trim($parti[1]),
                    'num_treno'   => $infoTreno[0] ?? $num, // Prima era [1]!
                    'cod_origine' => $infoTreno[1] ?? '',   // Prima era [0]!
                    'timestamp'   => $infoTreno[2] ?? ''
                ];
            }
        }
        echo json_encode($treni);
        break;

    // ── Notizie ──────────────────────────────────────────────────────────────
    case 'news':
        $data = callVT('news/0/it');
        echo json_encode($data ?? []);
        break;

    // ── Statistiche (treni circolanti) ───────────────────────────────────────
    case 'statistiche':
        $ts  = time() * 1000; // millisecondi
        $raw = callVT("statistiche/{$ts}", false);
        // Risposta testo: "NUM_TRENI|NUM_STAZIONI"
        $parti = explode('|', trim($raw));
        echo json_encode([
            'treni_circolanti' => intval($parti[0] ?? 0),
            'stazioni'         => intval($parti[1] ?? 0)
        ]);
        break;

    // ── Meteo per stazione (endpoint interno VT) ─────────────────────────────
    case 'meteo':
        $codice = $_GET['codice'] ?? '';
        if (!$codice) errorResponse('Codice stazione mancante');
        $data = callVT("datimeteo/{$codice}");
        echo json_encode($data ?? []);
        break;

    // ── Info stazione ────────────────────────────────────────────────────────
    case 'dettaglio_stazione':
        $codice = $_GET['codice'] ?? '';
        if (!$codice) errorResponse('Codice stazione mancante');
        $data = callVT("dettaglioStazione/{$codice}/IT");
        echo json_encode($data ?? []);
        break;

    default:
        errorResponse("Azione '{$action}' non riconosciuta", 404);
}
