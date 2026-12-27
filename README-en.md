# dsh-ecom-recon

[简体中文](README.md) | English

> E-commerce order, platform settlement, refund, and ad-spend reconciliation engine for true SKU net margin (`perrylink-ecom-recon`).

<!-- automd:compat -->
- **DSH Compatibility**: `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**: `>=24.9.0 <25 || >=26.13.1`
- **Data Flow**: Local-only CSV/table reconciliation; zero store financial data uploaded
- **License**: Apache-2.0
<!-- /automd:compat -->

## Overview

`dsh-ecom-recon` solves the hardest operational finance problem for multi-channel e-commerce sellers (Taobao/Tmall, Douyin, JD, PDD, Shopify): matching gross orders against delayed platform settlements, shipping insurance, platform commissions, refunds, and ad spend to compute real SKU-level net margin.

## Quick Start

Install the plugin in DeepSeek Harness:

```bash
dsh plugin add dsh-ecom-recon
```

Or configure it in `cordis.patch.yml`:

```yaml
plugins:
  perrylink-ecom-recon:
    dataDir: ~/.dsh/ecom-recon
    defaultAdAllocation: gmv
```

**First prompt to try**:

> Ingest our order export, platform settlement bills, and ad-spend CSV for this month, allocate ad spend by SKU GMV, and export all negative-margin SKUs and settlement gaps.

## Core Capabilities

- **Multi-Source Bill Ingestion**: Normalizes order tables, settlement statements, refund logs, and ad-spend reports (`ecom_ingest_bills`).
- **Order-to-Settlement Matching**: Reconciles order IDs across settlement delays, partial refunds, and platform fee deductions (`ecom_match_orders`).
- **Flexible Ad-Spend Allocation**: Distributes campaign-level ad costs to SKUs by GMV share, order count, or explicit mapping (`ecom_allocate_ad_spend`).
- **True SKU Net Margin**: Calculates gross revenue, COGS, platform fees, shipping, ad cost, refund rate, and net margin per SKU (`ecom_sku_margin`).
- **Anomaly & Leakage Export**: Flags missing settlements, over-deducted commissions, and loss-making SKUs (`ecom_export_anomalies`).

## How It Works

1. Load order, settlement, and ad-spend files with `ecom_ingest_bills`.
2. Reconcile order-to-cash gaps via `ecom_match_orders`.
3. Allocate advertising spend via `ecom_allocate_ad_spend`.
4. Compute SKU profitability (`ecom_sku_margin`) and export exception lists (`ecom_export_anomalies`).

## Tools

| Tool | Purpose | Side Effects |
| --- | --- | --- |
| `ecom_ingest_bills` | Ingest and normalize order, settlement, COGS, and ad-spend tables | Writes local recon workspace |
| `ecom_match_orders` | Match orders against settlement bills and surface unsettled/mismatched records | Read-only |
| `ecom_allocate_ad_spend` | Allocate campaign ad spend to SKUs using GMV, unit, or custom weights | Updates local allocation table |
| `ecom_sku_margin` | Compute full SKU P&L and net margin breakdown | Read-only |
| `ecom_export_anomalies` | Export settlement discrepancies and negative-margin SKUs to CSV/JSON | Writes output report |

## Configuration

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `dataDir` | `string` | `~/.dsh/ecom-recon` | Working directory for reconciliation datasets |
| `defaultAdAllocation` | `'gmv' \| 'units' \| 'equal'` | `'gmv'` | Default campaign-to-SKU ad allocation method |

## Security & Privacy Boundaries

- **Local-Only Financial Processing**: Store GMV, COGS, and settlement statements stay strictly on disk.
- **Auditable Formula Trail**: Every margin figure exposes its component deductions so finance teams can verify every cent.

## Compatibility

Tested against DeepSeek Harness `0.4.0-rc.1`, `@deepseek-ai/cordis` `4.2.x`, and Node.js `24.9+`.

## FAQ

**Can it handle orders placed in one month and settled in the next?**
Yes. `ecom_match_orders` tracks cross-period settlement windows and separates pending-settlement receivables from genuine leakage.

## Ecosystem

Part of the **PerryLink DSH Plugin Ecosystem**. Pairs with `dsh-sku-prep` (catalog launch), `dsh-review-miner` (customer VoC), and `dsh-bi-canvas` (interactive dashboards).

## Development & License

```bash
pnpm install
pnpm run check
```

Licensed under the **Apache-2.0** License.

<!-- automd:footer -->
