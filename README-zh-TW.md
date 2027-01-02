# DSH Ecom Recon (`dsh-ecom-recon`)

[简体中文](README.md) | [English](README-en.md) | **繁體中文** | [日本語](README-ja.md) | [한국어](README-ko.md) | [हिन्दी](README-hi.md) | [Español](README-es.md) | [Português](README-pt.md) | [Français](README-fr.md) | [Deutsch](README-de.md) | [Русский](README-ru.md)

面向 DeepSeek Harness 0.4.x 的零 API 離線電商多表對帳與真實 SKU 淨毛利核算引擎（npm 套件名 `dsh-ecom-recon`，Cordis 外掛 ID `perrylink-ecom-recon`）。零原生依賴、無需登入商家後台或擷取 Cookie，自動相容 UTF-8 BOM 與 GB18030 匯出表，以 `BigInt` 整數分定點數精確計算各 SKU 真實淨毛利並支援跨月退款雙口徑對照。

## 核心功能

- **多表離線匯入**：一次匯入訂單表、資金帳單、推廣費表與 SKU 成本表，自動相容 UTF-8 BOM 與 GB18030 編碼。
- **逐單資金對帳**：核對訂單實付、平台抽成、退款與資金結算差異，快速定位未結或少結訂單。
- **推廣費精準分攤**：支援按 SKU 直接歸屬或 GMV 權重將千川、直通車、多多推廣費用分攤至單品。
- **BigInt 整數分與雙口徑核算**：全程使用 `BigInt` 整數分消除浮點誤差，輸出各 SKU 淨毛利、淨毛利率與退貨率排行，支援「訂單歸屬月 vs 退款發生月」雙口徑對照。

## 快速開始

```bash
dsh plugin --profile <profile> add dsh-ecom-recon
```

安裝後即可在 DeepSeek Harness 中匯入本機電商 CSV 帳單，執行逐單對帳、推廣費分攤、SKU 淨毛利排行並匯出異常清單。詳情見 [docs/MARKET-zh.md](docs/MARKET-zh.md) 與 [docs/SCREENSHOT-STORYBOARD.md](docs/SCREENSHOT-STORYBOARD.md)。

## 工具一覽

| 工具名稱 | 風險等級 | 說明 |
| --- | --- | --- |
| `ecom_ingest_bills` | R1 本機寫入 | 匯入訂單表、資金帳單、推廣費表與 SKU 成本表（自動相容 UTF-8 BOM 與 GB18030） |
| `ecom_match_orders` | R0 唯讀 | 逐單核對訂單實付、平台扣佣、退款與資金結算差異 |
| `ecom_allocate_ad_spend` | R0 唯讀 | 按 SKU 直歸或 GMV 權重將推廣費（千川/直通車/多多推廣）分攤至各 SKU |
| `ecom_sku_margin` | R0 唯讀 | 按 `BigInt` 整數分計算各 SKU 淨毛利、淨毛利率與退貨率排行，支援跨月退款雙口徑對照（訂單歸屬月 vs 退款發生月） |
| `ecom_export_anomalies` | R1 本機寫入 | 匯出漏配成本、結算差異與負毛利異常訂單清單 |

## 配置說明

本外掛開箱即用，無需在 `cordis.patch.yml` 中設定任何額外鍵（零配置鍵），帳單路徑與分攤參數均於工具呼叫時傳入。

## 安全邊界與適用範圍

- **網路邊界**：`Plugin Local-Only` / `Egress: Unknown (Host-Managed)`。外掛絕不登入任何商家後台，亦不擷取或儲存 Cookie/權杖。
- **核算口徑聲明**：所有指標屬管理會計口徑，供經營複盤與異常審計使用，不構成正式法定稅務申報憑證。
- **載荷控制**：每次工具呼叫回傳 `<= 8 KB` 摘要，完整異常明細透過 `ecom_export_anomalies` 匯出至本機檔案。

## 相容性與授權

- **DeepSeek Harness**：`>=0.4.0-rc.1 <0.5.0-0`（已適配 `0.4.1-alpha.1` 預設 PTC 模式）
- **Node.js**：`^24.22.3 || >=26.13.1`
- **授權條款**：Apache-2.0（詳見 [LICENSE](LICENSE)）
