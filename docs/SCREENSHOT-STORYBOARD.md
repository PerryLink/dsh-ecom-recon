# DSH Ecom Recon — 实拍截图分镜脚本（Screenshot Storyboard）

> 本插件为无独立 Web UI 的纯工具型插件（5 个工具），实拍截图聚焦 DSH 对话工作台中的多表导入状态、逐单对账差异摘要、推广费分摊、跨月退款双口径 SKU 净毛利排行及异常清单导出卡片。所有截图落盘至 `C:\dshcap\dsh-ecom-recon\`，规格统一 `1440×900` PNG，使用完全脱敏的合成电商样例账单。

## 镜头规划

| 序号 | 输出文件名 | 展示场景 | 关键验证点 |
| --- | --- | --- | --- |
| 01 | `C:\dshcap\dsh-ecom-recon\01-ingest-and-match.png` | 调用 `ecom_ingest_bills` 导入 GB18030/UTF-8 BOM 样例账单，并调用 `ecom_match_orders` 核对结算差异 | 编码识别成功、订单实付/扣佣/退款与结算差异汇总（`<= 8 KB`） |
| 02 | `C:\dshcap\dsh-ecom-recon\02-ad-alloc-and-margin.png` | 调用 `ecom_allocate_ad_spend` 与 `ecom_sku_margin` 计算各 SKU 净毛利 | `BigInt` 整数分定点数精确金额、跨月退款双口径（订单归属月 vs 退款发生月）对照 |
| 03 | `C:\dshcap\dsh-ecom-recon\03-export-anomalies.png` | 调用 `ecom_export_anomalies` 导出异常订单清单 | 漏配成本、结算差异与负毛利异常计数及本地导出路径 |

## 实拍前置要求

1. 仅使用脱敏合成的测试店铺订单、资金与推广费 CSV，严禁出现真实买家姓名、手机号、地址或真实店铺流水。
2. 实拍图未正式落盘前，11 语 README 中禁止嵌入占位 `<img>` 标签；实拍完成并拷贝至 `docs/assets/` 后再统一回填。
