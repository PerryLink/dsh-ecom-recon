# DSH Ecom Recon (`dsh-ecom-recon`)

[简体中文](README.md) | [English](README-en.md) | [繁體中文](README-zh-TW.md) | [日本語](README-ja.md) | [한국어](README-ko.md) | [हिन्दी](README-hi.md) | [Español](README-es.md) | [Português](README-pt.md) | **Français** | [Deutsch](README-de.md) | [Русский](README-ru.md)

Moteur hors ligne et sans API de rapprochement multi-tables e-commerce et de marge nette réelle par SKU pour DeepSeek Harness 0.4.x (paquet npm `dsh-ecom-recon`, ID Cordis `perrylink-ecom-recon`). Sans dépendance native : ne se connecte jamais aux portails marchands et ne collecte aucun cookie. Compatible UTF-8 BOM et GB18030 avec arithmétique `BigInt` en centimes entiers et double base pour les remboursements inter-mois.

## Fonctionnalités principales

- **Import multi-tables hors ligne** : importe commandes, règlements, dépenses publicitaires et coûts SKU avec détection automatique UTF-8 BOM et GB18030.
- **Rapprochement commande par commande** : vérifie paiements, commissions de plateforme, remboursements et écarts de règlement.
- **Ventilation des dépenses publicitaires** : répartit les dépenses publicitaires par SKU via attribution directe ou pondération GMV.
- **Précision BigInt et double base** : calcule marge nette, taux de marge et taux de retour par SKU sans erreur flottante, en comparant mois de commande et mois de remboursement.

## Démarrage rapide

```bash
dsh plugin --profile <profile> add dsh-ecom-recon
```

Une fois installé, importez vos exports CSV locaux dans DeepSeek Harness pour rapprocher les commandes, ventiler les dépenses pub, calculer la marge nette par SKU et exporter les anomalies. Voir [docs/MARKET-en.md](docs/MARKET-en.md) et [docs/SCREENSHOT-STORYBOARD.md](docs/SCREENSHOT-STORYBOARD.md).

## Outils

| Outil | Niveau de risque | Description |
| --- | --- | --- |
| `ecom_ingest_bills` | R1 Écriture locale | Importe les tables commandes, règlements, publicité et coûts SKU (UTF-8 BOM et GB18030) |
| `ecom_match_orders` | R0 Lecture seule | Rapproche paiements, commissions, remboursements et écarts de règlement par commande |
| `ecom_allocate_ad_spend` | R0 Lecture seule | Ventile les dépenses publicitaires par SKU selon attribution directe ou poids GMV |
| `ecom_sku_margin` | R0 Lecture seule | Calcule marge nette, taux de marge et retours par SKU en `BigInt` avec double base inter-mois (mois de commande vs mois de remboursement) |
| `ecom_export_anomalies` | R1 Écriture locale | Exporte les commandes en anomalie : coût manquant, écart de règlement ou marge négative |

## Configuration

Ce plugin fonctionne sans aucune clé supplémentaire dans `cordis.patch.yml` (0 clé de configuration). Tous les chemins et options sont fournis lors de chaque appel.

## Sécurité et périmètre

- **Périmètre réseau** : `Plugin Local-Only` / `Egress: Unknown (Host-Managed)`. Ne se connecte jamais aux portails marchands et ne collecte ni cookies ni jetons.
- **Base comptable** : comptabilité de gestion destinée au pilotage opérationnel et à l'audit d'anomalies ; ne remplace pas les déclarations fiscales légales.
- **Garde-fou de charge** : chaque appel retourne un résumé `<= 8 KB` ; le détail complet est exporté localement via `ecom_export_anomalies`.

## Compatibilité et licence

- **DeepSeek Harness** : `>=0.4.0-rc.1 <0.5.0-0` (adapté au mode PTC par défaut de `0.4.1-alpha.1`)
- **Node.js** : `^24.22.3 || >=26.13.1`
- **Licence** : Apache-2.0 (voir [LICENSE](LICENSE))
