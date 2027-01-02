---
title: "Pleos NaviHelper와 Fused Location으로 내비, 위치 쓰기"
description: "Pleos NaviHelper로 내비 화면을 열고 도착 이벤트를 받는 방법, Fused Location으로 현재 위치를 가져올 때 권한과 시간 제한을 처리한 방법을 기록했습니다."
pubDate: 2027-01-02T08:10:00Z
category: insight
tags: ["pleos", "android-automotive", "aaos", "kotlin", "android"]
series: pleos-connect
seriesOrder: 5
aiPreview: "Pleos NaviHelper를 쓰면 앱에서 기본 내비 화면을 열고 목적지 도착 같은 이벤트를 받을 수 있습니다. get으로 시작하는 조회 함수도 값을 반환하지 않고 NaviHelperEventListener로 결과를 보냅니다. 좌표만 필요하면 Fused Location을 쓰는데 FUSED_LOCATION은 실행 중에 허용받아야 하는 권한이라, 허용 전에 호출하면 SecurityException으로 앱이 종료됩니다. 콜백은 suspend 함수로 감싸 3초까지만 기다리고, 위치를 받지 못하면 기본 좌표를 쓰게 했습니다."
---

Pleos에서는 앱이 지도를 직접 그리지 않아도 차에 들어 있는 내비를 열고 도착 소식까지 받을 수 있습니다.
이 일을 하는 SDK가 NaviHelper이고 좌표만 필요할 때는 Fused Location을 씁니다.
사용한 버전은 NaviHelper 3.0.5, Fused Location 1.1.3입니다.

![Pleos Connect 에뮬레이터의 기본 내비 화면. 검색창과 현재 위치 표시가 있고 지도 배경은 비어 있음](/uploads/pleos-connect-05-navi.png)

에뮬레이터의 기본 내비입니다.
캡처할 때 지도 배경은 불러와지지 않았지만 현재 위치와 주소는 표시됐습니다.

## 둘 중 무엇을 쓸지

| 필요한 것 | SDK | 권한 |
| --- | --- | --- |
| 내비 화면 열기 | NaviHelper | `NAVI_CUSTOM_MAP` |
| 경로 상태, 도착 이벤트 | NaviHelper | `NAVI_ROUTE` |
| 현재 좌표 | Fused Location | `FUSED_LOCATION` |

권한 이름 앞에는 모두 `pleos.car.permission.`이 붙습니다.
앞의 두 개는 Manifest에 선언만 하면 되고 `FUSED_LOCATION`은 실행 중에 사용자에게 허용받아야 합니다.

## 앱에서 내비 화면 열기

NaviHelper도 초기화가 끝난 뒤에 요청을 보내야 합니다.
첫 번째 람다가 성공, 두 번째 람다가 실패입니다.

```kotlin
fun openMap(context: Context) {
    val helper = NaviHelper(context.applicationContext)
    helper.initialize(
        {
            runCatching {
                helper.requestNavigationScreen(NavigationScreenRequest.Foreground)
            }.onFailure { Log.w(TAG, "내비 화면 요청 실패", it) }
            helper.release()
        },
        {
            Log.w(TAG, "NaviHelper 초기화 실패", it)
            helper.release()
        },
    )
}
```

내비를 열어도 앱은 닫히지 않습니다.
아래처럼 앱과 내비가 화면을 나눠 쓰고 비율은 시스템이 정합니다.

![앱과 내비가 화면을 나눠 쓰는 상태. 왼쪽부터 Driving View, 앱, 내비가 나란히 있음](/uploads/pleos-connect-02-split.png)

이 이미지는 핸들을 끌어 화면을 나눈 모습입니다.
앱 영역의 폭이 841dp로 줄어드니 [2편에서 다룬 반응형 레이아웃](/posts/pleos-connect-02-screen-layout/)이 여기에도 필요합니다.

`NavigationScreenRequest`에는 내비를 앞으로 가져오는 `Foreground` 말고도 여러 화면이 있습니다.

| 값 | 여는 화면 |
| --- | --- |
| `SearchPlace` | 장소 검색 |
| `RecentDestinations` | 최근 목적지 |
| `NearbyChargingStations` | 주변 충전소 |
| `OverviewRoute` | 전체 경로 |
| `EditRoute` | 경로 편집 |

제가 앱에 넣은 것은 `Foreground` 하나이고 나머지는 SDK에 정의된 이름을 옮겼습니다.

## 조회 결과는 리스너로 옵니다

NaviHelper에는 `getCurrentLocationInfo()`, `getRouteStateInfo()`처럼 `get`으로 시작하는 함수가 많습니다.
이름만 보면 값을 돌려줄 것 같지만 반환 타입은 모두 `Unit`입니다.
결과는 `NaviHelperEventListener`의 같은 이름 콜백으로 들어옵니다.

```kotlin
val listener = object : NaviHelperEventListener {
    override fun onCurrentLocationInfo(currentLocationInfo: CurrentLocationInfo) {
        Log.d(TAG, "현재 주소: ${currentLocationInfo.address}")
    }

    override fun onError(errorCode: NaviErrorCode) {
        Log.w(TAG, "조회 실패: $errorCode")
    }
}

helper.addListener(listener)
helper.getCurrentLocationInfo()
```

리스너의 함수에는 모두 기본 구현이 있어서 필요한 것만 재정의하시면 됩니다.
등록은 `initialize()`가 성공한 다음에 합니다.

## 도착 이벤트 받기

목적지에 도착하면 `onDestinationArrived`가 불립니다.

```kotlin
private val naviListener = object : NaviHelperEventListener {
    override fun onDestinationArrived(destinationArrivedInfo: DestinationArrivedInfo) {
        onArrived()
    }
}
```

내비를 보는 동안 앱 화면이 떠 있으리라는 보장이 없어서 이 리스너는 foreground service에 두었습니다.
도착했다고 바로 차에서 내리는 것은 아니므로 [3편에서 읽은 기어 값](/posts/pleos-connect-03-vehicle-sdk/)도 함께 봅니다.
도착 이벤트와 P단 중 어느 쪽이 먼저 올지는 정해져 있지 않아 둘 다 들어왔을 때 처리합니다.

서비스가 끝날 때는 `removeListener`와 `release()`를 호출합니다.

## 현재 좌표는 Fused Location으로

날씨 조회처럼 좌표만 있으면 되는 기능에는 Fused Location을 썼습니다.
`getLastKnownLocation`은 마지막으로 알려진 위치를 한 번 가져오는 함수이고 결과는 역시 콜백으로 옵니다.

코루틴에서 쓰기 쉽도록 suspend 함수로 감쌌습니다.

```kotlin
suspend fun currentLocation(context: Context): LocationData? = withTimeoutOrNull(3_000) {
    val granted = ContextCompat.checkSelfPermission(context, FUSED_LOCATION) ==
        PackageManager.PERMISSION_GRANTED
    if (!granted) return@withTimeoutOrNull null

    val fused = FusedLocation(context).apply { initialize() }
    try {
        suspendCancellableCoroutine { cont ->
            fused.getLastKnownLocation(object : FusedLocationListener {
                override fun onChanged(location: LocationData?) {
                    if (cont.isActive) cont.resume(location)
                }

                override fun onError(exception: Exception) {
                    if (cont.isActive) cont.resume(null)
                }
            })
        }
    } finally {
        fused.release()
    }
}

private const val FUSED_LOCATION = "pleos.car.permission.FUSED_LOCATION"
```

3초 안에 답이 없으면 null을 돌려주고 호출한 쪽에서는 미리 정해 둔 기본 좌표를 씁니다.
시간이 지난 뒤 콜백이 늦게 올 수도 있어서 `cont.isActive`를 확인하고 `resume`을 호출합니다.
어떤 경로로 끝나든 `finally`에서 `release()`가 불립니다.

## 첫 실행에서 앱이 종료됐습니다

처음에는 위 코드에 권한 확인이 없었습니다.
권한을 이미 허용한 상태에서는 드러나지 않다가 앱을 새로 설치하면 첫 실행에서 종료되는 문제였습니다.

홈 화면이 열리면 권한 창이 뜨고 날씨 조회도 함께 시작됩니다.
사용자가 허용을 누르기 전에 위치를 요청하니 SDK가 `SecurityException`을 던졌습니다.

권한 요청은 일반 안드로이드 권한과 같은 방식으로 합니다.

```kotlin
val launcher = rememberLauncherForActivityResult(
    ActivityResultContracts.RequestMultiplePermissions(),
) { result ->
    if (result["pleos.car.permission.FUSED_LOCATION"] == true) onLocationGranted()
}
```

권한이 없으면 SDK를 부르지 않도록 바꾼 뒤에는 새로 설치해도 기본 좌표의 날씨로 홈 화면이 열립니다.

### 참고

- [Pleos Connect SDK 문서](https://document.pleos.ai/en/api-reference/connect-sdk-pleos/)
- [Pleos Playground](https://pleos.ai/playground/develop)
- [Android Developers: Request runtime permissions](https://developer.android.com/training/permissions/requesting)
