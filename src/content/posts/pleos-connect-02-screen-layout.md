---
title: "Pleos Connect 앱 영역과 반응형 레이아웃"
description: "Pleos Connect에서 앱이 그려지는 영역이 어떻게 정해지고, 내비와 화면을 나누면 무엇이 바뀌는지 에뮬레이터에서 직접 확인한 값으로 정리하고 Compose로 대응한 방법을 기록했습니다."
pubDate: 2026-12-07T12:40:00Z
category: insight
tags: ["pleos", "android-automotive", "aaos", "compose", "android"]
series: pleos-connect
seriesOrder: 2
aiPreview: "Pleos Connect 화면은 Driving View, 상태 바, 앱 영역, 공조·앱 바로 나뉘고 앱은 1682×1210dp 영역에 그려집니다. 내비를 열면 앱 영역이 841dp로 줄고, 이때 Activity가 다시 만들어집니다. 화면을 나눠도 smallestWidth는 1440dp로 그대로이고 앱은 늘 multi-window 모드라서 sw 리소스나 isInMultiWindowMode로는 분할을 알 수 없습니다. 841dp는 Material WindowSizeClass의 Expanded 경계(840dp)도 넘기 때문에 현재 폭 900dp를 기준으로 BoxWithConstraints에서 레이아웃을 나눴습니다."
---

1편에서 Pleos Connect 앱은 화면을 혼자 쓰지 않는다고 적었습니다.
이번 글에서는 앱이 그려지는 영역이 실제로 얼마나 되는지, 내비와 화면을 나누면 무엇이 바뀌는지 에뮬레이터에서 확인한 값으로 정리해 봅니다.
그 값을 보고 Compose 레이아웃을 어떻게 나눴는지도 함께 기록합니다.

## 화면은 네 영역으로 나뉩니다

Pleos Connect Emulator v2.1.0의 화면은 2560×1440이고 160dpi입니다.
160dpi라서 px 값이 그대로 dp 값이 됩니다.

![Pleos Connect 화면에 앱을 띄운 상태. 왼쪽 Driving View 853dp, 위쪽 상태 바 90dp, 오른쪽 앱 영역 1682×1210dp, 아래쪽 공조·앱 바 140dp를 빨간 점선으로 표시](/uploads/pleos-connect-02-wide.png)

| 영역 | 크기 | 설명 |
| --- | --- | --- |
| Driving View | 853 × 1300 | 속도, 기어, 차량 상태. 항상 왼쪽에 떠 있습니다 |
| 상태 바 | 1707 × 90 | 앱 영역 위쪽에만 있습니다 |
| 앱 영역 | 1682 × 1210 | 내 앱이 그려지는 곳 |
| 공조·앱 바 | 2560 × 140 | 화면 맨 아래 |

앱 영역 오른쪽 끝에는 세로 점 세 개(⋮)로 된 핸들이 있습니다.
이 핸들을 왼쪽으로 끌면 내비가 열리면서 앱 영역이 나뉩니다.

## 내비를 열면 앱 영역이 절반이 됩니다

핸들을 끌어 내비를 열면 화면이 세 칸이 됩니다.

![내비를 연 상태. Driving View 853dp, 우리 앱 841dp, 내비 841dp가 나란히 있음](/uploads/pleos-connect-02-split.png)

Driving View는 그대로 853dp이고 나머지를 우리 앱과 내비가 841dp씩 나눠 씁니다.
두 칸 사이에는 24dp 간격이 있고 그 자리에 핸들이 옮겨 와 있습니다.
높이는 1210dp로 바뀌지 않습니다.

![핸들을 끌어 내비를 열었다가 다시 닫는 과정. 전환 중에는 앱 아이콘만 보이는 흐린 화면이 잠깐 나온 뒤 좁은 화면 배치로 다시 그려짐](/uploads/pleos-connect-02-split.gif)

전환하는 동안에는 시스템이 앱 아이콘만 있는 흐린 화면을 잠깐 보여 줍니다.
그 사이에 앱이 새 크기로 다시 그려집니다.
화면을 나누는 비율은 시스템이 정하고 앱이 고를 수는 없었습니다.
앱에서 NaviHelper로 내비 화면을 요청할 때도 마찬가지로, 우리 앱은 닫히지 않고 시스템이 정한 비율대로 화면을 나눠 씁니다.

## 시스템이 알려 주는 값을 직접 확인했습니다

레이아웃 기준을 정하기 전에 앱이 실제로 받는 Configuration 값을 먼저 확인했습니다.
아래 명령어로 화면에 떠 있는 태스크마다 크기와 모드를 볼 수 있습니다.

```bash
adb shell dumpsys activity activities | grep -E "\* Task\{|bounds="
```

내비를 열었을 때의 출력을 줄이면 아래와 같습니다.

```text
* Task{... A=...:ai.umos.maps.android.navigation.app ... mode=multi-window ...}
    bounds=[1718,90][2559,1300]
* Task{... A=...:com.windrr.hyundae ... mode=multi-window ...}
    bounds=[853,90][1694,1300]
* Task{... A=...:ai.umos.drivingview ... mode=multi-window ...}
    bounds=[0,0][853,1300]
```

Driving View도 별도의 앱 태스크로 떠 있고 우리 앱과 내비까지 세 태스크가 모두 multi-window 모드입니다.
같은 출력에서 앱의 Configuration 값을 넓은 화면과 비교하면 이렇습니다.

| 값 | 넓은 화면 | 내비와 나눈 화면 |
| --- | --- | --- |
| 폭 (`screenWidthDp`) | 1682dp | 841dp |
| 높이 (`screenHeightDp`) | 1210dp | 1210dp |
| 최소 폭 (`smallestScreenWidthDp`) | 1440dp | 1440dp |
| 방향 (`orientation`) | land | port |
| 윈도 모드 | multi-window | multi-window |

## 흔히 쓰는 기준이 맞지 않았습니다

표를 보면 휴대폰이나 태블릿에서 화면 크기를 나눌 때 쓰던 기준이 여기서는 잘 맞지 않습니다.

`sw600dp` 같은 리소스 한정자는 최소 폭을 봅니다.
그런데 최소 폭은 화면을 나눠도 1440dp 그대로라서 분할 여부를 알려 주지 못합니다.

`isInMultiWindowMode`도 쓸 수 없습니다.
Pleos에서는 Driving View 옆에 떠 있는 것만으로 이미 multi-window라서 넓은 화면에서도 true입니다.

Material의 WindowSizeClass는 현재 폭을 보지만 경계가 문제였습니다.
폭 840dp 이상을 Expanded로 보는데, 나눈 화면의 폭이 841dp라서 넓은 화면과 같은 Expanded로 분류됩니다.
1dp 차이로 두 상태가 구분되지 않습니다.

방향은 바뀌기는 하지만 기기를 돌린 것이 아니라 폭이 높이보다 작아져서 port가 된 것입니다.
방향을 보고 레이아웃을 바꾸면 의도와 다른 이유로 분기하게 됩니다.

## 현재 폭 900dp를 기준으로 나눴습니다

그래서 앱이 지금 받은 폭을 직접 보고 나누기로 했습니다.
기준은 900dp로 잡았습니다.
나눈 화면(841dp)과 넓은 화면(1682dp) 사이에서 나눈 화면 쪽에 여유를 조금 둔 값입니다.

Compose에서는 `BoxWithConstraints`로 현재 영역의 폭을 받아 분기합니다.

```kotlin
@Composable
fun HomeScreen(state: HomeUiState /* ... */) {
    // 내비와 화면을 나눠 쓰면 폭이 841dp로 줄어든다 → 세로 배치
    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        if (maxWidth < NARROW_WIDTH) {
            NarrowHome(state /* ... */)
        } else {
            WideHome(state /* ... */)
        }
    }
}

private val NARROW_WIDTH = 900.dp
```

`BoxWithConstraints`는 화면 전체가 아니라 이 컴포저블이 받은 영역을 기준으로 합니다.
그래서 Pleos처럼 앱 영역이 화면의 일부일 때도 그대로 맞습니다.

좁은 화면에서는 단순히 카드를 줄이지 않고 보여 줄 것 자체를 줄였습니다.
넓은 화면에서 오른쪽에 따로 있던 날씨 카드는 한 줄짜리 막대로 바꿨습니다.
가로로 놓였던 카드는 세로로 쌓았고 우선순위가 낮은 카드 하나는 좁은 화면에서 아예 뺐습니다.
1편에서 적은 Pleos 디자인 가이드처럼 운전 중에 한눈에 읽혀야 해서 폭이 절반이 되면 정보도 줄이는 편이 맞다고 봤습니다.

## 화면을 나눌 때마다 Activity가 다시 만들어집니다

화면을 나누거나 되돌릴 때 앱이 어떻게 반응하는지는 이벤트 로그로 확인했습니다.
아래 명령어로 Activity가 만들어지고 사라지는 시점을 볼 수 있습니다.

```bash
adb logcat -b events -d | grep -E "wm_relaunch|wm_on_(create|destroy)_called"
```

```text
I wm_relaunch_resume_activity: [10,185811684,1000067,com.windrr.hyundae/.MainActivity,80]
I wm_on_destroy_called: [185811684,com.windrr.hyundae.MainActivity,performDestroy,0]
I wm_on_create_called: [185811684,com.windrr.hyundae.MainActivity,performCreate,36]
```

내비를 열 때와 닫을 때 모두 Activity가 destroy된 뒤 다시 create됐습니다.
폭이 바뀌는 Configuration 변경이라서 `configChanges`를 따로 선언하지 않았다면 기기를 돌릴 때와 같은 일이 일어납니다.

```mermaid
graph LR
    A[핸들을 끌어 내비 열기] --> B[시스템이 앱 태스크 크기 변경<br/>1682dp → 841dp]
    B --> C[Configuration 변경<br/>Activity 재생성]
    C --> D[ViewModel 상태는 유지]
    D --> E[BoxWithConstraints<br/>maxWidth 841dp]
    E --> F[좁은 화면 배치로 그림]
```

운전자는 주행 중에도 내비를 수시로 열고 닫습니다.
화면 상태를 Composable 안에만 들고 있으면 그때마다 입력하던 값이나 보던 위치가 사라집니다.
화면 상태는 ViewModel에 두고 선택한 탭처럼 Composable에만 필요한 작은 상태는 `rememberSaveable`로 남겼습니다.
에뮬레이터에서는 핸들을 끌었다 놓는 것만으로 이 경우를 바로 확인할 수 있습니다.

## 정리

- 앱 영역은 넓은 화면 1682×1210dp, 내비와 나누면 841×1210dp이고 비율은 시스템이 정합니다.
- 최소 폭은 늘 1440dp이고 앱은 늘 multi-window라서 `sw` 한정자나 `isInMultiWindowMode`로는 분할을 알 수 없습니다.
- 841dp는 WindowSizeClass의 Expanded(840dp 이상)에 들어가므로 현재 폭을 직접 보고 기준을 정하는 편이 안전합니다.
- 화면을 나눌 때마다 Activity가 다시 만들어지니 상태는 ViewModel이나 `rememberSaveable`에 둡니다.

### 참고

- [Pleos Connect SDK 문서](https://document.pleos.ai/en/api-reference/connect-sdk-pleos/)
- [Android Developers: Use window size classes](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes)
- [Android Developers: Multi-window support](https://developer.android.com/develop/ui/compose/layouts/adaptive/support-multi-window-mode)
