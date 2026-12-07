---
title: "기존 안드로이드 프로젝트 KMP로 iOS까지 확장하기 - Android Studio에서 준비"
description: "기존 안드로이드 스튜디오에서 KMP 확장을 위한 준비 과정을 실제 코드 기반으로 설명한 글입니다."
pubDate: 2026-12-07T12:02:49Z
category: insight
tags: []
aiPreview: "기존 Android 앱 Jibro에 KMP를 붙이는 첫 단계로, 버전 카탈로그에 kotlin-multiplatform과 android-kmp-library 플러그인을 등록하고 settings.gradle.kts에 shared 모듈을 추가했습니다. shared 모듈은 Android 타깃 하나와 iOS 타깃 두 개(iosArm64, iosSimulatorArm64)로 구성하고 compileSdk를 앱과 같은 값으로 맞췄습니다. 앱은 implementation(project(\":shared\"))로 의존하고, 패키지 이름을 그대로 두어 기존 import를 고치지 않고 코드를 옮겼습니다."
---

1편에서는 "로직은 shared에서 공유하고, 화면과 기기 기능은 플랫폼에 맡긴다"는 이론을 봤습니다.
이번에는 그 이론을 기존 Android 앱에 실제로 적용한 과정입니다.

전체 구조도: 무엇이 바뀌었는가?
[전]                                   [후]
jibrro/                                 jibrro/
└── app/   ← 모든 코드가 여기         ├── app/      ← 화면, 위치, 알림, 데이터 읽기
                                        │    └── implementation(project(":shared"))
                                        └── shared/   ← 순수 로직 (Android + iOS)
                                             └── src/commonMain/
                                                  ├── data/model/SubwayStation.kt
                                                  ├── domain/repository/StationRepository.kt
                                                  ├── domain/usecase/GetClosestStationUseCase.kt
                                                  ├── domain/usecase/StationSearchUseCase.kt
                                                  └── util/DistanceUtil.kt

큰 흐름은 네 단계입니다.

1. Gradle에 KMP 플러그인을 등록하고 `shared` 모듈을 만든다
2. 옮길 코드를 고른다
3. 옮기다가 걸리는 JVM·Android 전용 코드를 고친다
4. Android 앱과 iOS 프레임워크 양쪽에서 빌드되는지 확인한다

1단계 : Gradle에 KMP 붙이기
1-1 버전 카탈로그에 플러그인 등록
- 버전 카탈로그(gradle/libs.versions.toml)는 프로젝트에서 쓰는 라이브러리·플러그인 버전을 한곳에 모아 둔 파일입니다. 여기에 두 줄을 추가했습니다.
[plugins]
kotlin-multiplatform = { id = "org.jetbrains.kotlin.multiplatform", version.ref = "kotlin" }
android-kmp-library  = { id = "com.android.kotlin.multiplatform.library", version.ref = "agp" }

플러그인	하는 일
kotlin-multiplatform	한 모듈을 여러 플랫폼(Android, iOS)용으로 빌드할 수 있게 해 줍니다
android-kmp-library	그 KMP 모듈을 Android 라이브러리로도 만들어 줍니다. Android Gradle Plugin이 KMP용으로 제공하는 새 방식입니다

- 두 플러그인은 version.ref로 기존 Kotlin, AGP 버전을 그대로 따라갑니다. 앱 모듈과 shared 모듈의 Kotlin·AGP 버전이 어긋나지 않게 하기 위해서입니다.

1-2 모듈 등록
// settings.gradle.kts
include(":shared")
- 이 한 줄이 있어야 Gradle이 shared 폴더를 프로젝트의 모듈로 인식합니다.

1-3 shared 모듈 설정 파일 구성
`shared/build.gradle.kts` 내용은 1편에서 한 줄씩 해설했습니다. 2편에서는 "이 파일을 만들었다"는 사실과 핵심만 짚으면 충분합니다.

- Android 타깃 1개(`androidLibrary`) + iOS 타깃 2개(`iosArm64`, `iosSimulatorArm64`)
- iOS용 프레임워크 이름은 `JibroShared`
- `compileSdk`는 앱 모듈과 같은 값으로 맞춥니다. Jibro는 나중에 Play 스토어 요구사항 때문에 앱과 `shared` 모두 36으로 올렸습니다. 한쪽만 올리면 어긋납니다.

1-4 앱에서 shared 쓰기
// app/build.gradle.kts
dependencies {
    implementation(project(":shared"))
}

- 이제 앱 코드는 shared의 클래스를 같은 패키지 이름 그대로 import해서 씁니다. 
- 패키지 이름(com.windrr.jibrro.domain...)을 바꾸지 않았기 때문에 기존 앱 코드의 import 문은 하나도 고치지 않아도 되었습니다. 
- 파일 위치만 옮겨도 컴파일러는 같은 클래스로 봅니다.
