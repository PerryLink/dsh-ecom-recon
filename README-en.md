# DSH Ecom Recon (`dsh-ecom-recon`)

[简体中文](README.md) | **English** | [繁體中文](README-zh-TW.md) | [日本語](README-ja.md) | [한국어](README-ko.md) | [हिन्दी](README-hi.md) | [Español](README-es.md) | [Português](README-pt.md) | [Français](README-fr.md) | [Deutsch](README-de.md) | [Русский](README-ru.md)

Zero-API offline e-commerce multi-table reconciliation and true SKU net-margin engine for DeepSeek Harness 0.4.x (npm package `dsh-ecom-recon`, Cordis ID `perrylink-ecom-recon`). Zero native dependencies—never logs into merchant portals or collects cookies. Auto-handles UTF-8 BOM and GB18030 CSV exports with `BigInt` integer-cent arithmetic and cross-month refund dual-basis reporting.

## Key Capabilities

- **Offline Multi-Table Ingestion**: Imports order, settlement, ad-spend, and SKU cost sheets with automatic UTF-8 BOM and GB18030 encoding support.
- **Order-Level Reconciliation**: Matches order payments, platform commissions, refunds, and settlement payouts to surface variances.
- **Flexible Ad-Spend Allocation**: Allocates platform ad spend (Qianchuan, Zhitoongche, PDD Ads) to SKUs by direct attribution or GMV weight.
- **BigInt Precision & Dual-Basis Refunds**: Uses `BigInt` integer cents to eliminate floating-point drift, ranks SKU net margin and return rates, and compares order-month vs. refund-month cross-month refund bases.

## Quick Start

```bash
dsh plugin --profile <profile> add dsh-ecom-recon
```

Once installed, import locally exported e-commerce CSV files in DeepSeek Harness to run order reconciliation, ad-spend allocation, true SKU net-margin ranking, and anomaly export. See [docs/MARKET-en.md](docs/MARKET-en.md) for marketplace details and [docs/SCREENSHOT-STORYBOARD.md](docs/SCREENSHOT-STORYBOARD.md) for the capture storyboard.

## Tools

| Tool | Risk Tier | Description |
| --- | --- | --- |
| `ecom_ingest_bills` | R1 Local Write | Imports order, settlement, ad-spend, and SKU cost tables (auto-detects UTF-8 BOM and GB18030) |
| `ecom_match_orders` | R0 Read-Only | Reconciles order payments, platform commissions, refunds, and settlement variances order by order |
| `ecom_allocate_ad_spend` | R0 Read-Only | Allocates ad spend (Qianchuan / Zhitoongche / PDD Ads) to SKUs via direct attribution or GMV weight |
| `ecom_sku_margin` | R0 Read-Only | Computes SKU net margin, margin rate, and return rate with `BigInt` integer-cent math and cross-month refund dual-basis (order month vs. refund month) |
| `ecom_export_anomalies` | R1 Local Write | Exports missing-cost, settlement-variance, and negative-margin anomaly order lists |

## Configuration

This plugin works out of the box with zero configuration keys in `cordis.patch.yml`. All input file paths and allocation options are supplied per tool call.

## Security & Scope

- **Network Boundary**: `Plugin Local-Only` / `Egress: Unknown (Host-Managed)`. Never logs into merchant portals or collects account cookies/tokens.
- **Accounting Basis**: Uses a management accounting basis for operational analysis and anomaly auditing; not intended for formal statutory tax filing.
- **Payload Guardrail**: Every tool call returns a concise `<= 8 KB` summary; full anomaly details are exported locally via `ecom_export_anomalies`.

## Compatibility & License

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0` (adapted for `0.4.1-alpha.1` default PTC mode)
- **Node.js**: `^24.22.3 || >=26.13.1`
- **License**: Apache-2.0 (see [LICENSE](LICENSE))
