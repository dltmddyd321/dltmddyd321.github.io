---
title: "기존 안드로이드 프로젝트 KMP로 iOS까지 확장하기 - Xcode 프로젝트에서 Shared 활용"
description: "Xcode에서 안드로이드 프로젝트에서 이미 구현한 shared 모듈을 어떻게 활용하고 그 빌드 결과를 확인해봅니다."
pubDate: 2026-12-09T12:33:58Z
category: dev-log
tags: ["kotlin", "android", "kmp", "ios", "xcode", "swiftui"]
series: kmp-ios
seriesOrder: 3
aiPreview: "Gradle의 embedAndSignAppleFrameworkForXcode 작업을 Xcode 빌드 단계에서 실행하는 직접 연동 방식으로 shared 모듈을 iOS 앱에 붙였습니다. Run Script, Framework Search Paths, Other Linker Flags 세 가지를 설정하고, Gradle이 프로젝트 전체를 읽고 쓸 수 있도록 User Script Sandboxing을 껐습니다. Kotlin 코드가 Swift에서 어떤 이름으로 보이는지는 프레임워크 헤더의 swift_name으로 확인했고, SwiftUI 화면에서 shared의 거리 계산 함수를 불러 모란↔단대오거리 2701m가 나오는 것까지 확인했습니다."
---

앞선 글에서는 `shared` 모듈에 역 모델, 역 검색, 가까운 역 찾기, 거리 계산을 옮겼습니다.
`shared/build.gradle.kts`에는 iOS 타깃(프레임워크 이름 `JibroShared`)도 등록해 두었습니다.
하지만 실제로 iOS용으로 빌드해 본 적도, 그 결과를 쓸 iOS 앱도 아직 없었습니다.
이번 글은 이 빈칸을 채웁니다.
최소한으로 동작하는 walking skeleton으로 Xcode 프로젝트를 만들고 `shared` 모듈을 불러 빌드까지 되는지 확인해 봅니다.

## Android 개념으로 보는 iOS 개념

iOS는 처음이라 익숙한 Android 개념에 하나씩 대응시켜 봤습니다.

| Android | iOS | 설명 |
|---|---|---|
| Android Studio | Xcode | 개발 도구(IDE) |
| Gradle (`build.gradle.kts`) | Xcode 프로젝트 (`.xcodeproj`) | 빌드 설정을 담는 곳 |
| 모듈 | 타깃(Target) | 빌드되는 단위 |
| `AndroidManifest.xml` | `Info.plist` | 앱 정보와 권한 선언 |
| `applicationId` | Bundle Identifier | 앱의 고유 ID |
| Jetpack Compose | SwiftUI | 선언형 UI 프레임워크 |
| `assets` 폴더 | 앱 번들(Bundle) 리소스 | 앱에 포함되는 파일 |
| Android 에뮬레이터 | iOS 시뮬레이터 | 테스트용 가상 기기 |
| `adb` | `xcrun simctl` | 에뮬레이터·시뮬레이터 명령줄 도구 |

Xcode의 타깃은 KMP Gradle 설정의 타깃(`iosArm64` 등)과 이름만 같고 다른 개념입니다.

UI는 KMP로 공유하지 않습니다.
iOS 화면은 SwiftUI로 따로 만듭니다.
같은 화면을 두 프레임워크로 쓰면 아래처럼 생김새가 꽤 비슷합니다.

```kotlin
// Jetpack Compose (Kotlin)
@Composable
fun Greeting(name: String) {
    Column {
        Text("안녕하세요")
        Text(name)
    }
}
```

```swift
// SwiftUI (Swift)
struct Greeting: View {
    let name: String
    var body: some View {
        VStack {
            Text("안녕하세요")
            Text(name)
        }
    }
}
```

| Compose | SwiftUI |
|---|---|
| `@Composable` 함수 | `View`를 따르는 `struct` |
| `Column` / `Row` / `Box` | `VStack` / `HStack` / `ZStack` |
| `remember { mutableStateOf() }` | `@State` |
| `LazyColumn` | `List` |

## shared 프레임워크를 Xcode에 연결하기

Xcode 프로젝트가 없어도 아래 Gradle 명령 하나로 `shared`를 iOS 프레임워크로 만들 수 있습니다.

```bash
./gradlew :shared:linkDebugFrameworkIosSimulatorArm64
```

Xcode가 이 프레임워크를 가져오는 방법은 세 가지입니다.

| 방식 | 어떻게 | 장점 | 단점 |
|---|---|---|---|
| 직접 연동 (KMP 공식 기본) | Xcode 빌드 단계에서 Gradle을 실행해 프레임워크를 만들고 연결 | 추가 도구가 필요 없고, Kotlin을 고치면 Xcode 빌드 때 자동 반영 | iOS 빌드마다 Gradle이 함께 돈다 |
| CocoaPods | KMP가 Pod 패키지를 만들어 주고 Podfile로 연결 | 기존에 CocoaPods를 쓰는 팀에 익숙함 | CocoaPods 자체를 설치·관리해야 함 |
| Swift Package Manager | 프레임워크를 XCFramework로 만들어 패키지로 배포 | iOS 팀이 Kotlin 빌드 없이 쓸 수 있음 | 배포 절차가 따로 필요 |

CocoaPods는 iOS·macOS 앱 개발(Swift, Objective-C 프로젝트)에서 외부 라이브러리를 추가하고 관리해 주는 도구입니다.
Jibro는 혼자 개발하고 Android·iOS 코드가 한 저장소에 있어서 직접 연동이 가장 단순했습니다.

## 직접 연동의 원리

Xcode에서 빌드 버튼을 누르면 아래 순서로 진행됩니다.

```mermaid
graph TD
    A[Xcode 빌드 시작] --> B["Run Script 빌드 단계<br/>./gradlew :shared:embedAndSignAppleFrameworkForXcode"]
    B --> C["지금 빌드 대상(시뮬레이터/실기기, Debug/Release)에 맞는<br/>JibroShared.framework를 정해진 폴더에 생성"]
    C --> D["Swift 컴파일<br/>import JibroShared를 Framework Search Paths에서 찾음"]
    D --> E["링크<br/>-framework JibroShared"]
    E --> F[앱 완성]
```

핵심은 `embedAndSignAppleFrameworkForXcode`라는 Gradle 작업입니다.
이 작업은 Xcode가 넘겨 주는 환경 정보(빌드 설정, 대상 기기 종류)를 읽고 그에 맞는 프레임워크를 골라서 만듭니다.
위에서 직접 돌린 `linkDebugFrameworkIosSimulatorArm64`를 Xcode가 상황에 맞게 대신 골라 준다고 보면 됩니다.

Xcode 프로젝트에 필요한 설정은 세 가지입니다.

| 설정 | 값 | 역할 |
|---|---|---|
| Run Script 빌드 단계 | `./gradlew :shared:embedAndSignAppleFrameworkForXcode` | Swift 컴파일 전에 프레임워크를 만든다 |
| Framework Search Paths | `shared/build/xcode-frameworks/$(CONFIGURATION)/$(SDK_NAME)` | Swift가 `import JibroShared`를 찾을 곳 |
| Other Linker Flags | `-framework JibroShared` | 최종 앱에 프레임워크를 연결 |

> 최신 Xcode는 빌드 스크립트가 프로젝트 밖 파일을 건드리지 못하게 막는 샌드박스(User Script Sandboxing)가 켜져 있습니다.
> Gradle은 프로젝트 전체를 읽고 써야 하므로 이 설정(`ENABLE_USER_SCRIPT_SANDBOXING`)을 꺼야 합니다.
> KMP를 처음 붙일 때 가장 흔하게 막히는 곳입니다.

## Swift에서는 Kotlin이 어떻게 보이는가

Kotlin 코드를 Swift에서 부를 때는 이름과 타입이 조금씩 바뀝니다.
어떻게 바뀌는지는 프레임워크의 헤더 파일로 확인할 수 있습니다.

만든 프레임워크 안에는 `Headers/JibroShared.h`가 있습니다.
프레임워크가 밖에 공개하는 이름 목록이고 Swift는 이 파일을 보고 Kotlin 코드를 인식합니다.

```bash
open shared/build/bin/iosSimulatorArm64/debugFramework/JibroShared.framework/Headers/JibroShared.h
```

파일 안의 `swift_name("...")` 부분이 Swift에서 쓸 이름입니다.
예를 들어 거리 계산 함수는 이렇게 나옵니다.

```objc
+ (double)distanceInMetersLat1:(double)lat1 lon1:(double)lon1 lat2:(double)lat2 lon2:(double)lon2
    __attribute__((swift_name("distanceInMeters(lat1:lon1:lat2:lon2:)")));
```

헤더를 보며 Kotlin 코드가 Swift에서 어떻게 보이는지 정리하면 아래와 같습니다.

| Kotlin (shared) | Swift에서 보이는 모습 |
|---|---|
| 최상위 함수 `distanceInMeters(...)` (`DistanceUtil.kt`) | `DistanceUtilKt.distanceInMeters(lat1:lon1:lat2:lon2:)` |
| `interface StationRepository` | `protocol StationRepository` |
| 생성자 `StationSearchUseCase(stationRepository)` | `StationSearchUseCase(stationRepository:)` |
| `operator fun invoke(lat, lng)` | `invoke(lat:lng:)` |
| `List<SubwayStation>` | `[SubwayStation]` (Swift 배열) |
| `SubwayStation?` | `SubwayStation?` (옵셔널) |
| `Double`, `String` | `Double`, `String` |

## 첫 빌드 확인

iOS 앱 폴더는 아래처럼 구성했습니다.

```
jibrro/iosApp/
├── project.yml           ← XcodeGen 설정 (이 파일로 Xcode 프로젝트를 만듦)
├── iosApp.xcodeproj/     ← 생성된 Xcode 프로젝트 (저장소에 함께 올림)
└── iosApp/
    ├── JibroApp.swift    ← 앱 시작점 (Android의 Application + MainActivity)
    └── ContentView.swift ← 화면
```

UI는 아직 Android와 맞추지 않고 `shared`의 거리 계산 함수만 불러 화면에 띄워 봤습니다.
시뮬레이터에서 실행하니 아래처럼 정상적으로 동작했습니다.

![iOS 시뮬레이터에서 실행한 Jibro 화면. shared 모듈(Kotlin)이 계산한 모란↔단대오거리 거리 2701m가 표시됨](/uploads/1796819632576-kmp-part3-ios-distance.png)

## 정리

- `shared`를 Xcode에 붙이는 방법 중 별도 도구가 필요 없는 직접 연동을 골랐습니다.
- Xcode 빌드 단계에서 `embedAndSignAppleFrameworkForXcode`를 실행하고 Framework Search Paths와 Other Linker Flags를 설정했습니다.
- Gradle이 프로젝트 전체를 다룰 수 있도록 User Script Sandboxing을 꺼야 합니다.
- Kotlin 코드가 Swift에서 어떤 이름으로 보이는지는 프레임워크 헤더의 `swift_name`으로 확인할 수 있습니다.
