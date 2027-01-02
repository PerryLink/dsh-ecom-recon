# DSH Ecom Recon（市场详情）

面向 DeepSeek Harness 0.4.x 的零 API 离线电商多表对账与真实 SKU 净毛利核算引擎（npm 包名 `dsh-ecom-recon`，Cordis 插件 ID `perrylink-ecom-recon`）。零原生依赖、无需登录商家后台或采集 Cookie，直接读取本地导出的订单、资金、推广费与成本表，采用 `BigInt` 整数分定点数精确计算真实 SKU 净毛利与跨月退款双口径对照。

## 核心工具一览

| 工具名 | 风险等级 | 核心能力 |
| --- | --- | --- |
| `ecom_ingest_bills` | R1 本地写入 | 导入订单表、资金账单、推广费表与 SKU 成本表（自动兼容 UTF-8 BOM 与 GB18030 编码） |
| `ecom_match_orders` | R0 只读 | 逐单核对订单实付、平台扣佣、退款与资金结算差异 |
| `ecom_allocate_ad_spend` | R0 只读 | 按 SKU 直归或 GMV 权重将推广费（千川/直通车/多多推广）分摊至各 SKU |
| `ecom_sku_margin` | R0 只读 | 按 `BigInt` 整数分定点数计算各 SKU 净毛利、净毛利率与退货率排行，支持跨月退款双口径对照（订单归属月 vs 退款发生月） |
| `ecom_export_anomalies` | R1 本地写入 | 导出漏配成本、结算差异与负毛利异常订单清单 |

## 安全边界与核算口径

- **零 API、完全离线（Plugin Local-Only / Egress: Unknown (Host-Managed)）**：插件绝不登录任何电商商家后台，也不采集或存储账号 Cookie/令牌。
- **管理会计口径**：用于经营复盘、异常排查与 SKU 盈利分析，不构成正式法定税务申报凭证。
- **上下文载荷护栏**：每次工具调用返回 `<= 8 KB` 精炼摘要，全量明细通过 `ecom_export_anomalies` 导出至本地文件。
- **零配置即用**：无需在 `cordis.patch.yml` 中声明额外配置键（`keys=0`），已适配 DSH `>=0.4.0-rc.1 <0.5.0-0`（含 `0.4.1-alpha.1` 默认 PTC 模式）。

## 快速安装

```bash
dsh plugin --profile <profile> add dsh-ecom-recon
```
