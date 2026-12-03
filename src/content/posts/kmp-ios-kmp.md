---
title: "기존 안드로이드 프로젝트 KMP로 iOS까지 확장하기 - KMP 기본을 알고 가자"
description: "기존 안드로이드 프로젝트 KMP로 iOS까지 확장하기 전에 KMP에 대한 기본적인 지식을 알고 가는 게시글입니다."
pubDate: 2026-12-02T13:22:44Z
category: dev-log
tags: ["kotlin", "android", "kmp", "ios"]
---

Jibro라는 막차 도착 정보 서비스를 간단하게 만들어서 관리하고 있었는데, iOS 앱의 필요성도 느껴져서 KMP로 첫 구현을 시도해보기로 하였습니다.
사실 안드로이드 개발 경력은 5년이 가까워지고 있으나 KMP에 대한 구체적인 경험이 없어서 발을 제대로 들여보고자 합니다. ㅎㅎ

1. KMP가 무엇인가?
- **Kotlin Multiplatform(KMP)**은 Kotlin으로 짠 코드를 Android와 iOS(그리고 데스크톱·웹)에서 같이 쓰게 해 주는 기술입니다.
- 비유하면 아래와 같습니다.
- 지금 Jibro는 **Android용 식당 하나**예요. 주방(로직)과 홀(화면)이 모두 Android 전용이에요.
- iOS 앱을 따로 만들면 **식당을 하나 더** 짓는 거예요. 주방도 홀도 처음부터 다시 만들어야 하고, 레시피(로직)가 바뀔 때마다 두 곳을 다 고쳐야 해요.
- KMP는 **공용 중앙 주방**을 만드는 거예요. 레시피는 한 곳(`shared`)에서 만들고, Android 홀과 iOS 홀은 각자 손님(사용자)에게 맞게 내놓기만 해요.

핵심 한 줄:

<aside>
💡

**로직은 공유하고, 화면과 기기 기능은 각 플랫폼에 맡긴다.** 이게 KMP의 기본 철학이에요.

</aside>

2. 무엇을 다른 플랫폼끼리 공유하고, 무엇을 공유하지 않나?
- 당연히 플랫폼의 제약 사항들 때문에 모든 것을 공유할 수는 없습니다.
            ┌──────────────── shared (Kotlin, 한 번만 작성) ────────────────┐
            │  데이터 모델 · 계산 · 검색 · 규칙(비즈니스 로직) · 네트워크 호출  │
            └───────────────┬──────────────────────────────┬────────────────┘
                            │                              │
            ┌───────────────▼───────────┐   ┌──────────────▼──────────────┐
            │  Android 앱 (Kotlin)        │   │  iOS 앱 (Swift)               │
            │  화면: Jetpack Compose      │   │  화면: SwiftUI                │
            │  위치: FusedLocation        │   │  위치: CoreLocation           │
            │  알림·위젯: Android API     │   │  알림·위젯: iOS API           │
            └────────────────────────────┘   └──────────────────────────────┘

공유하기 좋은 것	각 플랫폼에 두는 것
데이터 모델 (역, 경로, 도착 정보)	화면 (Compose / SwiftUI)
계산 로직 (거리, 남은 정거장 수)	위치 수집 (GPS)
규칙 (알림을 언제 울릴지)	알림, 알람, 위젯
네트워크 API 호출, 데이터 변환	권한 요청, 백그라운드 실행

왜 오른쪽은 공유하기 어려울까요? 위에서 말씀드렸다시피 플랫폼, 운영체제마다 그 기능을 다루는 방법이 완전히 다르기 때문입니다.
다른 크로스 플랫폼들과 비교해보면 다음과 같습니다.
	KMP	Flutter	React Native
언어	Kotlin	Dart	JavaScript/TypeScript
무엇을 공유	주로 로직 (화면은 선택)	로직 + 화면 전부	로직 + 화면
화면	각 플랫폼 기본 UI, 또는 Compose Multiplatform	Flutter 자체 UI	RN 컴포넌트
기존 앱에 적용	조금씩 도입 가능	사실상 새로 만들어야 함	새로 만드는 경우가 많음

Jibro처럼 이미 Kotlin으로 만든 Android 앱이 있을 때 KMP가 특히 유리합니다. 기존 코드를 조금씩 shared로 옮기면서 iOS를 붙일 수 있어요.
하지만. 이미 개발 볼륨이 너무 크다면, Shared를 따로 구축하는데에 시간을 들이지말고 순수하게 XCode 네이티브로 구축하는 것이 더 적합할 수도 있다고 생각합니다.

3. 꼭 알고 가야할 용어
용어	뜻
타깃 (target)	코드를 빌드할 대상 플랫폼
소스 세트 (source set)	어떤 타깃에서 쓰일 코드인지에 따라 나눈 폴더
commonMain	모든 타깃이 같이 쓰는 코드
androidMain / iosMain	해당 플랫폼에서만 쓰는 코드
expect / actual	공통 코드에서 "이런 기능이 필요해"라고 약속(expect)하고, 플랫폼별로 실제 구현(actual)을 제공하는 문법
Kotlin/Native	Kotlin 코드를 iOS용 기계어로 바꿔 주는 컴파일러
Framework (XCFramework)	Kotlin 코드를 iOS 앱이 가져다 쓸 수 있게 묶은 꾸러미
Compose Multiplatform	Jetpack Compose 화면을 iOS에서도 쓰게 해 주는 기술 (선택 사항)

- 소스 세트 : 코드가 사는 동네
shared/src/
├── commonMain/   ← 모두가 쓰는 공용 동네. Android·iOS를 "모름"
├── androidMain/  ← Android 전용 동네. commonMain 코드를 쓸 수 있음
└── iosMain/      ← iOS 전용 동네. commonMain 코드를 쓸 수 있음

- commonMain은 Android나 iOS 전용 API를 쓸 수 없어요. android.content.Context도, Apple의 CLLocationManager도 commonMain에서는 보이지 않아요. 반대로 androidMain과 iosMain은 commonMain 코드를 자유롭게 쓸 수 있어요. 의존은 항상 플랫폼 → 공통 한 방향이에요.
- 그래서 `commonMain`에서는 **Kotlin 표준 라이브러리**와 **멀티플랫폼을 지원하는 라이브러리**만 쓸 수 있어요.
- Jibro의 거리 계산 코드가 좋은 예예요. Java의 Math 대신 Kotlin의 kotlin.math를 쓰기 때문에 commonMain에 들어갈 수 있어요.

// shared/src/commonMain/.../util/DistanceUtil.kt
import kotlin.math.atan2   // ✅ Kotlin 표준 라이브러리 → 어디서든 동작
import kotlin.math.sin
// import java.lang.Math   // ❌ JVM(Android) 전용 → iOS에는 없음

fun distanceInMeters(lat1: Double, lon1: Double, lat2: Double, lon2: Double): Double {
    val earthRadiusMeters = 6_371_000.0
    // ... 하버사인 공식으로 두 좌표 사이 거리 계산
}

4. 플랫폼마다 다른 기능은 어떻게 공유?
- 두 가지 방법론이 있습니다.

4-1. 인터페이스로 "필요한 것"만 정의하기
- 공통 코드에는 무엇이 필요한지만 인터페이스로 적고, 어떻게 하는지는 각 플랫폼이 구현해서 넣는 방식
// commonMain: "역 목록을 줄 수 있는 무언가가 필요해"
interface StationRepository {
    fun getSubwayStations(): List<SubwayStation>
}

// app (Android): assets 폴더의 stationList.json을 읽어서 구현
class SubwayStationRepositoryImpl(...) : StationRepository { ... }

// iOS (앞으로): 앱 번들의 stationList.json을 읽어서 구현
- 역 검색 로직(StationSearchUseCase)은 이 인터페이스만 알면 되니까, Android든 iOS든 그대로 동작해요.

4-2. Expect / Actual
- 작은 기능 하나를 플랫폼별로 바꿔 끼울 때 사용하는 방법. 
- 공통 코드가 '이 함수가 존재한다'라고 약속하고, 각 플랫폼이 실제 구현을 제공하는 방식입니다.
// commonMain
expect fun platformName(): String

// androidMain
actual fun platformName(): String = "Android ${android.os.Build.VERSION.SDK_INT}"

// iosMain
import platform.UIKit.UIDevice
actual fun platformName(): String = "iOS ${UIDevice.currentDevice.systemVersion}"
- actual이 하나라도 빠지면 빌드가 실패하기 때문에 덕분에 iOS 구현을 깜빡할 일이 없습니다.

5. iOS 앱까지 이어지는 흐름
① Kotlin 코드 (shared/commonMain + iosMain)
        │  Gradle + Kotlin/Native 컴파일
        ▼
② JibroShared.framework  (iOS용 꾸러미)
        │  Xcode 프로젝트에 연결
        ▼
③ Swift 코드에서 사용
        import JibroShared
        let d = DistanceUtilKt.distanceInMeters(lat1: ..., lon1: ..., lat2: ..., lon2: ...)
        ▼
④ SwiftUI 화면에 표시

다음 게시글부터는 이를 바탕으로 기존 안드로이드 프로젝트를 KMP 지원가능하도록 개선하는 과정에 대해 작성해보겠습니다!
