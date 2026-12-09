---
title: "기존 안드로이드 프로젝트 KMP로 iOS까지 확장하기 - XCode 프로젝트에서 Shared 활용"
description: "Xcode에서 안드로이드 프로젝트에서 이미 구현한 shared 모듈을 어떻게 활용하고 그 빌드 결과를 확인해봅니다."
pubDate: 2026-12-09T12:33:58Z
category: insight
tags: []
---

- 앞선 글에서는 다음과 같은 내용들을 다루고 진행했습니다.
- `shared` 모듈에 역 모델, 역 검색, 가까운 역 찾기, 거리 계산을 옮겼습니다.
- `shared/build.gradle.kts`에 iOS 타깃(프레임워크 이름 `JibroShared`)을 등록해 두었습니다.
- 하지만 실제로 iOS용으로 빌드해 본 적도, 그 결과를 쓸 **iOS 앱도 아직 없습니다.** 3편의 목표는 이 빈칸을 채우는 것입니다.
- 이제 walking skeleton으로 Xcode 프로젝트를 생성하여 Shared 모듈을 활용할 준비가 되었는지와 빌드 테스트를 진행해봅니다.

Android 개념에서 비교한 iOS 개념
Android	iOS	설명
Android Studio	Xcode	개발 도구(IDE)
Gradle (build.gradle.kts)	Xcode 프로젝트 (.xcodeproj)	빌드 설정을 담는 곳
모듈	타깃(Target)	빌드되는 단위
AndroidManifest.xml	Info.plist	앱 정보와 권한 선언
applicationId	Bundle Identifier	앱의 고유 ID
Jetpack Compose	SwiftUI	선언형 UI 프레임워크
assets 폴더	앱 번들(Bundle) 리소스	앱에 포함되는 파일
Android 에뮬레이터	iOS 시뮬레이터	테스트용 가상 기기
adb	xcrun simctl	에뮬레이터·시뮬레이터 명령줄 도구

- 참고로 Xcode의 "타깃"은 KMP Gradle 설정의 "타깃(iosArm64 등)"과 이름만 같고 다른 개념입니다. 
- UI 개념 자체를 KMP에서 공유할 수는 없습니다. Swift UI를 통해 iOS 앱을 구현합니다.
Jetpack Compose (Kotlin)
@Composable
fun Greeting(name: String) {
    Column {
        Text("안녕하세요")
        Text(name)
    }
}

SwiftUI (Swift)
struct Greeting: View {
    let name: String
    var body: some View {
        VStack {
            Text("안녕하세요")
            Text(name)
        }
    }
}

Compose	SwiftUI
@Composable 함수	View를 따르는 struct
Column / Row / Box	VStack / HStack / ZStack
remember { mutableStateOf() }	@State
LazyColumn	List

##Shared 프레임 워크를 Xcode에 연결
- Xcode 프로젝트가 없어도 Gradle 명령 하나로 shared를 iOS 프레임워크로 만들 수 있습니다.
./gradlew :shared:linkDebugFrameworkIosSimulatorArm64

- Xcode가 프레임워크를 가져오는 방법에는 3가지가 존재합니다.
방식	어떻게	장점	단점
직접 연동 (KMP 공식 기본)	Xcode 빌드 단계에서 Gradle을 실행해 프레임워크를 만들고 연결	추가 도구가 필요 없고, Kotlin을 고치면 Xcode 빌드 때 자동 반영	iOS 빌드마다 Gradle이 함께 돈다
CocoaPods	KMP가 Pod 패키지를 만들어 주고 Podfile로 연결	기존에 CocoaPods를 쓰는 팀에 익숙함	CocoaPods 자체를 설치·관리해야 함
Swift Package Manager	프레임워크를 XCFramework로 만들어 패키지로 배포	iOS 팀이 Kotlin 빌드 없이 쓸 수 있음	배포 절차가 따로 필요
- 코코아팟(CocoaPods)은 iOS 및 macOS 앱 개발(Swift, Objective-C 프로젝트)에서 외부 라이브러리(의존성)를 쉽게 추가하고 관리해 주는 도구입니다.
- Jibro는 혼자 개발하고 Android·iOS 코드가 한 저장소에 있으므로 직접 연동이 가장 단순합니다.

## 직접 연동의 원리
Xcode에서 빌드 버튼
   │
   ├① 빌드 단계 스크립트(Run Script) 실행
   │    ./gradlew :shared:embedAndSignAppleFrameworkForXcode
   │    → 지금 빌드 대상(시뮬레이터인지 실기기인지, Debug인지 Release인지)에 맞는
   │      JibroShared.framework를 만들어 정해진 폴더에 둔다
   │
   ├② Swift 코드 컴파일
   │    import JibroShared → 프레임워크 검색 경로(Framework Search Paths)에서 찾는다
   │
   └③ 링크 → 앱 완성

- 핵심은 embedAndSignAppleFrameworkForXcode라는 Gradle 작업입니다. 
- 이 작업은 Xcode가 넘겨 주는 환경 정보(빌드 설정, 대상 기기 종류)를 읽고 그에 맞는 프레임워크를 골라서 만듭니다. 
- 위에서 직접 돌린 linkDebugFrameworkIosSimulatorArm64를 Xcode가 상황에 맞게 대신 골라 주는 것이라고 보면 됩니다.
- Xcode 프로젝트에 필요한 설정은 세 가지입니다.
설정	값	역할
Run Script 빌드 단계	./gradlew :shared:embedAndSignAppleFrameworkForXcode	Swift 컴파일 전에 프레임워크를 만든다
Framework Search Paths	shared/build/xcode-frameworks/$(CONFIGURATION)/$(SDK_NAME)	Swift가 import JibroShared를 찾을 곳
Other Linker Flags	-framework JibroShared	최종 앱에 프레임워크를 연결

경고 : 최신 Xcode는 빌드 스크립트가 프로젝트 밖 파일을 만지지 못하게 막는 샌드박스(User Script Sandboxing)가 켜져 있습니다. Gradle은 프로젝트 전체를 읽고 써야 하므로 이 설정을 꺼야 합니다. KMP를 처음 붙일 때 가장 흔하게 막히는 곳입니다.

## Swift에서는 Kotlin이 어떻게 보이는가?
- Kotlin 코드를 Swift에서 부를 때는 이름과 타입이 조금씩 바뀝니다. 헤더 파일을 통해 확인이 가능합니다.
- 만든 프레임워크 안에 Headers/JibroShared.h가 있습니다. 프레임워크가 밖에 공개하는 이름 목록이고, Swift는 이 파일을 보고 Kotlin 코드를 인식합니다.
open shared/build/bin/iosSimulatorArm64/debugFramework/JibroShared.framework/Headers/JibroShared.h
- 파일 안의 swift_name("...") 부분이 Swift에서 쓸 이름입니다. 예를 들어 거리 계산 함수는 이렇게 나옵니다.
+ (double)distanceInMetersLat1:(double)lat1 lon1:(double)lon1 lat2:(double)lat2 lon2:(double)lon2
    __attribute__((swift_name("distanceInMeters(lat1:lon1:lat2:lon2:)")));

코드 변환 규칙을 비교해봤을 때 아래와 같이 나오네요.
Kotlin (shared)	Swift에서 보이는 모습
최상위 함수 distanceInMeters(...) (DistanceUtil.kt)	DistanceUtilKt.distanceInMeters(lat1:lon1:lat2:lon2:)
interface StationRepository	protocol StationRepository
생성자 StationSearchUseCase(stationRepository)	StationSearchUseCase(stationRepository:)
operator fun invoke(lat, lng)	invoke(lat:lng:)
List<SubwayStation>	[SubwayStation] (Swift 배열)
SubwayStation?	SubwayStation? (옵셔널)
Double, String	Double, String

- 구현된 파일 구조는 아래처럼 됩니다.
jibrro/iosApp/
├── project.yml                ← XcodeGen 설정 (이 파일로 Xcode 프로젝트를 만듦)
├── iosApp.xcodeproj/          ← 생성된 Xcode 프로젝트 (저장소에 함께 올림)
└── iosApp/
    ├── JibroApp.swift         ← 앱 시작점 (Android의 Application + MainActivity)
    └── ContentView.swift      ← 화면

- UI 통일 작업 없이 일단 거리 측정 비즈니스 로직을 구현하여 실행해보니 다음과 같이 정상 동작하는 것이 확인됩니다.
![kmp-part3-ios-distance.png](/uploads/1796819632576-kmp-part3-ios-distance.png)
