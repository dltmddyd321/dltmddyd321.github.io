---
title: "기존 안드로이드 프로젝트 KMP로 iOS까지 확장하기 - Android Studio에서 준비"
description: "기존 안드로이드 스튜디오에서 KMP 확장을 위한 준비 과정을 실제 코드 기반으로 설명한 글입니다."
pubDate: 2026-12-07T12:02:49Z
category: dev-log
tags: ["kotlin", "android", "kmp", "ios"]
series: kmp-ios
seriesOrder: 2
aiPreview: "기존 Android 앱 Jibro에 shared 모듈을 추가하고 순수 로직을 옮긴 과정입니다. 버전 카탈로그에 KMP 플러그인 두 개를 등록하고 app이 shared에 의존하게 했으며, 패키지 이름을 유지해 기존 import는 고치지 않았습니다. 옮기는 중에 Math.toRadians, @Inject, Gson @SerializedName이 JVM 전용이라 막혔고, 각각 Kotlin 표준 라이브러리로 대체, Hilt @Provides로 생성 위치 이동, 파싱 래퍼 분리로 해결했습니다."
---
1편에서는 "로직은 shared에서 공유하고, 화면과 기기 기능은 플랫폼에 맡긴다"는 이론을 봤습니다.
이번에는 그 이론을 기존 Android 앱에 실제로 적용한 과정입니다.

## 무엇이 바뀌었는가

![app 모듈 하나에 있던 코드 중 순수 로직을 shared 모듈의 commonMain으로 옮기고, app이 shared에 의존하게 바꾼 전후 구조](/uploads/1796734462083-kmp-module-before-after.svg)

```
jibrro/
├── app/        ← 화면, 위치, 알림, 데이터 읽기
│   └── implementation(project(":shared"))
└── shared/     ← 순수 로직 (Android + iOS)
    └── src/commonMain/
        ├── data/model/SubwayStation.kt
        ├── domain/repository/StationRepository.kt
        ├── domain/usecase/GetClosestStationUseCase.kt
        ├── domain/usecase/StationSearchUseCase.kt
        └── util/DistanceUtil.kt
```

큰 흐름은 네 단계입니다.

1. Gradle에 KMP 플러그인을 등록하고 `shared` 모듈을 만든다
2. 옮길 코드를 고른다
3. 옮기다가 걸리는 JVM·Android 전용 코드를 고친다
4. Android 앱과 iOS 프레임워크 양쪽에서 빌드되는지 확인한다

## Gradle에 KMP 붙이기

### 버전 카탈로그에 플러그인 등록

버전 카탈로그(`gradle/libs.versions.toml`)는 프로젝트에서 쓰는 라이브러리·플러그인 버전을 한곳에 모아 둔 파일입니다.
여기에 두 줄을 추가했습니다.

```toml
[plugins]
kotlin-multiplatform = { id = "org.jetbrains.kotlin.multiplatform", version.ref = "kotlin" }
android-kmp-library  = { id = "com.android.kotlin.multiplatform.library", version.ref = "agp" }
```

| 플러그인 | 하는 일 |
|---|---|
| `kotlin-multiplatform` | 한 모듈을 여러 플랫폼(Android, iOS)용으로 빌드할 수 있게 해 줍니다 |
| `android-kmp-library` | 그 KMP 모듈을 Android 라이브러리로도 만들어 줍니다. Android Gradle Plugin이 KMP용으로 제공하는 새 방식입니다 |

두 플러그인은 `version.ref`로 기존 Kotlin, AGP 버전을 그대로 따라갑니다.
앱 모듈과 `shared` 모듈의 Kotlin·AGP 버전이 어긋나지 않게 하기 위해서입니다.

### 모듈 등록

```kotlin
// settings.gradle.kts
include(":shared")
```

이 한 줄이 있어야 Gradle이 `shared` 폴더를 프로젝트의 모듈로 인식합니다.

### shared 모듈 설정 파일 구성

`shared/build.gradle.kts` 내용은 1편에서 한 줄씩 해설했습니다.
2편에서는 이 파일을 만들었다는 사실과 핵심만 짚으면 충분합니다.

- Android 타깃 1개(`androidLibrary`) + iOS 타깃 2개(`iosArm64`, `iosSimulatorArm64`)
- iOS용 프레임워크 이름은 `JibroShared`
- `compileSdk`는 앱 모듈과 같은 값으로 맞춥니다. Jibro는 나중에 Play 스토어 요구사항 때문에 앱과 `shared` 모두 36으로 올렸습니다. 한쪽만 올리면 어긋납니다.

### 앱에서 shared 쓰기

```kotlin
// app/build.gradle.kts
dependencies {
    implementation(project(":shared"))
}
```

이제 앱 코드는 `shared`의 클래스를 같은 패키지 이름 그대로 import해서 씁니다.
패키지 이름(`com.windrr.jibrro.domain...`)을 바꾸지 않았기 때문에 기존 앱 코드의 import 문은 하나도 고치지 않아도 되었습니다.
파일 위치만 옮겨도 컴파일러는 같은 클래스로 봅니다.

## 무엇을 옮길지 선택하기

무엇을 `shared`로 옮길지는 해당 코드가 Android나 JVM에만 있는 것을 쓰는지가 기준이 됩니다.

| 옮긴 것 (shared) | 이유 |
|---|---|
| `SubwayStation` (역 데이터 모델) | 값만 담은 클래스 |
| `StationRepository` (역 목록 인터페이스) | "역 목록이 필요하다"는 약속만 있음 |
| `StationSearchUseCase` (역 검색) | 문자열 비교뿐 |
| `GetClosestStationUseCase` (가까운 역) | 거리 계산 + 최솟값 찾기뿐 |
| `distanceInMeters` (거리 계산) | 수학 계산뿐 |

| 남긴 것 (app) | 이유 |
|---|---|
| 역 목록 저장소 구현 | Android `assets` 폴더의 JSON 파일을 읽음 (Android `Context` 필요) |
| JSON 파싱 (`StationListWrapper`) | Gson 라이브러리 사용 (JVM 전용) |
| 위치, 알림, 위젯, 화면 | 플랫폼 API |

인터페이스(`StationRepository`)는 `shared`로 옮기고 구현은 `app`에 남겼습니다.
1편에서 본 인터페이스 방식을 그대로 적용한 것입니다.

## 옮기다가 걸린 세 가지

보기에는 전부 순수 Kotlin이었는데 실제로는 JVM·Android 전용이 숨어 있었습니다.
`commonMain`에서는 이런 것들이 컴파일 에러를 냅니다.

### 거리 계산의 Math.toRadians — Java 표준 라이브러리

변경 전(`app`) 코드입니다.

```kotlin
val R = 6371000.0
val dLat = Math.toRadians(lat2 - lat1)
val dLon = Math.toRadians(lon2 - lon1)
val a = sin(dLat / 2).pow(2.0) +
    cos(Math.toRadians(lat1)) *
    cos(Math.toRadians(lat2)) * ...
```

`shared/commonMain`으로 옮긴 뒤의 코드입니다.

```kotlin
val earthRadiusMeters = 6_371_000.0
val radiansPerDegree = PI / 180.0
val dLat = (lat2 - lat1) * radiansPerDegree
val dLon = (lon2 - lon1) * radiansPerDegree
val a = sin(dLat / 2).pow(2.0) +
    cos(lat1 * radiansPerDegree) *
    cos(lat2 * radiansPerDegree) * ...
```

- `Math`는 Java의 클래스입니다. Android는 JVM 위에서 돌아가므로 당연히 있지만 iOS에는 Java가 없습니다.
- `sin`, `cos`, `PI`는 Kotlin 표준 라이브러리(`kotlin.math`)라 어디서든 동작합니다.
- 재미있는 점은 원래 코드도 `sin`, `cos`는 이미 `kotlin.math`를 쓰고 있었다는 것입니다. 딱 `Math.toRadians` 하나만 Java였습니다. 이런 부분은 눈으로 찾기 어렵고 옮겨서 컴파일해 봐야 드러납니다.
- 이 기회에 `R` 같은 한 글자 변수명도 의미가 보이는 이름으로 바꿨습니다.

### UseCase의 @Inject constructor — JVM용 의존성 주입 어노테이션

변경 전(`app`) 코드입니다.

```kotlin
import javax.inject.Inject

class StationSearchUseCase @Inject constructor(
    private val stationRepository: StationRepository
) { ... }
```

`shared/commonMain`으로 옮긴 뒤의 코드입니다.

```kotlin
// import 없음

class StationSearchUseCase(
    private val stationRepository: StationRepository
) { ... }
```

- `@Inject`는 Hilt가 이 클래스를 자동으로 만들 수 있게 붙이는 표시입니다.
- 그런데 `javax.inject`는 JVM 라이브러리라 `commonMain`에서 쓸 수 없습니다. 무엇보다 공통 코드는 Hilt를 몰라야 합니다. iOS에는 Hilt가 없기 때문입니다.
- 그래서 어노테이션을 지우고 Hilt가 있는 `app` 쪽에서 직접 만들어 주는 방식으로 바꿨습니다.

```kotlin
// app/.../domain/di/UseCaseModule.kt (Hilt 모듈, app에 있음)
@Provides
fun provideStationSearchUseCase(repository: StationRepository): StationSearchUseCase {
    return StationSearchUseCase(repository)
}

@Provides
fun provideGetClosestStationUseCase(repository: StationRepository): GetClosestStationUseCase {
    return GetClosestStationUseCase(repository)
}
```

전에는 클래스가 Hilt에게 자신을 만들어 달라고 요청했다면, 이제는 Hilt 쪽이 공통 클래스를 가져다 만들어 줍니다.

### 역 모델의 Gson @SerializedName — JVM용 JSON 라이브러리

변경 전에는 `app/SubwayStation.kt` 한 파일에 두 클래스가 같이 있었습니다.

```kotlin
import com.google.gson.annotations.SerializedName

data class SubwayStation(
    val line: String,
    val name: String,
    ...
)

data class StationListWrapper(
    @SerializedName("DATA")
    val data: List<SubwayStation>
)
```

옮긴 뒤에는 두 클래스를 나눠서 모델만 `shared`로 보냈습니다.

```kotlin
// shared/commonMain/SubwayStation.kt
data class SubwayStation(
    val line: String,
    val name: String,
    ...
)

// app/StationListWrapper.kt (app에 남김)
data class StationListWrapper(
    @SerializedName("DATA")
    val data: List<SubwayStation>
)
```

- 역 모델 파일 안에 JSON 파싱용 래퍼 클래스가 같이 들어 있었고 그 래퍼가 Gson 어노테이션을 쓰고 있었습니다.
- Gson은 JVM 전용 라이브러리라 파일을 통째로 옮기면 에러가 납니다.
- 그래서 모델(공통)과 파싱 방식(플랫폼)을 분리했습니다. 모델만 `shared`로, 파싱 래퍼는 `app`에 두었습니다.
- 나중에 JSON 파싱까지 공유하고 싶다면 KMP를 지원하는 `kotlinx.serialization`으로 바꾸면 됩니다. 지금은 작게 옮기는 것이 목표라 분리만 했습니다.

세 가지를 모아 보면 해결 방식이 각각 다릅니다.

| 걸린 곳 | 정체 | 해결 |
|---|---|---|
| `Math.toRadians` | Java 표준 라이브러리 | Kotlin 표준 라이브러리(`PI`)로 직접 계산 |
| `@Inject` | JVM 의존성 주입 어노테이션 | 어노테이션을 지우고 `app`의 Hilt 모듈에서 생성 |
| Gson `@SerializedName` | JVM JSON 라이브러리 | 파싱 래퍼를 `app`에 분리 |

## 정리

- KMP 플러그인 두 개를 버전 카탈로그에 등록하고 `shared` 모듈을 만들어 `app`이 의존하게 했습니다.
- 패키지 이름을 그대로 두어 기존 import를 고치지 않고 코드를 옮겼습니다.
- Android나 JVM에만 있는 것을 쓰지 않는 순수 로직만 `shared`로 옮겼습니다.
- 숨어 있던 JVM 전용 코드는 대체하거나, 바깥으로 밀어내거나, 쪼개서 해결했습니다.

이제 다음 게시글에서는 iOS 프로젝트는 어떻게 준비하고, 최초 빌드 상태부터 확인해보도록 하겠습니다.
