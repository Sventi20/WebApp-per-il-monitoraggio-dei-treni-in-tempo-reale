/**
 * TrackIT — api.js
 * Modulo centrale per tutte le chiamate al proxy PHP.
 * Espone un oggetto globale `API` con metodi asincroni.
 */

const API = (() => {

    const BASE = 'api/proxy.php';

    /**
     * Chiamata generica al proxy.
     * @param {string} action
     * @param {Object} params - parametri aggiuntivi
     * @returns {Promise<any>}
     */
    async function call(action, params = {}) {
        const url = new URL(BASE, window.location.href);
        url.searchParams.set('action', action);
        for (const [k, v] of Object.entries(params)) {
            url.searchParams.set(k, v);
        }
        const resp = await fetch(url.toString());
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        return resp.json();
    }

    /**
     * Genera il timestamp nel formato atteso da Viaggiatreno.
     * Es: "Sun Apr 27 2025 08:30:00 GMT+0200 (ora legale)"
     */
    /**
     * Genera il timestamp nel formato blindato per Viaggiatreno.
     */
    function getVTTimestamp(date = new Date()) {
        const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
        const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        const d = days[date.getDay()];
        const m = months[date.getMonth()];
        const day = String(date.getDate()).padStart(2, '0');
        const y = date.getFullYear();
        const h = String(date.getHours()).padStart(2, '0');
        const min = String(date.getMinutes()).padStart(2, '0');
        const s = String(date.getSeconds()).padStart(2, '0');
        
        return `${d} ${m} ${day} ${y} ${h}:${min}:${s} GMT+0200 (Ora legale dell'Europa centrale)`;
    }

    return {

        /**
         * Autocomplete stazioni per nome.
         * @param {string} testo - testo parziale
         * @returns {Promise<Array<{nome, codice}>>}
         */
        autocompleteStazione(testo) {
            return call('autocomplete_stazione', { testo });
        },

        /**
         * Partenze da una stazione.
         * @param {string} codice - codice S Trenitalia
         * @param {Date} [date]
         * @returns {Promise<Array>}
         */
        partenze(codice, date = new Date()) {
            return call('partenze', { codice, ts: getVTTimestamp(date) });
        },

        /**
         * Arrivi in una stazione.
         * @param {string} codice
         * @param {Date} [date]
         * @returns {Promise<Array>}
         */
        arrivi(codice, date = new Date()) {
            return call('arrivi', { codice, ts: getVTTimestamp(date) });
        },

        /**
         * Andamento/dettaglio di un treno.
         * @param {string} codOrigine
         * @param {string} numTreno
         * @param {string} [dataPartenza] - formato ISO
         * @returns {Promise<Object>}
         */
        andamentoTreno(codOrigine, numTreno, dataPartenza) {
            const params = { cod_origine: codOrigine, num_treno: numTreno };
            if (dataPartenza) params.data = dataPartenza;
            return call('andamento', params);
        },

        /**
         * Cerca treno per numero (autocomplete).
         * @param {string} num
         * @returns {Promise<Array>}
         */
        cercaTreno(num) {
            return call('cerca_treno', { num });
        },

        /**
         * Notizie circolazione.
         * @returns {Promise<Array>}
         */
        news() {
            return call('news');
        },

        /**
         * Statistiche treni circolanti.
         * @returns {Promise<{treni_circolanti, stazioni}>}
         */
        statistiche() {
            return call('statistiche');
        },

        /**
         * Meteo per stazione.
         * @param {string} codice
         * @returns {Promise<Object>}
         */
        meteo(codice) {
            return call('meteo', { codice });
        },

        /**
         * Dettaglio stazione.
         * @param {string} codice
         * @returns {Promise<Object>}
         */
        dettaglioStazione(codice) {
            return call('dettaglio_stazione', { codice });
        }
    };
})();
