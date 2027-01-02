---
title: "Pleos Vehicle SDK로 기어, 트렁크, 좌석 상태 읽기"
description: "Pleos Vehicle SDK로 기어와 트렁크, 좌석 상태를 구독해 Compose 화면에 반영한 방법과, 에뮬레이터의 Virtual Console에서 값을 바꿔 가며 확인한 결과를 기록했습니다."
pubDate: 2027-01-02T08:00:00Z
category: insight
tags: ["pleos", "android-automotive", "aaos", "kotlin", "android"]
series: pleos-connect
seriesOrder: 3
aiPreview: "Pleos Vehicle SDK는 기어, 문, 좌석 값을 리스너로 넘겨주고 권한은 CAR_DRIVE, CAR_DOORS, CAR_SEATS로 나뉩니다. 트렁크는 DoorValue.REAR 영역의 문으로 읽고, 열림 여부는 영역별 최솟값과 비교해 판단합니다. 값은 StateFlow로 모으고 아직 받지 못한 값은 null로 두어 화면에서 숨겼습니다. 테스트는 에뮬레이터 8088 포트의 Virtual Console에서 했고, 기어를 D로 바꾸면 앱 영역이 주행 중 사용 불가 화면으로 덮였습니다. 좌석 착석 값은 에뮬레이터에서 반대로 들어왔습니다."
---

Pleos Vehicle SDK를 붙이면 기어를 바꾸거나 트렁크를 여는 순간 앱 화면도 함께 바뀝니다.
값을 반복해서 조회할 필요 없이 리스너를 등록해 두면 SDK가 바뀐 값을 넘겨줍니다.
이번 글에서는 기어, 트렁크, 좌석 세 가지를 읽는 방법과 에뮬레이터에서 값을 바꿔 가며 확인한 내용을 적어 봅니다.

![트렁크를 연 상태의 Pleos Connect 화면. 왼쪽 Driving View에는 트렁크를 닫으라는 안내가 뜨고, 오른쪽 앱의 상단 표시는 P 주차 중과 트렁크 열림으로 바뀌어 있음](/uploads/pleos-connect-03-trunk-open.png)

빨간 네모로 표시한 부분이 Vehicle SDK로 받은 값입니다.
왼쪽 Driving View의 트렁크 안내는 시스템이 따로 그립니다.

## 읽을 값마다 권한이 다릅니다

사용한 SDK 버전은 Vehicle 2.3.2입니다.
읽는 권한은 `CAR_`로, 제어하는 권한은 `CONTROL_CAR_`로 시작합니다.

| 읽는 값 | 권한 |
| --- | --- |
| 기어, 주행 거리 | `pleos.car.permission.CAR_DRIVE` |
| 문, 트렁크 | `pleos.car.permission.CAR_DOORS` |
| 좌석 착석 | `pleos.car.permission.CAR_SEATS` |
| 차대번호 등 차량 정보 | `pleos.car.permission.CAR_INFO` |

필요한 권한을 선언하지 않고 호출하면 `SecurityException`이 발생합니다.
그렇다고 모두 선언해 두기보다는 실제로 읽는 값의 권한만 남기시는 편이 좋습니다.

## 기어 구독하기

`Vehicle` 객체를 만들어 `initialize()`를 호출한 뒤 기어 리스너를 등록합니다.

```kotlin
private val gearListener = object : GearSelectionListener {
    override fun onSelected(gear: VehicleGear?) {
        _status.update { it.copy(gear = gear) }
    }

    override fun onFailed(e: Exception) {
        Log.w(TAG, "기어 구독 실패", e)
    }
}

val vehicle = Vehicle(context).apply {
    initialize()
    getGear().registerGearSelection(gearListener)
}
```

주차 상태는 `gear == VehicleGear.GEAR_PARK`로 확인합니다.

한 번만 읽을 때는 `getCurrentGearSelectionState`를 쓰면 됩니다.
다만 `initialize()` 직후에는 차량 서비스 연결이 끝나지 않아 호출이 실패할 수 있습니다.
테스트 코드에서는 1초 간격으로 세 번까지 다시 시도하게 했습니다.

## 트렁크는 뒤쪽 문입니다

트렁크는 문의 한 영역으로 들어 있습니다.
`checkDoorPositionCapabilities`를 호출하면 차가 지원하는 문 영역과 영역별 값 범위를 받습니다.
그중 `DoorValue.REAR`가 들어 있는 영역이 트렁크입니다.

```kotlin
val door = vehicle.getDoor()

door.checkDoorPositionCapabilities(
    { _, bounds ->
        bounds.forEach { (area, areaBounds) ->
            if (DoorValue.REAR in area.values) {
                door.registerDoorPosition(area, trunkListener(areaBounds))
            }
        }
    },
    { e -> Log.w(TAG, "문 위치 지원 여부 확인 실패", e) },
)

private fun trunkListener(bounds: AreaBounds<Int>) = object : DoorPositionListener {
    override fun onPositionUpdated(position: Int?) {
        position ?: return
        _status.update { it.copy(trunkOpen = position > bounds.minValue) }
    }

    override fun onFailed(e: Exception) {
        Log.w(TAG, "문 위치 구독 실패", e)
    }
}
```

문 상태는 열림과 닫힘이 아니라 정수 위치로 들어옵니다.
닫힌 위치를 0이라고 가정하지 않고 영역의 `minValue`보다 크면 열린 것으로 봤습니다.
운전석 문은 같은 코드에서 `DoorValue.ROW_1_LEFT`를 찾으면 됩니다.

## 모르는 값은 null로 둡니다

받은 값은 `StateFlow` 하나에 모아 Compose에서 구독합니다.

```kotlin
data class VehicleStatus(
    val gear: VehicleGear? = null,      // null = 아직 모름
    val trunkOpen: Boolean? = null,     // null = 트렁크 신호 없음
)
```

`trunkOpen`의 기본값을 `false`로 두면 신호를 받기 전에도 화면에 트렁크 닫힘이 표시됩니다.
차가 그 값을 지원하지 않을 때도 마찬가지입니다.
그래서 값이 null이면 표시 자체를 숨겼습니다.

화면이 사라질 때는 등록한 리스너를 모두 해제하고 `vehicle.release()`를 호출합니다.
문 리스너는 해제할 때도 영역이 필요해서 등록할 때 영역과 리스너를 Map에 함께 보관했습니다.

## Virtual Console은 브라우저로 엽니다

1편에서 소개한 Virtual Console은 에뮬레이터 안에서 도는 웹 페이지입니다.
Android Studio의 Extended Controls를 찾아봐도 나오지 않습니다.
아래 명령어로 포트를 연결한 뒤 브라우저에서 `http://localhost:8088`을 여시면 됩니다.

```bash
adb forward tcp:8088 tcp:8088
```

![브라우저에서 연 Virtual Console. 위쪽은 주행 화면과 속도, 기어 표시이고 아래쪽은 가속과 브레이크, 공조, 문과 트렁크, 창문을 조작하는 패널](/uploads/pleos-connect-03-virtual-console.png)

오른쪽 위 패널에서 기어를, BODY 패널에서 트렁크와 문을 바꿉니다.
왼쪽의 Emulation Controls를 누르면 좌석 착석을 포함한 48개 항목이 나옵니다.

같은 일을 HTTP 요청으로도 할 수 있어서 값을 여러 번 바꿔 볼 때 편합니다.

```bash
# 기어를 D로
curl -X PUT "http://localhost:8088/vehicle/gear?gear=Drive"

# 트렁크 열기
curl -X PUT "http://localhost:8088/vehicle/body?trunk=1"

# 조수석에 사람이 앉은 상태로
curl -X PUT "http://localhost:8088/vehicle/seat?kind=occupied&area=passenger&value=true"
```

이때 브라우저 탭은 열어 두셔야 합니다.
콘솔 페이지가 1초마다 접속 신호를 보내는데 이 신호가 끊기면 요청에 `emulator_inactive` 오류가 돌아옵니다.

AAOS에서 쓰는 `adb shell cmd car_service inject-vhal-event`도 시도했지만 이 에뮬레이터에서는 `requires non-user build` 오류로 막혔습니다.

## D로 바꾸면 앱이 가려집니다

![기어를 P에서 D로 바꿨다가 다시 P로 돌리는 과정. D가 되면 앱 영역 전체가 흐려지면서 주행 중에는 사용할 수 없다는 문구가 나오고, P로 돌아오면 보던 화면이 다시 나타남](/uploads/pleos-connect-03-gear.gif)

기어를 D로 바꾸자 앱 영역 전체가 흐려지고 "주행 중에는 사용할 수 없습니다."라는 문구가 떴습니다.
앱에는 이런 화면을 띄우는 코드가 없습니다.
P로 돌리면 보던 화면이 그대로 다시 나타납니다.

그래서 기어 값을 받아도 D에서 보여 줄 화면을 앱이 따로 그릴 일은 없었습니다.
기어 값은 주차했는지 확인하는 용도로만 썼습니다.

## 좌석 값은 반대로 들어왔습니다

좌석 착석도 문과 비슷하게 `checkSeatOccupancyCapabilities`로 지원하는 영역을 확인하고 `registerSeatOccupancy`로 구독합니다.
값은 `Boolean?`이고 `true`인 좌석 수를 세어 동승자 수의 기본값으로 씁니다.
운전석인 `SeatValue.ROW_1_LEFT`는 빼고 셉니다.

그런데 Virtual Console에서 좌석을 하나씩 바꿔 보니 수가 거꾸로 움직였습니다.

| 콘솔에서 앉은 것으로 둔 좌석(운전석 제외) | 앱이 센 `true` 수 |
| --- | --- |
| 조수석, 뒷좌석 왼쪽 | 2 |
| 조수석 | 3 |
| 없음 | 4 |

모두 비웠을 때 4가 나왔고 한 명씩 앉힐수록 줄었습니다.
첫 줄만 봤다면 맞게 동작한다고 생각했을 것입니다.

앱 코드에는 값을 뒤집는 부분이 없습니다.
SDK와 차량 서비스, 콘솔 중 어디에서 뒤집히는지는 찾지 못했고 실제 차에서 어떤 값이 오는지도 확인하지 못했습니다.
앱에서 값을 다시 뒤집으면 실제 차에서는 틀릴 수 있으니 코드에는 손대지 않았습니다.
동승자 수는 화면에서 직접 고칠 수 있고 한번 고친 값은 센서 값이 덮어쓰지 않습니다.

### 참고

- [Pleos Connect SDK 문서](https://document.pleos.ai/en/api-reference/connect-sdk-pleos/)
- [Pleos Playground](https://pleos.ai/playground/develop)
