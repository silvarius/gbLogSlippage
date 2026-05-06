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
