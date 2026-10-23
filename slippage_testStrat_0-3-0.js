/**
 * Gunbot Custom Strategy - Slippage Benchmark
 * Version: 0-3-0
 *
 * Purpose:
 *   Estimates real market slippage on a given pair/exchange by executing
 *   rapid buy/sell cycles without any market filter.
 *
 *   Each cycle:
 *     - If no bag is held  → market buy for BUY_QUOTE_AMOUNT USDT
 *     - If a bag is held   → market sell the entire quote balance
 *   After each confirmed order, slippage is logged via the slippage_logger module.
 *
 * Usage:
 *   - Place this file in your Gunbot customStrategies folder.
 *   - Place slippage_logger_0-1-0.js in your Gunbot user_modules folder.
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
 * Base amount (in USDT) spent on each market buy.
 * Keep this low — the goal is volume of samples, not position size.
 */
const BUY_QUOTE_AMOUNT = 5;

// ─── Main ─────────────────────────────────────────────────────────────────────

try {

    // ── Dependencies ──────────────────────────────────────────────────────────
    // gb.method.require is scoped to the user_modules directory.
    const logSlippage = gb.method.require(gb.modulesPath + '/slippage_logger_0-1-0.js');

    // ── Cycle header: strategy identity + market snapshot ─────────────────────
    const STRATEGY_NAME    = 'Slippage Benchmark';
    const STRATEGY_VERSION = '0-3-0';

    // OHLCV arrays: last index = forming candle, second-to-last = last closed candle
    const ohlcArrays = {
        close  : gb.data.candlesClose,
        open   : gb.data.candlesOpen,
        high   : gb.data.candlesHigh,
        low    : gb.data.candlesLow,
        volume : gb.data.candlesVolume,
    };

    const forming = {};
    const closed  = {};
    for (const [key, arr] of Object.entries(ohlcArrays)) {
        forming[key] = arr[arr.length - 1];
        closed[key]  = arr[arr.length - 2];
    }

    console.log(
        `\n[${STRATEGY_NAME} v${STRATEGY_VERSION}]` +
        `\n  Bid : ${gb.data.bid}  |  Ask : ${gb.data.ask}` +
        `\n  Forming candle  — O: ${forming.open}  H: ${forming.high}  L: ${forming.low}  C: ${forming.close}  V: ${forming.volume}` +
        `\n  Last closed     — O: ${closed.open}   H: ${closed.high}   L: ${closed.low}   C: ${closed.close}   V: ${closed.volume}`
    );

    // ── Log slippage from the previous confirmed order ────────────────────────
    // Called unconditionally so that every completed order (buy or sell)
    // is captured before the next action is triggered.
    logSlippage(gb);

    // ── Decision: buy or sell? ────────────────────────────────────────────────
    if (!gb.data.gotBag) {

        // No bag → market buy BUY_QUOTE_AMOUNT USDT worth of base currency
        const buyAmount = BUY_QUOTE_AMOUNT / gb.data.ask;
        console.log(`[slippage_benchmark] No bag — market buying ${BUY_QUOTE_AMOUNT} USDT (${buyAmount} units).`);
        gb.method.buyMarket(buyAmount, gb.data.pairName);

    } else {

        // Bag present → market sell the entire quote balance
        console.log(`[slippage_benchmark] Bag detected — market selling ${gb.data.quoteBalance} units.`);
        gb.method.sellMarket(gb.data.quoteBalance, gb.data.pairName);

    }

} catch (err) {
    console.error('[slippage_benchmark] Error:', err.message);
}
