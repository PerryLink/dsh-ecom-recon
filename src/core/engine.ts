import { randomBytes } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'

export type EcomPlatform = 'taobao' | 'doudian' | 'pdd' | 'wechat-shop' | 'generic'

export interface OrderRecord {
  orderId: string
  platform: EcomPlatform
  sku: string
  qty: number
  orderMonth: string
  gmvFen: string
  refundFen: string
  refundMonth?: string
  platformFeeFen: string
  freightInsFen: string
  settledFen?: string
}

export interface AdSpendRecord {
  month: string
  sku: string // '*' means shop-wide spend allocated by GMV share
  channel: string
  spendFen: string
}

export interface SkuCostRecord {
  sku: string
  unitCostFen: string
  giftCostFen: string
}

interface ReconStoreFile {
  schemaVersion: 1
  orders: Record<string, OrderRecord>
  adSpends: AdSpendRecord[]
  skuCosts: Record<string, SkuCostRecord>
}

export interface SkuMarginRow {
  sku: string
  orders: number
  unitsSold: number
  gmvFormatted: string
  refundOrderMonthFormatted: string
  refundOccurMonthFormatted: string
  platformFeeFormatted: string
  freightInsFormatted: string
  cogsFormatted: string
  adSpendFormatted: string
  netMarginOrderBasisFormatted: string
  netMarginOccurBasisFormatted: string
  marginRatePct: number
  refundRatePct: number
  missingCogs: boolean
  isLossLeader: boolean
}

export interface OrderMatchSummary {
  totalOrders: number
  matchedSettled: number
  unsettledCount: number
  varianceCount: number
  totalVarianceFormatted: string
  anomalies: string[]
}

export function parseMoneyToFen(raw: string | number): bigint {
  const cleaned = String(raw ?? '').trim().replace(/[¥￥,\s元]/g, '')
  if (!cleaned) return 0n
  const m = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(cleaned)
  if (!m) throw new Error(`Invalid monetary value: ${JSON.stringify(raw)}`)
  const sign = m[1] === '-' ? -1n : 1n
  const whole = BigInt(m[2])
  const fracRaw = m[3] ?? ''
  let fen = whole * 100n + BigInt((fracRaw + '00').slice(0, 2))
  if (fracRaw.length > 2 && Number(fracRaw[2]) >= 5) fen += 1n
  return sign * fen
}

export function formatFen(fen: bigint): string {
  const neg = fen < 0n
  const abs = neg ? -fen : fen
  return `${neg ? '-' : ''}${(abs / 100n).toString()}.${(abs % 100n).toString().padStart(2, '0')}`
}

function decodeSmartText(buf: Buffer): string {
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    return buf.subarray(3).toString('utf8')
  }
  const utf8 = buf.toString('utf8')
  if (!utf8.includes('\ufffd')) return utf8
  try {
    return new TextDecoder('gb18030').decode(buf)
  } catch {
    return utf8
  }
}

function splitCsvLine(line: string): string[] {
  const out: string[] = []
  let cur = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"'
        i += 1
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim())
      cur = ''
    } else {
      cur += ch
    }
  }
  out.push(cur.trim())
  return out
}

function normalizeMonth(raw: string): string {
  const m = /(\d{4})[-/年.](\d{1,2})/.exec(raw)
  if (!m) return raw.trim().slice(0, 7)
  return `${m[1]}-${m[2].padStart(2, '0')}`
}

async function atomicWrite(targetPath: string, content: string): Promise<void> {
  await mkdir(path.dirname(targetPath), { recursive: true })
  const tmp = `${targetPath}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`
  await writeFile(tmp, content, 'utf8')
  await rename(tmp, targetPath)
}

export class EcomReconStore {
  private readonly storePath: string

  constructor(baseDir: string) {
    this.storePath = path.join(path.resolve(baseDir), 'ecom-recon.json')
  }

  async load(): Promise<ReconStoreFile> {
    try {
      const raw = await readFile(this.storePath, 'utf8')
      const parsed = JSON.parse(raw) as Partial<ReconStoreFile>
      if (parsed.schemaVersion === 1) {
        return {
          schemaVersion: 1,
          orders: parsed.orders ?? {},
          adSpends: parsed.adSpends ?? [],
          skuCosts: parsed.skuCosts ?? {},
        }
      }
    } catch {
      // Fresh store.
    }
    return { schemaVersion: 1, orders: {}, adSpends: [], skuCosts: {} }
  }

  async save(data: ReconStoreFile): Promise<void> {
    await atomicWrite(this.storePath, JSON.stringify(data, null, 2))
  }

  async ingestOrdersCsv(filePath: string, platformHint?: EcomPlatform): Promise<{ added: number; updated: number; warnings: string[] }> {
    const data = await this.load()
    const buf = await readFile(path.resolve(filePath))
    const text = decodeSmartText(buf)
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0)
    const headerIdx = lines.findIndex((l) => /订单号|主订单编号|order_id/i.test(l))
    if (headerIdx < 0) throw new Error(`No order header found in ${filePath}`)

    const header = splitCsvLine(lines[headerIdx])
    const col = (re: RegExp) => header.findIndex((h) => re.test(h))
    const idCol = col(/订单号|主订单编号|order_id/i)
    const skuCol = col(/sku|商家编码|商品编码|货号/i)
    const qtyCol = col(/数量|qty|件数/i)
    const dateCol = col(/下单时间|付款时间|order_date|日期/i)
    const gmvCol = col(/实付金额|成交金额|订单金额|gmv/i)
    const refundCol = col(/退款金额|refund/i)
    const refundDateCol = col(/退款时间|refund_date/i)
    const feeCol = col(/佣金|平台服务费|技术服务费|platform_fee/i)
    const insCol = col(/运费险|freight_ins/i)
    const settledCol = col(/结算金额|到账金额|settled/i)

    const banner = lines.slice(0, headerIdx + 1).join('\n')
    const platform: EcomPlatform =
      platformHint ??
      (/抖店|抖音/.test(banner)
        ? 'doudian'
        : /拼多多/.test(banner)
          ? 'pdd'
          : /微信小店|视频号/.test(banner)
            ? 'wechat-shop'
            : /淘宝|天猫/.test(banner)
              ? 'taobao'
              : 'generic')

    let added = 0
    let updated = 0
    const warnings: string[] = []

    for (let i = headerIdx + 1; i < lines.length; i += 1) {
      const cols = splitCsvLine(lines[i])
      const orderId = (cols[idCol] ?? '').replace(/[\t'"]/g, '').trim()
      if (!orderId) continue
      try {
        const key = `${platform}:${orderId}`
        const existed = Boolean(data.orders[key])
        const rec: OrderRecord = {
          orderId,
          platform,
          sku: (cols[skuCol] ?? 'UNKNOWN_SKU').trim() || 'UNKNOWN_SKU',
          qty: Math.max(1, Number(cols[qtyCol] ?? 1) || 1),
          orderMonth: normalizeMonth(cols[dateCol] ?? ''),
          gmvFen: parseMoneyToFen(cols[gmvCol] ?? '0').toString(),
          refundFen: parseMoneyToFen(cols[refundCol] ?? '0').toString(),
          ...(refundDateCol >= 0 && cols[refundDateCol]
            ? { refundMonth: normalizeMonth(cols[refundDateCol]) }
            : {}),
          platformFeeFen: parseMoneyToFen(cols[feeCol] ?? '0').toString(),
          freightInsFen: parseMoneyToFen(cols[insCol] ?? '0').toString(),
          ...(settledCol >= 0 && cols[settledCol]
            ? { settledFen: parseMoneyToFen(cols[settledCol]).toString() }
            : {}),
        }
        data.orders[key] = rec
        if (existed) updated += 1
        else added += 1
      } catch (err) {
        warnings.push(`Line ${i + 1}: ${err instanceof Error ? err.message : String(err)}`)
      }
    }

    await this.save(data)
    return { added, updated, warnings }
  }

  async upsertSkuCosts(costs: Array<{ sku: string; unitCostCny: string | number; giftCostCny?: string | number }>): Promise<number> {
    const data = await this.load()
    for (const c of costs) {
      const sku = c.sku.trim()
      if (!sku) continue
      data.skuCosts[sku] = {
        sku,
        unitCostFen: parseMoneyToFen(c.unitCostCny).toString(),
        giftCostFen: parseMoneyToFen(c.giftCostCny ?? 0).toString(),
      }
    }
    await this.save(data)
    return Object.keys(data.skuCosts).length
  }

  async allocateAdSpend(entries: Array<{ month: string; sku?: string; channel: string; spendCny: string | number }>): Promise<number> {
    const data = await this.load()
    for (const e of entries) {
      data.adSpends.push({
        month: normalizeMonth(e.month),
        sku: e.sku?.trim() || '*',
        channel: e.channel.trim() || 'ad',
        spendFen: parseMoneyToFen(e.spendCny).toString(),
      })
    }
    await this.save(data)
    return data.adSpends.length
  }

  async matchOrders(): Promise<OrderMatchSummary> {
    const data = await this.load()
    const orders = Object.values(data.orders)
    let matchedSettled = 0
    let unsettledCount = 0
    let varianceCount = 0
    let totalVarianceFen = 0n
    const anomalies: string[] = []

    for (const o of orders) {
      if (o.settledFen === undefined) {
        unsettledCount += 1
        continue
      }
      const expected = BigInt(o.gmvFen) - BigInt(o.refundFen) - BigInt(o.platformFeeFen) - BigInt(o.freightInsFen)
      const actual = BigInt(o.settledFen)
      const diff = actual - expected
      if (diff === 0n) {
        matchedSettled += 1
      } else {
        varianceCount += 1
        totalVarianceFen += diff
        anomalies.push(`${o.platform}:${o.orderId} (${o.sku}): expected CNY ${formatFen(expected)}, settled CNY ${formatFen(actual)}, diff CNY ${formatFen(diff)}`)
      }
    }

    return {
      totalOrders: orders.length,
      matchedSettled,
      unsettledCount,
      varianceCount,
      totalVarianceFormatted: formatFen(totalVarianceFen),
      anomalies,
    }
  }

  async computeSkuMargins(targetMonth?: string): Promise<SkuMarginRow[]> {
    const data = await this.load()
    const allOrders = Object.values(data.orders)
    const monthOrders = targetMonth ? allOrders.filter((o) => o.orderMonth === targetMonth) : allOrders

    // Cross-month refunds occurring IN targetMonth from earlier months
    const occurMonthRefundBySku = new Map<string, bigint>()
    for (const o of allOrders) {
      const refFen = BigInt(o.refundFen)
      if (refFen <= 0n) continue
      const refMonth = o.refundMonth ?? o.orderMonth
      if (!targetMonth || refMonth === targetMonth) {
        occurMonthRefundBySku.set(o.sku, (occurMonthRefundBySku.get(o.sku) ?? 0n) + refFen)
      }
    }

    const bySku = new Map<string, OrderRecord[]>()
    let totalGmvAll = 0n
    for (const o of monthOrders) {
      const list = bySku.get(o.sku) ?? []
      list.push(o)
      bySku.set(o.sku, list)
      totalGmvAll += BigInt(o.gmvFen)
    }

    // Direct + GMV-weighted shop-wide ad spend
    const directAd = new Map<string, bigint>()
    let shopWideAd = 0n
    for (const ad of data.adSpends) {
      if (targetMonth && ad.month !== targetMonth) continue
      const fen = BigInt(ad.spendFen)
      if (ad.sku === '*') shopWideAd += fen
      else directAd.set(ad.sku, (directAd.get(ad.sku) ?? 0n) + fen)
    }

    const rows: SkuMarginRow[] = []
    for (const [sku, list] of bySku.entries()) {
      let gmv = 0n
      let refundOrderBasis = 0n
      let platformFee = 0n
      let freightIns = 0n
      let units = 0

      for (const o of list) {
        gmv += BigInt(o.gmvFen)
        refundOrderBasis += BigInt(o.refundFen)
        platformFee += BigInt(o.platformFeeFen)
        freightIns += BigInt(o.freightInsFen)
        units += o.qty
      }

      const refundOccurBasis = occurMonthRefundBySku.get(sku) ?? 0n
      const costSpec = data.skuCosts[sku]
      const missingCogs = !costSpec
      const cogs = costSpec
        ? (BigInt(costSpec.unitCostFen) + BigInt(costSpec.giftCostFen)) * BigInt(units)
        : 0n
      const allocShopAd = totalGmvAll > 0n ? (shopWideAd * gmv) / totalGmvAll : 0n
      const adSpend = (directAd.get(sku) ?? 0n) + allocShopAd

      const netOrderBasis = gmv - refundOrderBasis - platformFee - freightIns - cogs - adSpend
      const netOccurBasis = gmv - refundOccurBasis - platformFee - freightIns - cogs - adSpend
      const marginRatePct = gmv > 0n ? Number(((netOrderBasis * 10000n) / gmv)) / 100 : 0
      const refundRatePct = gmv > 0n ? Number(((refundOrderBasis * 10000n) / gmv)) / 100 : 0

      rows.push({
        sku,
        orders: list.length,
        unitsSold: units,
        gmvFormatted: formatFen(gmv),
        refundOrderMonthFormatted: formatFen(refundOrderBasis),
        refundOccurMonthFormatted: formatFen(refundOccurBasis),
        platformFeeFormatted: formatFen(platformFee),
        freightInsFormatted: formatFen(freightIns),
        cogsFormatted: formatFen(cogs),
        adSpendFormatted: formatFen(adSpend),
        netMarginOrderBasisFormatted: formatFen(netOrderBasis),
        netMarginOccurBasisFormatted: formatFen(netOccurBasis),
        marginRatePct,
        refundRatePct,
        missingCogs,
        isLossLeader: netOrderBasis < 0n,
      })
    }

    return rows.sort((a, b) => Number(b.netMarginOrderBasisFormatted) - Number(a.netMarginOrderBasisFormatted))
  }

  async exportAnomaliesCsv(outputPath: string, targetMonth?: string): Promise<{ outputPath: string; anomalyCount: number }> {
    const match = await this.matchOrders()
    const margins = await this.computeSkuMargins(targetMonth)
    const lines = ['类型,对象,详情']
    for (const a of match.anomalies) {
      lines.push(`结算差异,"${a.replace(/"/g, '""')}","结算金额与理论净额不符"`)
    }
    for (const m of margins) {
      if (m.missingCogs) lines.push(`缺失成本价,${m.sku},"该 SKU 未配置出库成本价，毛利可能虚高"`)
      if (m.isLossLeader) lines.push(`隐形亏钱款,${m.sku},"净毛利 CNY ${m.netMarginOrderBasisFormatted} (退款率 ${m.refundRatePct}%)"`)
    }
    const resolved = path.resolve(outputPath)
    await atomicWrite(resolved, '\ufeff' + lines.join('\r\n') + '\r\n')
    return { outputPath: resolved, anomalyCount: lines.length - 1 }
  }
}
