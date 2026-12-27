import { defineTool } from '@deepseek-ai/dsh-tools'
import type { EcomPlatform, EcomReconStore } from '../core/engine.js'

function text(value: string): { type: 'text'; text: string }[] {
  return [{ type: 'text', text: value }]
}

function assertNotAborted(fiberSignal?: AbortSignal, execSignal?: AbortSignal): void {
  const signals = [fiberSignal, execSignal].filter((s): s is AbortSignal => Boolean(s))
  if (signals.length === 0) return
  const merged = signals.length === 1 ? signals[0] : AbortSignal.any(signals)
  if (merged.aborted) throw new Error('Operation cancelled')
}

export function createTools(store: EcomReconStore, fiberSignal?: AbortSignal) {
  const ecomIngestBills = defineTool({
    name: 'ecom_ingest_bills',
    isConcurrencySafe: () => false,
    description:
      'Import Taobao/Doudian/PDD/WeChat-Shop order & settlement CSV exports (auto-detecting GB18030/UTF-8 BOM) and optional SKU cost mappings.',
    parameters: {
      orders_csv_path: { type: 'string', required: true, description: 'Local path to exported order/settlement CSV' },
      platform: { type: 'string', enum: ['taobao', 'doudian', 'pdd', 'wechat-shop', 'generic'], description: 'Optional platform override' },
      sku_costs_json: { type: 'string', description: 'Optional JSON array of { sku, unitCostCny, giftCostCny? }' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          added: { type: 'number', required: true },
          updated: { type: 'number', required: true },
          sku_cost_count: { type: 'number', required: true },
          warning_count: { type: 'number', required: true },
        },
      },
      render: (_args, value) =>
        text(`Ingested orders: +${value.added} new, ${value.updated} updated, ${value.sku_cost_count} SKU costs, ${value.warning_count} warnings.`),
    },
    async execute(args, exec) {
      assertNotAborted(fiberSignal, exec?.signal)
      const res = await store.ingestOrdersCsv(args.orders_csv_path, args.platform as EcomPlatform | undefined)
      let skuCostCount = 0
      if (args.sku_costs_json) {
        skuCostCount = await store.upsertSkuCosts(JSON.parse(args.sku_costs_json))
      }
      return {
        added: res.added,
        updated: res.updated,
        sku_cost_count: skuCostCount,
        warning_count: res.warnings.length,
      }
    },
  })

  const ecomMatchOrders = defineTool({
    name: 'ecom_match_orders',
    isConcurrencySafe: () => true,
    description:
      'Reconcile expected order net settlement (GMV - refund - platform fee - freight insurance) against actual settled amounts using BigInt cents.',
    parameters: {},
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          total_orders: { type: 'number', required: true },
          matched_settled: { type: 'number', required: true },
          unsettled_count: { type: 'number', required: true },
          variance_count: { type: 'number', required: true },
          total_variance_cny: { type: 'string', required: true },
          anomalies: { type: 'array', items: { type: 'string' }, required: true },
        },
      },
      render: (_args, value) =>
        text(
          `Reconciled ${value.total_orders} orders: ${value.matched_settled} exact match, ${value.unsettled_count} unsettled, ${value.variance_count} variance(s) (total diff CNY ${value.total_variance_cny}).`,
        ),
    },
    async execute(_args, exec) {
      assertNotAborted(fiberSignal, exec?.signal)
      const res = await store.matchOrders()
      return {
        total_orders: res.totalOrders,
        matched_settled: res.matchedSettled,
        unsettled_count: res.unsettledCount,
        variance_count: res.varianceCount,
        total_variance_cny: res.totalVarianceFormatted,
        anomalies: res.anomalies.slice(0, 20),
      }
    },
  })

  const ecomAllocateAdSpend = defineTool({
    name: 'ecom_allocate_ad_spend',
    isConcurrencySafe: () => false,
    description:
      'Record direct SKU ad spend or shop-wide promotion spend (千川/直通车, sku="*") to be allocated by GMV share.',
    parameters: {
      entries_json: { type: 'string', required: true, description: 'JSON array of { month, sku?, channel, spendCny }' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          total_ad_entries: { type: 'number', required: true },
        },
      },
      render: (_args, value) => text(`Recorded ad spend; ledger now tracks ${value.total_ad_entries} ad spend entries.`),
    },
    async execute(args, exec) {
      assertNotAborted(fiberSignal, exec?.signal)
      const count = await store.allocateAdSpend(JSON.parse(args.entries_json))
      return { total_ad_entries: count }
    },
  })

  const ecomSkuMargin = defineTool({
    name: 'ecom_sku_margin',
    isConcurrencySafe: () => true,
    description:
      'Compute true SKU net margin ranking with dual-basis cross-month refunds (order month vs refund occurrence month), flagging hidden loss-making SKUs and missing COGS.',
    parameters: {
      month: { type: 'string', description: 'Optional YYYY-MM filter' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          sku_count: { type: 'number', required: true },
          loss_leader_count: { type: 'number', required: true },
          rows: { type: 'array', items: { type: 'string' }, required: true },
        },
      },
      render: (_args, value) =>
        text(`SKU Margin (${value.sku_count} SKUs, ${value.loss_leader_count} loss-making):\n${value.rows.join('\n')}`),
    },
    async execute(args, exec) {
      assertNotAborted(fiberSignal, exec?.signal)
      const rows = await store.computeSkuMargins(args.month)
      return {
        sku_count: rows.length,
        loss_leader_count: rows.filter((r) => r.isLossLeader).length,
        rows: rows.slice(0, 25).map(
          (r) =>
            `${r.sku}: GMV ${r.gmvFormatted} | Net(order) ${r.netMarginOrderBasisFormatted} | Net(occur) ${r.netMarginOccurBasisFormatted} | Margin ${r.marginRatePct}% | Refund ${r.refundRatePct}%${r.missingCogs ? ' [NO_COGS]' : ''}${r.isLossLeader ? ' [LOSS]' : ''}`,
        ),
      }
    },
  })

  const ecomExportAnomalies = defineTool({
    name: 'ecom_export_anomalies',
    isConcurrencySafe: () => false,
    description:
      'Export settlement variances, missing COGS SKUs, and hidden loss-making SKUs to an Excel-friendly UTF-8 BOM CSV.',
    parameters: {
      output_path: { type: 'string', required: true, description: 'Destination CSV path' },
      month: { type: 'string', description: 'Optional YYYY-MM filter' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          output_path: { type: 'string', required: true },
          anomaly_count: { type: 'number', required: true },
        },
      },
      render: (_args, value) => text(`Exported ${value.anomaly_count} anomaly row(s) to ${value.output_path}`),
    },
    async execute(args, exec) {
      assertNotAborted(fiberSignal, exec?.signal)
      const res = await store.exportAnomaliesCsv(args.output_path, args.month)
      return { output_path: res.outputPath, anomaly_count: res.anomalyCount }
    },
  })

  return [ecomIngestBills, ecomMatchOrders, ecomAllocateAdSpend, ecomSkuMargin, ecomExportAnomalies]
}
