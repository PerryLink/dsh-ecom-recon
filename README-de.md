# DSH Ecom Recon (`dsh-ecom-recon`)

[简体中文](README.md) | [English](README-en.md) | [繁體中文](README-zh-TW.md) | [日本語](README-ja.md) | [한국어](README-ko.md) | [हिन्दी](README-hi.md) | [Español](README-es.md) | [Português](README-pt.md) | [Français](README-fr.md) | **Deutsch** | [Русский](README-ru.md)

Offline- und Zero-API-Engine für mehrtabelligen E-Commerce-Abgleich und echte SKU-Nettomargen in DeepSeek Harness 0.4.x (npm-Paket `dsh-ecom-recon`, Cordis-ID `perrylink-ecom-recon`). Ohne native Abhängigkeiten – meldet sich niemals in Händlerportalen an und sammelt keine Cookies. Unterstützt UTF-8 BOM und GB18030 mit `BigInt`-Cent-Festkommaarithmetik und monatsübergreifendem Doppelbasis-Erstattungsvergleich.

## Kernfunktionen

- **Offline-Mehrtafel-Import**: importiert Bestell-, Auszahlungs-, Werbekosten- und SKU-Kostentabellen mit automatischer UTF-8-BOM- und GB18030-Erkennung.
- **Bestellgenauer Abgleich**: prüft Zahlungen, Plattformgebühren, Erstattungen und Auszahlungsdifferenzen je Bestellung.
- **Werbekosten-Umlage**: ordnet Werbeausgaben per Direktzuordnung oder GMV-Gewichtung einzelnen SKUs zu.
- **BigInt-Präzision & Doppelbasis**: berechnet SKU-Nettomarge, Margenquote und Retourenquote ohne Gleitkommafehler im Vergleich Bestellmonat vs. Erstattungsmonat.

## Schnellstart

```bash
dsh plugin --profile <profile> add dsh-ecom-recon
```

Nach der Installation importieren Sie lokale E-Commerce-CSV-Exporte in DeepSeek Harness für Bestellabgleich, Werbekostenumlage, SKU-Nettomargen-Ranking und Anomalie-Export. Siehe [docs/MARKET-en.md](docs/MARKET-en.md) und [docs/SCREENSHOT-STORYBOARD.md](docs/SCREENSHOT-STORYBOARD.md).

## Werkzeuge

| Werkzeug | Risikostufe | Beschreibung |
| --- | --- | --- |
| `ecom_ingest_bills` | R1 Lokales Schreiben | Importiert Bestell-, Auszahlungs-, Werbe- und SKU-Kostentabellen (UTF-8 BOM & GB18030) |
| `ecom_match_orders` | R0 Nur Lesen | Prüft Zahlungen, Provisionen, Erstattungen und Auszahlungsdifferenzen je Bestellung |
| `ecom_allocate_ad_spend` | R0 Nur Lesen | Verteilt Werbekosten per Direktzuordnung oder GMV-Anteil auf SKUs |
| `ecom_sku_margin` | R0 Nur Lesen | Berechnet SKU-Nettomarge, Margenquote und Retourenquote mit `BigInt` und Doppelbasis (Bestellmonat vs. Erstattungsmonat) |
| `ecom_export_anomalies` | R1 Lokales Schreiben | Exportiert Auffälligkeiten: fehlende Kosten, Auszahlungsdifferenzen und negative Margen |

## Konfiguration

Dieses Plugin benötigt keine zusätzlichen Schlüssel in `cordis.patch.yml` (0 Konfigurationsschlüssel). Alle Dateipfade und Umlageparameter werden beim Aufruf übergeben.

## Sicherheit und Geltungsbereich

- **Netzwerkgrenze**: `Plugin Local-Only` / `Egress: Unknown (Host-Managed)`. Meldet sich niemals in Händlerportalen an und erfasst keine Cookies oder Tokens.
- **Rechnungslegungsbasis**: internes Controlling für Betriebsanalyse und Abweichungsprüfung; kein Ersatz für gesetzliche Steuererklärungen.
- **Nutzlastgrenze**: jeder Aufruf liefert eine kompakte Zusammenfassung (`<= 8 KB`); vollständige Ausnahmen werden über `ecom_export_anomalies` lokal gespeichert.

## Kompatibilität und Lizenz

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0` (angepasst an den Standard-PTC-Modus von `0.4.1-alpha.1`)
- **Node.js**: `^24.22.3 || >=26.13.1`
- **Lizenz**: Apache-2.0 (siehe [LICENSE](LICENSE))
