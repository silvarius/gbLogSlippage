/**
 * Gunbot Custom Strategy - Slippage Benchmark
 * Version: 0-2-0
 *
 * Purpose:
 *   Estimates real market slippage on a given pair/exchange by executing
 *   rapid buy/sell cycles without any market filter.
 *
 *   Each cycle:
 *     - If no bag is held  → market buy for BUY_QUOTE_AMOUNT USDT
 *     - If a bag is held   → market sell the entire base balance
 *   After each confirmed order, slippage is logged via the slippage_logger module.
 *
 * Usage:
 *   - Place this file and slippage_logger_0-1-0.js in your Gunbot user_modules folder.
 *   - Assign this strategy to a single pair on a single exchange for the test period.
 *   - Keep the pair running until you have collected enough samples.
 *
 * Dependencies:
 *   - slippage_logger_0-1-0.js  (must be in the user_modules folder)
 *
 * ⚠️  WARNING: This strategy places real market orders continuously.
 *     Use only with the minimum viable quote amount and on a test account
 *     or with full awareness of the associated trading costs.
 */

'use strict';

// ─── Configuration ────────────────────────────────────────────────────────────

/**
 * Quote amount (in USDT) spent on each market buy.
 * Keep this low — the goal is volume of samples, not position size.
 */
const BUY_QUOTE_AMOUNT = 5;

// ─── Main ─────────────────────────────────────────────────────────────────────

module.exports = async function slippageBenchmark(gb) {
    try {

        // ── Dependencies ──────────────────────────────────────────────────────
        // gb.method.require is scoped to the user_modules directory and is only
        // available inside the exported function where gb is in scope.
        const logSlippage = gb.method.require(gb.modulesPath + '/slippage_logger_0-1-0.js');

        // ── Cycle header: strategy identity + market snapshot ────────────────
        const STRATEGY_NAME    = 'Slippage Benchmark';
        const STRATEGY_VERSION = '0-2-0';

        // OHLCV arrays: last index = forming candle, second-to-last = last closed candle
        const ohlcArrays = {
            close  : gb.data.candlesclose,
            open   : gb.data.candlesopen,
            high   : gb.data.candleshigh,
            low    : gb.data.candleslow,
            volume : gb.data.candlesvolume,
        };

        const forming = {};
        const closed  = {};
        for (const [key, arr] of Object.entries(ohlcArrays)) {
            forming[key] = Array.isArray(arr) && arr.length > 0 ? arr[arr.length - 1] : 'N/A';
            closed[key]  = Array.isArray(arr) && arr.length > 1 ? arr[arr.length - 2] : 'N/A';
        }

        console.log(
            `\n[${STRATEGY_NAME} v${STRATEGY_VERSION}]` +
            `\n  Bid : ${gb.data.bid}  |  Ask : ${gb.data.ask}` +
            `\n  Forming candle  — O: ${forming.open}  H: ${forming.high}  L: ${forming.low}  C: ${forming.close}  V: ${forming.volume}` +
            `\n  Last closed     — O: ${closed.open}   H: ${closed.high}   L: ${closed.low}   C: ${closed.close}   V: ${closed.volume}`
        );

        // ── Guard: skip cycle if an order is still pending ────────────────────
        // Prevents order accumulation while a market order is being processed.
        if (gb.data.pairLedger.openOrders && gb.data.pairLedger.openOrders.length > 0) {
            console.log('[slippage_benchmark] Pending order detected — skipping cycle.');
            return;
        }

        // ── Log slippage from the previous confirmed order ────────────────────
        // Called unconditionally so that every completed order (buy or sell)
        // is captured before the next action is triggered.
        logSlippage(gb);

        // ── Decision: buy or sell? ────────────────────────────────────────────
        if (!gb.data.gotBag) {

            // No bag → market buy BUY_QUOTE_AMOUNT USDT of base currency
            console.log(`[slippage_benchmark] No bag — market buying ${BUY_QUOTE_AMOUNT} USDT.`);
            gb.method.marketBuy(BUY_QUOTE_AMOUNT);

        } else {

            // Bag present → market sell the entire base balance
            console.log(`[slippage_benchmark] Bag detected — market selling full base balance.`);
            gb.method.marketSell();

        }

    } catch (err) {
        // Silent fail: never crash the Gunbot process
        console.error('[slippage_benchmark] Error:', err.message);
    }
};
