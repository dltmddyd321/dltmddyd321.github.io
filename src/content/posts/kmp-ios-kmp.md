---
title: "기존 안드로이드 프로젝트 KMP로 iOS까지 확장하기 - KMP 기본을 알고 가자"
description: "기존 안드로이드 프로젝트 KMP로 iOS까지 확장하기 전에 KMP에 대한 기본적인 지식을 알고 가는 게시글입니다."
pubDate: 2026-12-02T13:22:44Z
category: dev-log
tags: ["kotlin", "android", "kmp", "ios"]
series: kmp-ios
seriesOrder: 1
aiPreview: "KMP는 로직을 shared 모듈에서 한 번만 작성하고, 화면과 위치·알림 같은 기기 기능은 Android와 iOS가 각자 구현하는 방식입니다. commonMain에서는 플랫폼 API를 쓸 수 없어서, 플랫폼마다 다른 기능은 인터페이스나 expect/actual로 나눕니다. Jibro의 shared 모듈 설정과 Kotlin 코드가 Swift까지 이어지는 흐름을 예시로 정리했습니다."
---
Jibro라는 막차 도착 정보 서비스를 간단하게 만들어서 관리하고 있었는데, iOS 앱의 필요성도 느껴져서 KMP로 첫 구현을 시도해보기로 했습니다.
Android 개발 경력은 5년 가까이 되지만 KMP는 구체적으로 다뤄 본 적이 없어서 이번에 제대로 발을 들여보려고 합니다. ㅎㅎ

## KMP란

Kotlin Multiplatform(KMP)은 Kotlin으로 짠 코드를 Android와 iOS(그리고 데스크톱·웹)에서 같이 쓰게 해 주는 기술입니다.

식당에 비유하면 이해가 쉽습니다.

- 지금 Jibro는 Android용 식당 하나입니다. 주방(로직)과 홀(화면)이 모두 Android 전용입니다.
- iOS 앱을 따로 만들면 식당을 하나 더 짓게 됩니다. 주방과 홀을 처음부터 다시 만들어야 하고 레시피(로직)가 바뀔 때마다 두 곳을 모두 고쳐야 합니다.
- KMP는 공용 중앙 주방을 만드는 방식입니다. 레시피는 한 곳(`shared`)에서 만들고 Android 홀과 iOS 홀은 각자 손님에게 맞게 내놓기만 합니다.

> 로직은 공유하고, 화면과 기기 기능은 각 플랫폼에 맡긴다. 이것이 KMP의 기본 철학입니다.

## 공유하는 것과 공유하지 않는 것

플랫폼마다 제약이 있어서 모든 것을 공유할 수는 없습니다.

![shared 모듈의 공통 로직을 Android 앱과 iOS 앱이 함께 쓰고, 화면·위치·알림은 각자 구현하는 구조](/uploads/1796450661819-kmp-shared-vs-platform.svg)

| 공유하기 좋은 것 | 각 플랫폼에 두는 것 |
|---|---|
| 데이터 모델 (역, 경로, 도착 정보) | 화면 (Compose / SwiftUI) |
| 계산 로직 (거리, 남은 정거장 수) | 위치 수집 (GPS) |
| 규칙 (알림을 언제 울릴지) | 알림, 알람, 위젯 |
| 네트워크 API 호출, 데이터 변환 | 권한 요청, 백그라운드 실행 |

오른쪽 항목들은 운영체제마다 그 기능을 다루는 방법이 완전히 다릅니다.
Android는 Google Play 서비스로 위치를 받고, iOS는 Apple의 CoreLocation으로 받습니다.
이름도, 동작도, 권한 규칙도 다르기 때문에 공유하기 어렵습니다.

## 다른 크로스 플랫폼과 비교

| | KMP | Flutter | React Native |
|---|---|---|---|
| 언어 | Kotlin | Dart | JavaScript / TypeScript |
| 공유 범위 | 주로 로직 (화면은 선택) | 로직 + 화면 전부 | 로직 + 화면 |
| 화면 | 각 플랫폼 기본 UI 또는 Compose Multiplatform | Flutter 자체 UI | RN 컴포넌트 |
| 기존 앱에 적용 | 조금씩 도입 가능 | 사실상 새로 만들어야 함 | 새로 만드는 경우가 많음 |

Jibro처럼 이미 Kotlin으로 만든 Android 앱이 있다면 KMP가 특히 유리합니다.
기존 코드를 조금씩 `shared`로 옮기면서 iOS를 붙일 수 있습니다.

다만 개발 볼륨이 이미 너무 크다면, `shared`를 따로 구축하는 데 시간을 들이기보다 처음부터 Xcode 네이티브로 만드는 편이 더 적합할 수도 있다고 생각합니다.

## 꼭 알고 가야 할 용어

| 용어 | 뜻 |
|---|---|
| 타깃 (target) | 코드를 빌드할 대상 플랫폼 |
| 소스 세트 (source set) | 어떤 타깃에서 쓰일 코드인지에 따라 나눈 폴더 |
| `commonMain` | 모든 타깃이 같이 쓰는 코드 |
| `androidMain` / `iosMain` | 해당 플랫폼에서만 쓰는 코드 |
| `expect` / `actual` | 공통 코드에서 필요한 기능을 약속(`expect`)하고, 플랫폼별로 실제 구현(`actual`)을 제공하는 문법 |
| Kotlin/Native | Kotlin 코드를 iOS용 기계어로 바꿔 주는 컴파일러 |
| Framework (XCFramework) | Kotlin 코드를 iOS 앱이 가져다 쓸 수 있게 묶은 꾸러미 |
| Compose Multiplatform | Jetpack Compose 화면을 iOS에서도 쓰게 해 주는 기술 (선택 사항) |

## 소스 세트는 코드가 사는 동네

```
shared/src/
├── commonMain/   ← 모두가 쓰는 공용 동네. Android·iOS를 모름
├── androidMain/  ← Android 전용 동네. commonMain 코드를 쓸 수 있음
└── iosMain/      ← iOS 전용 동네. commonMain 코드를 쓸 수 있음
```

![androidMain과 iosMain은 commonMain을 쓸 수 있지만, commonMain은 플랫폼 API를 쓸 수 없는 의존 방향](/uploads/1796450661819-kmp-source-sets.svg)

`commonMain`은 Android나 iOS 전용 API를 쓸 수 없습니다.
`android.content.Context`도, Apple의 `CLLocationManager`도 `commonMain`에서는 보이지 않습니다.
반대로 `androidMain`과 `iosMain`은 `commonMain` 코드를 자유롭게 씁니다.
의존은 항상 플랫폼에서 공통 쪽으로, 한 방향으로만 흐릅니다.

그래서 `commonMain`에서는 Kotlin 표준 라이브러리와 멀티플랫폼을 지원하는 라이브러리만 쓸 수 있습니다.
Jibro의 거리 계산 코드가 좋은 예입니다.
Java의 `Math` 대신 Kotlin의 `kotlin.math`를 쓰기 때문에 `commonMain`에 들어갈 수 있었습니다.

```kotlin
// shared/src/commonMain/.../util/DistanceUtil.kt
import kotlin.math.atan2   // ✅ Kotlin 표준 라이브러리 → 어디서든 동작
import kotlin.math.sin
// import java.lang.Math   // ❌ JVM(Android) 전용 → iOS에는 없음

fun distanceInMeters(lat1: Double, lon1: Double, lat2: Double, lon2: Double): Double {
    val earthRadiusMeters = 6_371_000.0
    // ... 하버사인 공식으로 두 좌표 사이 거리 계산
}
```

## 플랫폼마다 다른 기능을 공유하는 방법

방법은 두 가지가 있습니다.

### 인터페이스로 필요한 것만 정의하기

공통 코드에는 무엇이 필요한지만 인터페이스로 적고 어떻게 하는지는 각 플랫폼이 구현해서 넣어 줍니다.

```kotlin
// commonMain: 역 목록을 줄 수 있는 무언가가 필요하다
interface StationRepository {
    fun getSubwayStations(): List<SubwayStation>
}

// app (Android): assets 폴더의 stationList.json을 읽어서 구현
class SubwayStationRepositoryImpl(...) : StationRepository { ... }

// iOS (앞으로): 앱 번들의 stationList.json을 읽어서 구현
```

역 검색 로직(`StationSearchUseCase`)은 이 인터페이스만 알면 되기 때문에 Android든 iOS든 그대로 동작합니다.

### expect / actual

작은 기능 하나를 플랫폼별로 바꿔 끼울 때 씁니다.
공통 코드가 이 함수가 존재한다고 약속하고, 각 플랫폼이 실제 구현을 제공합니다.

```kotlin
// commonMain
expect fun platformName(): String

// androidMain
actual fun platformName(): String = "Android ${android.os.Build.VERSION.SDK_INT}"

// iosMain
import platform.UIKit.UIDevice
actual fun platformName(): String = "iOS ${UIDevice.currentDevice.systemVersion}"
```

`actual`이 하나라도 빠지면 빌드가 실패합니다.
그래서 iOS 구현을 깜빡할 일이 없습니다.

두 방법은 쓰임새가 조금 다릅니다.

| | 인터페이스 | expect / actual |
|---|---|---|
| 언제 | 기능이 크고, 테스트에서 가짜 구현으로 바꿔 끼우고 싶을 때 | 작은 함수나 값 하나를 플랫폼별로 바꿀 때 |
| 예시 | 저장소, 위치 제공자, 네트워크 | 플랫폼 이름, 현재 시각, UUID 생성 |

## iOS 앱까지 이어지는 흐름

![Kotlin 코드가 Gradle 빌드로 iOS 프레임워크가 되고, Xcode에 연결해 Swift에서 호출한 뒤 SwiftUI 화면에 표시되는 흐름](/uploads/1796450661819-kmp-ios-flow.svg)

Kotlin 코드는 Kotlin/Native로 컴파일되어 `JibroShared`라는 iOS 프레임워크가 됩니다.
이 프레임워크를 Xcode 프로젝트에 연결하면 Swift에서 아래처럼 불러 쓸 수 있습니다.

```swift
import JibroShared

let distance = DistanceUtilKt.distanceInMeters(lat1: ..., lon1: ..., lat2: ..., lon2: ...)
```

Kotlin의 최상위 함수 `distanceInMeters`가 Swift에서는 `DistanceUtilKt`라는 이름 아래로 들어갑니다.
파일 이름 뒤에 `Kt`가 붙는 규칙으로, Swift에서 Kotlin 코드를 부를 때 자주 마주치게 되는 이름 변환 중 하나입니다.

## 정리

- KMP는 로직을 `shared`에서 한 번 작성하고 화면과 기기 기능은 각 플랫폼에 맡깁니다.
- `commonMain`은 플랫폼 API를 쓸 수 없고 의존은 플랫폼에서 공통 쪽으로만 흐릅니다.
- 플랫폼마다 다른 기능은 인터페이스나 `expect`/`actual`로 나눕니다.
- 이미 Kotlin Android 앱이 있다면 기존 코드를 조금씩 옮기며 iOS를 붙일 수 있습니다.

<!-- HUMANIZE-SUMMARY v1.6.1
run_id: 2026-12-05-001
route: light (보수 강도)
metrics:
  char_in: 5065
  char_out: 5059
  change_rate: 0.1%
  self_check: 6/6
  grade: B
categories:  # before → after (산문 구간만 집계, 표·코드·인용·이미지·헤딩 제외)
  C-11 연결어미(-고/-어서) 뒤 쉼표: 6 → 0
  A-7 / A-8 / A-9 / A-16 / A-19: 0 → 0
  D-1~D-7 관용구: 0 → 0
  H-1 / H-3 접속사·메타 진입: 0 → 0
  J-1 / J-2 볼드·따옴표 강조: 0 → 0
self_check:
  - 고유명사·수치·인용·내용 앵커 100% 보존: ✅ (쉼표 외 글자 변경 없음)
  - 변경률 30% 이하: ✅
  - 장르 이탈 없음: ✅ (기술 블로그 유지)
  - register 보존: ✅ (-습니다/-입니다 유지, 'ㅎㅎ' 유지)
  - S1 잔존 0건: ✅
  - 인공 표현 추가 없음: ✅
highlights:
  - id: C-11
    before: "KMP는 구체적으로 다뤄 본 적이 없어서, 이번에 제대로 발을 들여보려고 합니다."
    after: "KMP는 구체적으로 다뤄 본 적이 없어서 이번에 제대로 발을 들여보려고 합니다."
  - id: C-11
    before: "다시 만들어야 하고, 레시피(로직)가 바뀔 때마다"
    after: "다시 만들어야 하고 레시피(로직)가 바뀔 때마다"
  - id: C-11
    before: "인터페이스로 적고, 어떻게 하는지는 각 플랫폼이"
    after: "인터페이스로 적고 어떻게 하는지는 각 플랫폼이"
  - id: C-11
    before: "한 번 작성하고, 화면과 기기 기능은 각 플랫폼에 맡깁니다."
    after: "한 번 작성하고 화면과 기기 기능은 각 플랫폼에 맡깁니다."
residual_findings:
  - "C-11 보류: '-고,' 대구 구문 3곳(Google Play/CoreLocation 대비, expect/actual 설명 문장, '-는데,'·'-다면,' 각 1곳)은 대조·조건 경계 역할이 있어 보수 강도에 따라 유지"
  - "I/E 경미: '마주치게 되는' 1곳 — 확신 낮아 원문 유지"
  - "표·코드 블록·인용(>)·이미지 alt 안의 쉼표는 지시에 따라 미수정"
grade_reason: "B — S1 0건, 자체검증 6/6 통과. 원문이 이미 자연스러워 변경률 0.1%로 A 기준(10~25%) 하한에 못 미침. 의도된 보수 처리."
-->
