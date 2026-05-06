/**
 * Gunbot Module - Slippage Logger
 * Version: 0-1-0
 * 
 * Logs slippage on market orders to a CSV file.
 * Call this module from a custom strategy after order confirmation:
 *   require('./slippage_logger_0-1-0.js')(gb);
 */

'use strict';

const fs   = require('fs');
const path = require('path');

// ─── Configuration ────────────────────────────────────────────────────────────
const OUTPUT_DIR  = path.resolve(__dirname, 'user_files');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'slippage_logs.csv');
const CSV_SEP     = ';';
const CSV_HEADER  = [
    'date',
    'pair',
    'side',
    'reference_price',
    'avg_exec_price',
    'slippage_abs',
    'slippage_pct'
].join(CSV_SEP);

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Ensures the output directory and CSV file exist.
 * Creates them (with header) if they don't.
 */
function ensureOutputFile() {
    if (!fs.existsSync(OUTPUT_DIR)) {
        fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    }
    if (!fs.existsSync(OUTPUT_FILE)) {
        fs.writeFileSync(OUTPUT_FILE, CSV_HEADER + '\n', 'utf8');
    }
}

/**
 * Reads the timestamp of the last logged order from the CSV file.
 * Returns null if the file is empty or contains only the header.
 */
function getLastLoggedTimestamp() {
    const content = fs.readFileSync(OUTPUT_FILE, 'utf8').trim();
    const lines   = content.split('\n');

    // Only header present → no logged order yet
    if (lines.length <= 1) return null;

    const lastLine  = lines[lines.length - 1];
    const firstCell = lastLine.split(CSV_SEP)[0]; // ISO date string

    return firstCell || null;
}

/**
 * Converts a Unix timestamp (ms) to an ISO 8601 date string.
 */
function toISODate(timestampMs) {
    return new Date(timestampMs).toISOString();
}

/**
 * Appends one row to the CSV file.
 */
function appendRow(fields) {
    const row = fields.map(String).join(CSV_SEP) + '\n';
    fs.appendFileSync(OUTPUT_FILE, row, 'utf8');
}

// ─── Main ─────────────────────────────────────────────────────────────────────

module.exports = function slippageLogger(gb) {
    try {
        // 1. Retrieve the most recent order
        const orders = gb.data.pairLedger.orders;
        if (!Array.isArray(orders) || orders.length === 0) return;

        const order = orders[0];

        // 2. Validate order type
        const side = order.type;
        if (side !== 'buy' && side !== 'sell') return;

        // 3. Ensure output infrastructure exists
        ensureOutputFile();

        // 4. Anti-duplicate check via timestamp
        const orderDate      = toISODate(order.time);
        const lastLoggedDate = getLastLoggedTimestamp();

        if (lastLoggedDate === orderDate) return; // Already logged

        // 5. Determine reference price (ask for buy, bid for sell)
        const refPrice  = side === 'buy' ? gb.data.ask : gb.data.bid;
        const execPrice = order.rate;

        // 6. Calculate slippage
        //    For a buy  : execution above ask is adverse slippage (+)
        //    For a sell : execution below bid is adverse slippage (+)
        const slippageAbs = side === 'buy'
            ? execPrice - refPrice
            : refPrice - execPrice;

        const slippagePct = refPrice !== 0
            ? (slippageAbs / refPrice) * 100
            : 0;

        // 7. Write row to CSV
        appendRow([
            orderDate,
            order.pair,
            side,
            refPrice,
            execPrice,
            slippageAbs.toFixed(8),
            slippagePct.toFixed(4)
        ]);

    } catch (err) {
        // Silent fail: never crash the calling strategy
        console.error('[slippage_logger] Error:', err.message);
    }
};
