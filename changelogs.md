# Slippage Logger – Changelog

All notable changes to this module will be documented in this file.  
Format: `x-x-x` — major · minor · fix

---

## [0-1-0] – 2026-05-06

### Initial release

- Logs slippage on market orders to `user_files/slippage_logs.csv`
- Reference price: `gb.data.ask` for buy orders, `gb.data.bid` for sell orders
- Execution price sourced from `gb.data.pairLedger.orders[0].rate`
- Slippage recorded in absolute value and percentage
- CSV columns: `date`, `pair`, `side`, `reference_price`, `avg_exec_price`, `slippage_abs`, `slippage_pct`
- Separator: `;`
- Auto-creation of `user_files/` directory and CSV file with header if not present
- Anti-duplicate guard based on order timestamp (ISO 8601)
- Silent error handling: exceptions are logged to console but never crash the calling strategy

---

# Slippage Benchmark – Changelog

All notable changes to this strategy will be documented in this file.  
Format: `x-x-x` — major · minor · fix

---

## [0-3-0] – 2026-05-11

### Fixed

- Removed `module.exports` wrapper: Gunbot executes strategy code directly, no export needed
- Removed `openOrders` guard: irrelevant for market-only strategies
- `gb.method.marketBuy()` → `gb.method.buyMarket(amount, pair)` (correct Gunbot API)
- `gb.method.marketSell()` → `gb.method.sellMarket(gb.data.quoteBalance, pair)` (correct Gunbot API)
- Buy amount now correctly computed as `BUY_QUOTE_AMOUNT / gb.data.ask` (quote currency units)
- OHLCV array names corrected to proper casing: `candlesClose`, `candlesOpen`, `candlesHigh`, `candlesLow`, `candlesVolume`
- Removed `Array.isArray()` guards on OHLCV arrays
- Reinstated `try/catch` block (recommended by Gunbot documentation)
- Strategy file location corrected to `customStrategies` folder (not `user_modules`)

---

## [0-2-1] – 2026-05-11

### Fixed

- Removed explicit `try/catch` block: Gunbot already wraps custom strategies in its own error handler

---

## [0-2-0] – 2026-05-11

### Added

- Console header logged at each cycle: strategy name, version, bid/ask prices, OHLCV of the forming candle and of the last closed candle
- OHLCV sourced from `gb.data.candlesclose/open/high/low/volume` arrays (`[-1]` = forming, `[-2]` = last closed)
- Bid/ask sourced from `gb.data.bid` / `gb.data.ask`

---

## [0-1-0] – 2026-05-11

### Initial release

- Micro-strategy dedicated to estimating real market slippage on a given pair/exchange
- Alternates market buy / market sell each Gunbot cycle without any market filter
- Buy side: `gb.method.marketBuy()` for a fixed quote amount of 5 USDT
- Sell side: `gb.method.marketSell()` of the entire base balance
- Bag detection via `gb.data.gotBag` (native Gunbot property)
- Pending order guard: skips the cycle if `openOrders` is non-empty to prevent accumulation
- Slippage logging delegated to `slippage_logger_0-1-0.js` after each confirmed order
- Module loaded via `gb.method.require(gb.modulesPath + '/slippage_logger_0-1-0.js')` (Gunbot scoped require, inside the exported function)
- File renamed to `slippage_testStrat_0-1-0.js` for conciseness
- Silent error handling: exceptions are logged to console but never crash the Gunbot process
