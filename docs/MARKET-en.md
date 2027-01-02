# DSH Ecom Recon (Marketplace Detail)

Zero-API offline e-commerce multi-table reconciliation and true SKU net-margin engine for DeepSeek Harness 0.4.x (npm package `dsh-ecom-recon`, Cordis ID `perrylink-ecom-recon`). Zero native dependencies—never logs into merchant portals or collects cookies. Ingests locally exported order, settlement, ad-spend, and SKU cost CSVs using `BigInt` integer-cent fixed-point arithmetic and cross-month refund dual-basis reporting.

## Tools Overview

| Tool | Risk Tier | Capability |
| --- | --- | --- |
| `ecom_ingest_bills` | R1 Local Write | Imports order, settlement, ad-spend, and SKU cost tables (auto-detects UTF-8 BOM and GB18030) |
| `ecom_match_orders` | R0 Read-Only | Reconciles order payments, platform commissions, refunds, and settlement variances order by order |
| `ecom_allocate_ad_spend` | R0 Read-Only | Allocates ad spend (Qianchuan / Zhitoongche / PDD Ads) to SKUs via direct attribution or GMV weight |
| `ecom_sku_margin` | R0 Read-Only | Computes true SKU net margin, margin rate, and return rate using `BigInt` integer-cent math with cross-month refund dual-basis (order month vs. refund month) |
| `ecom_export_anomalies` | R1 Local Write | Exports missing-cost, settlement-variance, and negative-margin anomaly order lists |

## Security Boundaries & Accounting Basis

- **Plugin Local-Only (`Egress: Unknown (Host-Managed)`)**: Never logs into merchant portals, never scrapes web pages, and never touches account cookies or tokens.
- **Management Accounting Basis**: Designed for operational margin review and anomaly auditing—not formal statutory tax filing.
- **Bounded Context Payloads**: Each tool returns a concise `<= 8 KB` summary; full exception ledgers are written to disk via `ecom_export_anomalies`.
- **Zero-Config Ready**: Requires no custom config keys (`keys=0`); compatible with DSH `>=0.4.0-rc.1 <0.5.0-0` (including `0.4.1-alpha.1` default PTC mode).

## Quick Install

```bash
dsh plugin --profile <profile> add dsh-ecom-recon
```
