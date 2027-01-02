# DSH Ecom Recon (`dsh-ecom-recon`)

[简体中文](README.md) | [English](README-en.md) | [繁體中文](README-zh-TW.md) | [日本語](README-ja.md) | [한국어](README-ko.md) | [हिन्दी](README-hi.md) | [Español](README-es.md) | **Português** | [Français](README-fr.md) | [Deutsch](README-de.md) | [Русский](README-ru.md)

Motor offline e sem API de conciliação multitabela de e-commerce e margem líquida real por SKU para DeepSeek Harness 0.4.x (pacote npm `dsh-ecom-recon`, ID Cordis `perrylink-ecom-recon`). Sem dependências nativas: nunca faz login em portais de lojistas nem coleta cookies. Compatível com CSV em UTF-8 BOM e GB18030, usando aritmética `BigInt` em centavos inteiros e base dupla para reembolsos entre meses.

## Principais recursos

- **Importação offline multitabela**: lê pedidos, liquidações financeiras, mídia paga e custos por SKU com suporte automático a UTF-8 BOM e GB18030.
- **Conciliação pedido a pedido**: verifica valor pago, comissão da plataforma, reembolsos e divergências de liquidação.
- **Rateio de mídia paga**: distribui gastos de anúncios entre SKUs por atribuição direta ou peso de GMV.
- **Precisão BigInt e base dupla de reembolsos**: calcula margem líquida, taxa de margem e devolução por SKU sem erro de ponto flutuante, comparando mês do pedido vs. mês do reembolso.

## Início rápido

```bash
dsh plugin --profile <profile> add dsh-ecom-recon
```

Após instalar, importe seus arquivos CSV locais no DeepSeek Harness para conciliar pedidos, ratear anúncios, calcular margem líquida real por SKU e exportar anomalias. Consulte [docs/MARKET-en.md](docs/MARKET-en.md) e [docs/SCREENSHOT-STORYBOARD.md](docs/SCREENSHOT-STORYBOARD.md).

## Ferramentas

| Ferramenta | Nível de risco | Descrição |
| --- | --- | --- |
| `ecom_ingest_bills` | R1 Escrita local | Importa tabelas de pedidos, liquidações, anúncios e custos de SKU (UTF-8 BOM e GB18030) |
| `ecom_match_orders` | R0 Somente leitura | Concilia pagamentos, comissões, reembolsos e divergências de liquidação pedido por pedido |
| `ecom_allocate_ad_spend` | R0 Somente leitura | Rateia gastos de anúncios por SKU via atribuição direta ou peso de GMV |
| `ecom_sku_margin` | R0 Somente leitura | Calcula margem líquida, taxa de margem e devolução por SKU com `BigInt` e base dupla (mês do pedido vs. mês do reembolso) |
| `ecom_export_anomalies` | R1 Escrita local | Exporta listas de pedidos com custo ausente, divergência de liquidação ou margem negativa |

## Configuração

Este plugin funciona pronto para uso sem chaves adicionais em `cordis.patch.yml` (0 chaves de configuração). Todos os caminhos e parâmetros são informados na chamada.

## Segurança e escopo

- **Limite de rede**: `Plugin Local-Only` / `Egress: Unknown (Host-Managed)`. Nunca acessa portais de lojistas nem coleta cookies ou tokens.
- **Base contábil**: usa critério de contabilidade gerencial para análise operacional e auditoria de exceções; não substitui declarações fiscais oficiais.
- **Controle de carga**: cada chamada retorna resumo `<= 8 KB`; a lista completa de anomalias é gravada localmente via `ecom_export_anomalies`.

## Compatibilidade e licença

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0` (adaptado ao modo PTC padrão de `0.4.1-alpha.1`)
- **Node.js**: `^24.22.3 || >=26.13.1`
- **Licença**: Apache-2.0 (consulte [LICENSE](LICENSE))
