# DSH Ecom Recon (`dsh-ecom-recon`)

[简体中文](README.md) | [English](README-en.md) | [繁體中文](README-zh-TW.md) | [日本語](README-ja.md) | [한국어](README-ko.md) | [हिन्दी](README-hi.md) | **Español** | [Português](README-pt.md) | [Français](README-fr.md) | [Deutsch](README-de.md) | [Русский](README-ru.md)

Motor sin conexión y sin API de conciliación multitabla de comercio electrónico y margen neto real por SKU para DeepSeek Harness 0.4.x (paquete npm `dsh-ecom-recon`, ID de Cordis `perrylink-ecom-recon`). Sin dependencias nativas: nunca inicia sesión en portales de vendedores ni recoge cookies. Admite CSV en UTF-8 BOM y GB18030 con aritmética `BigInt` en centavos enteros y doble base para reembolsos entre meses.

## Capacidades principales

- **Ingesta multitabla sin conexión**: importa pedidos, liquidaciones, gasto publicitario y costos por SKU con detección automática de UTF-8 BOM y GB18030.
- **Conciliación pedido a pedido**: cruza pagos, comisiones de plataforma, reembolsos y diferencias de liquidación.
- **Asignación de gasto publicitario**: distribuye el gasto en anuncios a cada SKU por atribución directa o peso de GMV.
- **Precisión BigInt y doble base de reembolsos**: calcula margen neto, tasa de margen y tasa de devolución por SKU sin errores de coma flotante, comparando mes del pedido frente a mes del reembolso.

## Inicio rápido

```bash
dsh plugin --profile <profile> add dsh-ecom-recon
```

Tras instalar, importa tus CSV locales de comercio electrónico en DeepSeek Harness para conciliar pedidos, repartir gasto publicitario, calcular el margen neto real por SKU y exportar anomalías. Consulta [docs/MARKET-en.md](docs/MARKET-en.md) y [docs/SCREENSHOT-STORYBOARD.md](docs/SCREENSHOT-STORYBOARD.md).

## Herramientas

| Herramienta | Nivel de riesgo | Descripción |
| --- | --- | --- |
| `ecom_ingest_bills` | R1 Escritura local | Importa tablas de pedidos, liquidaciones, anuncios y costos SKU (compatible con UTF-8 BOM y GB18030) |
| `ecom_match_orders` | R0 Solo lectura | Concilia pagos, comisiones, reembolsos y diferencias de liquidación pedido por pedido |
| `ecom_allocate_ad_spend` | R0 Solo lectura | Asigna el gasto publicitario a cada SKU por atribución directa o peso de GMV |
| `ecom_sku_margin` | R0 Solo lectura | Calcula margen neto, tasa de margen y devoluciones por SKU con `BigInt` y doble base entre meses (mes de pedido vs. mes de reembolso) |
| `ecom_export_anomalies` | R1 Escritura local | Exporta listas de pedidos con costo faltante, diferencia de liquidación o margen negativo |

## Configuración

Este complemento funciona listo para usar sin claves adicionales en `cordis.patch.yml` (0 claves de configuración). Todas las rutas y opciones se pasan en cada llamada.

## Seguridad y alcance

- **Frontera de red**: `Plugin Local-Only` / `Egress: Unknown (Host-Managed)`. Nunca inicia sesión en portales comerciales ni recopila cookies o tokens.
- **Base contable**: aplica criterios de contabilidad de gestión para análisis operativo y auditoría de anomalías; no sustituye declaraciones fiscales oficiales.
- **Control de carga**: cada llamada devuelve un resumen `<= 8 KB`; el detalle completo se exporta localmente con `ecom_export_anomalies`.

## Compatibilidad y licencia

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0` (adaptado al modo PTC predeterminado de `0.4.1-alpha.1`)
- **Node.js**: `^24.22.3 || >=26.13.1`
- **Licencia**: Apache-2.0 (ver [LICENSE](LICENSE))
