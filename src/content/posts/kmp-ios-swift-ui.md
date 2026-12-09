---
title: "기존 안드로이드 프로젝트 KMP로 iOS까지 확장하기 - 인터페이스를 구현하고, 비즈니스 로직을 Swift UI와 연결하기"
description: "인터페이스 개념을 Swift 기반에서 구현하고, 역 검색 등 비즈니스 로직을 Swift UI와 연결하여 테스트합니다."
pubDate: 2026-12-09T13:08:13Z
category: dev-log
tags: ["kotlin", "android", "kmp", "ios", "swift", "swiftui"]
series: kmp-ios
seriesOrder: 4
aiPreview: "shared의 Kotlin 인터페이스 StationRepository를 Swift 클래스로 구현해 iOS에서 역 목록을 공급했습니다. 역 데이터는 Android assets의 stationList.json 하나를 iOS 앱 번들에도 그대로 넣었고, Kotlin 클래스는 Codable을 따르지 않아 Swift 구조체로 먼저 읽은 뒤 Kotlin 이니셔라이저로 옮겼습니다. 그 결과 Android와 같은 Kotlin 검색·가까운 역 찾기 코드가 SwiftUI 검색 화면에서 그대로 동작하고, 모란을 검색하면 Android와 같은 두 결과가 나옵니다."
---
이제 `jibrro/iosApp`에 SwiftUI 앱이 생겼고 `shared` 프레임워크가 연결됐습니다.
하지만 화면에는 숫자만 주고받는 함수 하나(`distanceInMeters`)만 썼습니다.
이번에는 이전에 언급했던 인터페이스 방식을 실제로 Swift에서 완성해봅니다.

![shared의 StationRepository 인터페이스를 Android는 Kotlin으로, iOS는 Swift로 구현하고, 그 구현을 shared의 검색·가까운 역 찾기 UseCase에 넘겨 주는 구조](/uploads/1796821867833-kmp-repository-interface.svg)

## 완성 결과 화면

![왼쪽은 거리와 예시 위치에서 가장 가까운 역, 전체 역 785개 목록 화면이고, 오른쪽은 모란으로 검색해 8호선과 수인분당선 두 개가 나온 화면](/uploads/1796820729488-kmp-part4-ios-search.png)

- 왼쪽: Swift가 읽은 역 785개를 Kotlin 코드가 받아 목록을 만들고 예시 위치에서 가장 가까운 역(모란 · 수인분당선)도 찾았습니다.
- 오른쪽: "모란"으로 검색하면 8호선과 수인분당선 두 개가 나옵니다. Android 앱과 같은 결과입니다.

## Kotlin 인터페이스를 Swift로 구현하기

Kotlin의 `interface`는 Swift에서 `protocol`로 보입니다.
그래서 Swift 클래스가 그 프로토콜을 따르기만 하면 됩니다.

`shared/commonMain`의 Kotlin 인터페이스입니다.

```kotlin
interface StationRepository {
    fun getSubwayStations(): List<SubwayStation>
}
```

`iosApp`에서 Swift로 구현한 클래스입니다.

```swift
final class BundleStationRepository: StationRepository {
    private lazy var stations: [SubwayStation] = Self.loadStations()

    func getSubwayStations() -> [SubwayStation] {
        stations
    }
}
```

- 반환 타입 `List<SubwayStation>`은 Swift에서 `[SubwayStation]`입니다.
- `lazy var`는 Kotlin의 `by lazy`와 같습니다. 처음 쓸 때 한 번만 JSON을 읽습니다.

## 지하철역 데이터 파일은 하나로 관리

JSON 파일을 iOS에 복사하지 않고 Android의 `assets` 파일을 iOS 앱 번들에도 그대로 넣었습니다.

```yaml
# iosApp/project.yml
sources:
  - path: iosApp
  - path: ../app/src/main/assets/stationList.json
    buildPhase: resources
```

역 데이터를 고칠 때 한 파일만 고치면 양쪽 앱에 똑같이 반영됩니다.

## JSON을 읽어서 Kotlin 모델로 만들기

Android는 Gson으로 JSON을 읽었지만 Gson은 JVM 전용이라 iOS에서는 쓸 수 없습니다.
그래서 iOS는 Swift 표준 JSON 도구인 `Codable`로 읽습니다.

```swift
// ① JSON 모양 그대로 Swift 구조체로 읽고
private struct StationFile: Decodable {
    let DATA: [Row]
    struct Row: Decodable {
        let line, name, station_nm_chn, station_nm_jpn, station_nm_eng: String
        let fr_code, station_cd, bldn_id: String
        let lat, lng: Double
    }
}

// ② Kotlin 모델(SubwayStation)로 바꿉니다
return file.DATA.map { row in
    SubwayStation(
        line: row.line, name: row.name,
        station_nm_chn: row.station_nm_chn, station_nm_jpn: row.station_nm_jpn,
        station_nm_eng: row.station_nm_eng, fr_code: row.fr_code,
        station_cd: row.station_cd, bldn_id: row.bldn_id,
        lat: row.lat, lng: row.lng
    )
}
```

- 두 단계로 나눌 수밖에 없는 이유는 Kotlin 클래스(`SubwayStation`)가 Swift의 `Codable`을 따르지 않아서 JSON을 바로 담을 수 없기 때문입니다.
- 이 불편함은 나중에 JSON 파싱까지 `shared`로 옮기면(`kotlinx.serialization`) 사라집니다. 그러면 iOS는 파일 내용(문자열)만 넘기면 됩니다.

## Kotlin 공통 로직을 SwiftUI 화면에서 쓰기

```swift
struct ContentView: View {
    private let repository = BundleStationRepository()
    private var search: StationSearchUseCase { StationSearchUseCase(stationRepository: repository) }
    private var closest: GetClosestStationUseCase { GetClosestStationUseCase(stationRepository: repository) }

    @State private var keyword = ""

    private var results: [SubwayStation] {
        search.searchByKeyword(keyword: keyword.trimmingCharacters(in: .whitespaces))
    }

    var body: some View {
        NavigationStack {
            List {
                ...
                if let station = closest.invoke(lat: sample.lat, lng: sample.lng) { ... }
                ForEach(results, id: \.self) { station in StationRow(station: station) }
            }
            .searchable(text: $keyword, prompt: "역 이름 검색")
        }
    }
}
```

| 코드 | 뜻 | Android로 치면 |
|---|---|---|
| `StationSearchUseCase(stationRepository: repository)` | Kotlin UseCase를 Swift 저장소로 생성 | Hilt가 해 주던 일을 직접 |
| `@State private var keyword` | 화면 상태 | `remember { mutableStateOf("") }` |
| `.searchable(text: $keyword)` | 검색창. 입력할 때마다 `keyword`가 바뀌고 화면이 다시 그려짐 | 검색 TextField + recomposition |
| `closest.invoke(lat:lng:)` | Kotlin `operator fun invoke` 호출 (3편 변환 규칙 표에서 본 그대로) | `getClosest(lat, lng)` |
| `ForEach(results, id: \.self)` | 목록 반복. Kotlin 객체도 비교 가능(Hashable)해서 그대로 씁니다 | `LazyColumn` + `items` |

## 정리

- Kotlin `interface`는 Swift `protocol`로 보이고 Swift 클래스로 구현해 `shared`에 넘길 수 있습니다.
- 역 데이터는 Android `assets` 파일 하나를 iOS 앱 번들에도 넣어 함께 씁니다.
- Kotlin 클래스는 `Codable`을 따르지 않아 JSON은 Swift 구조체로 읽은 뒤 Kotlin 이니셔라이저로 옮겼습니다.
- iOS가 새로 만든 것은 역 목록을 읽는 부분뿐이고 검색과 가까운 역 찾기는 Android와 같은 Kotlin 코드가 처리합니다.
