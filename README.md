# DSH Ecom Recon (`dsh-ecom-recon`)

**简体中文** | [English](README-en.md) | [繁體中文](README-zh-TW.md) | [日本語](README-ja.md) | [한국어](README-ko.md) | [हिन्दी](README-hi.md) | [Español](README-es.md) | [Português](README-pt.md) | [Français](README-fr.md) | [Deutsch](README-de.md) | [Русский](README-ru.md)

面向 DeepSeek Harness 0.4.x 的零 API 离线电商多表对账与真实 SKU 净毛利核算引擎（npm 包名 `dsh-ecom-recon`，Cordis 插件 ID `perrylink-ecom-recon`）。零原生依赖、无需登录商家后台或采集 Cookie，自动兼容 UTF-8 BOM 与 GB18030 导出表，以 `BigInt` 整数分定点数精确计算各 SKU 真实净毛利并支持跨月退款双口径对照。

## 核心功能

- **多表离线导入**：一次性导入订单表、资金账单、推广费表与 SKU 成本表，自动兼容主流电商平台导出的 UTF-8 BOM 与 GB18030 编码。
- **逐单资金对账**：核对订单实付、平台扣佣、退款与资金结算差异，快速定位未结或少结订单。
- **推广费精准分摊**：支持按 SKU 直接归属或 GMV 权重将千川、直通车、多多推广费用分摊至单品。
- **BigInt 整数分与双口径核算**：全程使用 `BigInt` 整数分杜绝浮点误差，输出各 SKU 净毛利、净毛利率与退货率排行，并支持「订单归属月 vs 退款发生月」跨月退款双口径对照。

## 快速开始

```bash
dsh plugin --profile <profile> add dsh-ecom-recon
```

安装后即可在 DeepSeek Harness 中导入本地导出的电商 CSV 账单，执行逐单核对、推广费分摊、真实 SKU 净毛利计算并导出异常清单。更多市场说明见 [docs/MARKET-zh.md](docs/MARKET-zh.md)，实拍分镜见 [docs/SCREENSHOT-STORYBOARD.md](docs/SCREENSHOT-STORYBOARD.md)。

## 工具一览

| 工具名 | 风险等级 | 说明 |
| --- | --- | --- |
| `ecom_ingest_bills` | R1 本地写入 | 导入订单表、资金账单、推广费表与 SKU 成本表（自动兼容 UTF-8 BOM 与 GB18030） |
| `ecom_match_orders` | R0 只读 | 逐单核对订单实付、平台扣佣、退款与资金结算差异 |
| `ecom_allocate_ad_spend` | R0 只读 | 按 SKU 直归或 GMV 权重将推广费（千川/直通车/多多推广）分摊至各 SKU |
| `ecom_sku_margin` | R0 只读 | 按 `BigInt` 整数分计算各 SKU 净毛利、净毛利率与退货率排行，支持跨月退款双口径对照（订单归属月 vs 退款发生月） |
| `ecom_export_anomalies` | R1 本地写入 | 导出漏配成本、结算差异与负毛利异常订单清单 |

## 配置说明

本插件开箱即用，无需在 `cordis.patch.yml` 中配置任何额外键（零配置键），账单文件路径与分摊参数均在工具调用时传入。

## 安全边界与适用范围

- **网络边界**：`Plugin Local-Only` / `Egress: Unknown (Host-Managed)`。插件绝不登录任何商家后台，也不采集或保存 Cookie/令牌。
- **核算口径声明**：所有净毛利与差异指标均属管理会计口径，用于经营复盘与异常审计，不构成正式法定税务申报凭证。
- **载荷控制**：每次工具调用返回 `<= 8 KB` 摘要，完整异常明细通过 `ecom_export_anomalies` 导出至本地文件。

## 兼容性与许可

- **DeepSeek Harness**：`>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` 默认 PTC 模式）
- **Node.js**：`^24.22.3 || >=26.13.1`
- **许可证**：Apache-2.0（详见 [LICENSE](LICENSE)）
