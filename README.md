# dsh-ecom-recon

[![npm version](https://img.shields.io/npm/v/dsh-ecom-recon?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-ecom-recon)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![dshfind downloads](https://dshfind.com/api/badge/PerryLink/dsh-ecom-recon?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-ecom-recon?ref=badge)

简体中文 | [English](README-en.md)

**面向 DeepSeek Harness 的电商零 API 本地多表对账与净毛利核算插件：直接读取淘宝/抖店/拼多多/微信小店导出的订单、资金、推广费与成本表，用定点数精确核算单品真实净毛利并揪出隐形亏钱款。**

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式） · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · Zero native deps
<!-- /automd:compat -->

> **双轴隐私边界**：轴1 执行隔离：`Plugin Local-Only`（全程离线解析本地导出的财务与订单 CSV，不碰店铺账号、不申请开放平台 API）；轴2 端到端数据边界：`Egress: Unknown (Host-Managed)`（对账汇总、SKU 毛利排行与异常清单会进入宿主 LLM 上下文，取决于宿主机模型端点）。

## 简介

`dsh-ecom-recon`（Cordis 行 ID `perrylink-ecom-recon`）解决中小电商老板与电商财务“不用等企业 API 审批、不用买昂贵 ERP 也能算清真实净毛利”的刚需。插件直接摄入平台后台导出的订单表、结算资金账单、推广费表（千川/直通车/多多推广）与 SKU 采购成本表，提供**跨月退款双口径对照**（按原订单归属月 vs 按退款发生月），自动标记漏配成本价、异常高退货与运费险侵蚀订单。

## 快速上手

1. 在 DSH 工作区安装插件：

```bash
dsh plugin --profile <name> add dsh-ecom-recon
```

2. 确认 profile 中已挂载 `perrylink-ecom-recon`：

```powershell
dsh --profile <name> --dump-config | Select-String 'perrylink-ecom-recon'
```

### 装完后第一句试试

> 导入 `./recon/` 里的抖店 12 月订单表、资金账单、千川消耗表和 SKU 成本表，帮我做订单资金核对、分摊推广费，列出净毛利最低的 5 个亏钱 SKU 和全部异常订单。

卸载请执行 `dsh plugin --profile <name> remove dsh-ecom-recon`。


### 从 DSH Desktop 市场安装

所有 PerryLink 插件均可在 DSH Desktop 内置市场中浏览：**市场 → 来源 → 添加来源 → 粘贴** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ 选中**。安装仍需通过市场的 npm 身份校验与你的确认。

## 核心能力

- **零 API 审批、零封号风险**：完全基于平台后台导出的本地 CSV 文件，自动兼容 UTF-8 BOM 与 GB18030 编码。
- **`BigInt` 整数分精确核算**：从商品实付、平台佣金、运费险、赠品成本到退款冲减全程整数分计算，零浮点尾差。
- **推广费多策略分摊**：支持按 SKU 直归与按 GMV 权重分摊公共推广费（千川/直通车），还原真实 ROI 与净毛利率。
- **跨月退款双口径对照**：同时呈现“订单归属月口径”与“退款发生月口径”，避免财务与运营口径打架。
- **异常订单与漏配成本预警**：自动揪出有订单无结算、有结算无订单、缺失采购成本与负毛利异常单。

## 工作原理

`ecom_ingest_bills` 解析四类本地账表并按订单号与 SKU 建立索引；`ecom_match_orders` 交叉核对订单应收与资金实收；`ecom_allocate_ad_spend` 将推广消耗分摊至单品；`ecom_sku_margin` 汇总单品 GMV、退货率、推广占比与净毛利排行；`ecom_export_anomalies` 导出可复核的异常明细表。

## 命令、工具与界面

插件注册 5 个核心工具，无独立 Web UI：

| 工具名 | 权限/风险 | 用途 |
| --- | --- | --- |
| `ecom_ingest_bills` | R1（本地写入） | 导入订单表、资金账单、推广费表与 SKU 成本表（自动编码嗅探） |
| `ecom_match_orders` | R0（只读） | 逐单核对订单实付、平台扣佣、退款与资金结算差异 |
| `ecom_allocate_ad_spend` | R0（只读） | 按直归或 GMV 权重将推广费分摊至各 SKU |
| `ecom_sku_margin` | R0（只读） | 按 `BigInt` 定点数计算各 SKU 净毛利、净毛利率与退货率排行 |
| `ecom_export_anomalies` | R1（本地写入） | 导出漏配成本、结算差异与负毛利异常订单清单 |

## 配置

```yaml
- insert:
    - id: perrylink-ecom-recon
      name: 'dsh-ecom-recon'
```

## 安全边界、权限与已知限制

- **纯本地离线**：不登录商家后台、不采集 Cookie、不发起外部网络请求。
- **财务口径说明**：输出为经营管理对账口径，正式纳税申报仍以税务与会计师事务所账务为准。
- **超大账表提示**：单次工具返回控制在 `<= 8 KB` 摘要，完整异常明细通过 `ecom_export_anomalies` 落盘导出。

## 兼容性

- **DeepSeek Harness**：`>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式）
- **Node.js**：`^24.22.3 || >=26.13.1`
- **Peer Dependencies**：`@deepseek-ai/dsh-tools >=0.4.0-rc.1 <0.5.0-0`、`@deepseek-ai/cordis >=4.0.5 <5.0.0`

## FAQ

- **跨月发生的退货怎么算？**
  `ecom_match_orders` 与 `ecom_sku_margin` 同时保留下单月与退款月标记，便于财务和运营按双口径核对。
- **某些新品忘了填采购成本价会报错中断吗？**
  不会。漏配成本的 SKU 会被收入 `warnings` 与异常清单，不影响整批对账完成。
- **支持哪些电商平台导出的表格？**
  兼容淘宝/天猫、抖店、拼多多、微信小店等常见中英文字段列头。

## 生态与互操作

可与 `dsh-excel-reconcile`（通用财务多表勾稽）、`dsh-data-quality`（账表脏数据体检）及 `dsh-bi-canvas`（单品毛利交互看板）协同使用。

## 开发与许可证

```bash
pnpm install
pnpm run check
```

基于 Apache-2.0 许可证发布。

<!-- automd:footer -->
© PerryLink · Apache-2.0 · `dsh-ecom-recon`
<!-- /automd:footer -->
