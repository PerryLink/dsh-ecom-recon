# DSH Ecom Recon (`dsh-ecom-recon`)

[简体中文](README.md) | [English](README-en.md) | [繁體中文](README-zh-TW.md) | **日本語** | [한국어](README-ko.md) | [हिन्दी](README-hi.md) | [Español](README-es.md) | [Português](README-pt.md) | [Français](README-fr.md) | [Deutsch](README-de.md) | [Русский](README-ru.md)

DeepSeek Harness 0.4.x 向けのゼロ API オフライン EC 複数帳票突合・実 SKU 純粗利計算エンジン（npm パッケージ名 `dsh-ecom-recon`、Cordis ID `perrylink-ecom-recon`）。ネイティブ依存なし、セラー管理画面へのログインや Cookie 取得も一切不要。UTF-8 BOM / GB18030 に自動対応し、`BigInt` 整数セント固定小数点で正確な SKU 純粗利と月跨ぎ返金の二基準比較を算出します。

## 主な機能

- **複数帳票のオフライン取り込み**：注文・入金決済・広告費・SKU 原価テーブルを一括取り込み（UTF-8 BOM / GB18030 自動対応）。
- **注文単位の決済突合**：実支払額・手数料・返金・入金決済の差異を注文ごとに検証。
- **広告費の精密配賦**：千川・直通車・多多推広などの広告費を SKU 直接帰属または GMV 比率で配賦。
- **BigInt 固定小数点＆月跨ぎ返金二基準**：浮動小数点誤差を排除し、SKU 別純粗利・純粗利率・返品率ランキングと「注文月 vs 返金発生月」の二基準比較を出力。

## クイックスタート

```bash
dsh plugin --profile <profile> add dsh-ecom-recon
```

インストール後、ローカルにエクスポートした EC 帳票 CSV を DeepSeek Harness で取り込み、突合・広告費配賦・SKU 純粗利集計・異常リスト出力を実行できます。詳細は [docs/MARKET-en.md](docs/MARKET-en.md) と [docs/SCREENSHOT-STORYBOARD.md](docs/SCREENSHOT-STORYBOARD.md) を参照してください。

## ツール一覧

| ツール名 | リスク区分 | 概要 |
| --- | --- | --- |
| `ecom_ingest_bills` | R1 ローカル書込 | 注文・決済・広告費・SKU 原価テーブルを取り込み（UTF-8 BOM / GB18030 自動対応） |
| `ecom_match_orders` | R0 読み取り専用 | 注文実支払額・プラットフォーム手数料・返金・決済差異を 1 件ずつ突合 |
| `ecom_allocate_ad_spend` | R0 読み取り専用 | 広告費（千川 / 直通車 / 多多推広）を SKU 直接帰属または GMV 比率で配賦 |
| `ecom_sku_margin` | R0 読み取り専用 | `BigInt` 整数セントで SKU 純粗利・純粗利率・返品率を算出し、月跨ぎ返金二基準（注文月 vs 返金月）を比較 |
| `ecom_export_anomalies` | R1 ローカル書込 | 原価未設定・決済差異・赤字 SKU の異常注文リストを出力 |

## 設定

`cordis.patch.yml` への追加設定キーは不要です（設定キー 0 個）。ファイルパスや配賦条件はツール呼び出し時に指定します。

## セキュリティと適用範囲

- **ネットワーク境界**：`Plugin Local-Only` / `Egress: Unknown (Host-Managed)`。セラー管理画面へのログインや Cookie 収集は行いません。
- **会計基準**：経営分析・異常監査向けの管理会計基準であり、法定税務申告書類の代替ではありません。
- **ペイロード制限**：各ツールの返却サマリーは `<= 8 KB` に制限され、全件明細は `ecom_export_anomalies` でローカル出力します。

## 互換性とライセンス

- **DeepSeek Harness**：`>=0.4.0-rc.1 <0.5.0-0`（`0.4.1-alpha.1` 既定 PTC モード対応）
- **Node.js**：`^24.22.3 || >=26.13.1`
- **ライセンス**：Apache-2.0（[LICENSE](LICENSE) を参照）
