# DSH Ecom Recon (`dsh-ecom-recon`)

[简体中文](README.md) | [English](README-en.md) | [繁體中文](README-zh-TW.md) | [日本語](README-ja.md) | **한국어** | [हिन्दी](README-hi.md) | [Español](README-es.md) | [Português](README-pt.md) | [Français](README-fr.md) | [Deutsch](README-de.md) | [Русский](README-ru.md)

DeepSeek Harness 0.4.x용 제로 API 오프라인 이커머스 다중 장부 대사 및 실제 SKU 순마진 엔진(npm 패키지명 `dsh-ecom-recon`, Cordis ID `perrylink-ecom-recon`). 네이티브 의존성이 없으며 셀러 어드민 로그인이나 쿠키 수집을 전혀 수행하지 않습니다. UTF-8 BOM 및 GB18030 내보내기 파일을 자동 인식하고 `BigInt` 정수 센트 고정소수점으로 정확한 SKU 순마진과 월간 이월 환불 이중 기준을 계산합니다.

## 주요 기능

- **다중 장부 오프라인 가져오기**: 주문, 정산, 광고비, SKU 원가 표를 한 번에 가져오며 UTF-8 BOM과 GB18030 인코딩을 자동 처리합니다.
- **주문별 정산 대사**: 실결제액, 플랫폼 수수료, 환불 및 정산 차이를 주문 단위로 대조합니다.
- **광고비 정밀 배분**: 광고비(첸촨/즈퉁처/둬둬 광고)를 SKU 직접 귀속 또는 GMV 비중으로 배분합니다.
- **BigInt 고정소수점 및 이중 기준 환불**: 부동소수점 오차 없이 SKU 순마진, 순마진율, 반품률 순위를 산출하며 주문 귀속월 vs 환불 발생월 이중 기준을 비교합니다.

## 빠른 시작

```bash
dsh plugin --profile <profile> add dsh-ecom-recon
```

설치 후 로컬로 내보낸 이커머스 CSV 장부를 DeepSeek Harness에서 가져와 주문 대사, 광고비 배분, SKU 순마진 분석 및 이상 주문 내보내기를 실행할 수 있습니다. 자세한 내용은 [docs/MARKET-en.md](docs/MARKET-en.md) 및 [docs/SCREENSHOT-STORYBOARD.md](docs/SCREENSHOT-STORYBOARD.md)를 참고하세요.

## 도구 목록

| 도구 이름 | 위험 등급 | 설명 |
| --- | --- | --- |
| `ecom_ingest_bills` | R1 로컬 쓰기 | 주문, 정산, 광고비, SKU 원가 표 가져오기(UTF-8 BOM / GB18030 자동 호환) |
| `ecom_match_orders` | R0 읽기 전용 | 주문별 실결제액, 플랫폼 수수료, 환불 및 정산 차이 대사 |
| `ecom_allocate_ad_spend` | R0 읽기 전용 | SKU 직접 귀속 또는 GMV 비중으로 광고비를 각 SKU에 배분 |
| `ecom_sku_margin` | R0 읽기 전용 | `BigInt` 정수 센트로 SKU 순마진, 순마진율, 반품률 계산 및 월간 이월 환불 이중 기준(주문월 vs 환불월) 비교 |
| `ecom_export_anomalies` | R1 로컬 쓰기 | 원가 누락, 정산 차이, 마이너스 마진 이상 주문 목록 내보내기 |

## 설정

`cordis.patch.yml`에 별도 설정 키가 필요하지 않습니다(설정 키 0개). 파일 경로와 배분 옵션은 도구 호출 시 전달합니다.

## 보안 경계 및 적용 범위

- **네트워크 경계**: `Plugin Local-Only` / `Egress: Unknown (Host-Managed)`. 셀러 포털에 로그인하거나 쿠키/토큰을 수집하지 않습니다.
- **회계 기준**: 경영 분석 및 이상 점검용 관리회계 기준이며 공식 세무 신고 자료를 대체하지 않습니다.
- **페이로드 가드레일**: 도구 호출당 `<= 8 KB` 요약을 반환하며 전체 이상 내역은 `ecom_export_anomalies`로 로컬에 내보냅니다.

## 호환성 및 라이선스

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0`(`0.4.1-alpha.1` 기본 PTC 모드 호환)
- **Node.js**: `^24.22.3 || >=26.13.1`
- **라이선스**: Apache-2.0([LICENSE](LICENSE) 참조)
