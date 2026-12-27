import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { EcomReconStore } from '../lib/core/engine.js'

test('EcomReconStore: cross-month refund dual-basis, ad spend allocation & loss-leader detection', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'dsh-ecom-recon-test-'))
  const csvPath = path.join(dir, 'doudian.csv')

  const csv = [
    '抖店订单结算明细',
    '主订单编号,商家编码,数量,下单时间,实付金额,退款金额,退款时间,技术服务费,运费险,结算金额',
    'D001,SKU-A,2,2026-11-28,200.00,100.00,2026-12-03,10.00,4.00,86.00',
    'D002,SKU-A,1,2026-12-05,100.00,0.00,,5.00,2.00,93.00',
    'D003,SKU-B,1,2026-12-06,80.00,0.00,,4.00,2.00,70.00', // 4.00 variance!
  ].join('\n')
  writeFileSync(csvPath, csv, 'utf8')

  const store = new EcomReconStore(path.join(dir, 'store'))
  const ing = await store.ingestOrdersCsv(csvPath)
  assert.equal(ing.added, 3)

  await store.upsertSkuCosts([
    { sku: 'SKU-A', unitCostCny: '30.00', giftCostCny: '2.00' },
    { sku: 'SKU-B', unitCostCny: '60.00' },
  ])
  await store.allocateAdSpend([{ month: '2026-12', sku: 'SKU-B', channel: '千川', spendCny: '35.00' }])

  const match = await store.matchOrders()
  assert.equal(match.matchedSettled, 2)
  assert.equal(match.varianceCount, 1)
  assert.equal(match.totalVarianceFormatted, '-4.00')

  const dec = await store.computeSkuMargins('2026-12')
  const skuA = dec.find((r) => r.sku === 'SKU-A')
  const skuB = dec.find((r) => r.sku === 'SKU-B')
  assert.ok(skuA && skuB)
  // SKU-A in Dec: GMV 100 - fee 5 - ins 2 - cogs 32 = 61.00 (order basis), but occur-basis includes 100.00 Nov refund -> -39.00
  assert.equal(skuA.netMarginOrderBasisFormatted, '61.00')
  assert.equal(skuA.netMarginOccurBasisFormatted, '-39.00')
  // SKU-B in Dec: 80 - 4 - 2 - 60 - 35 = -21.00 (loss leader!)
  assert.equal(skuB.isLossLeader, true)
  assert.equal(skuB.netMarginOrderBasisFormatted, '-21.00')
})
