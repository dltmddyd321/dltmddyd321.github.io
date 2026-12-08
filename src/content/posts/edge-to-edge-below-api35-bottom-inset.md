---
title: "API 35 미만에서도 하단 버튼이 Navigation Bar에 가려진 이유"
description: "edge-to-edge가 강제되는 API 35 이상만 하단 inset을 처리해 두었는데, 공통 함수가 모든 버전에서 decor fitting을 끄고 있어 API 34 이하 화면의 하단 CTA가 Navigation Bar 아래로 들어간 문제를 정리한 기록입니다."
pubDate: 2026-12-08T03:00:00Z
category: dev-log
tags: ["android", "kotlin", "ui", "edge-to-edge", "windowinsets"]
aiPreview: "API 35 이상에서만 content에 하단 padding을 주도록 해 두었는데, Navigation Bar 색을 맞추는 공통 함수가 버전과 관계없이 setDecorFitsSystemWindows(false)를 호출하고 있어 API 34 이하 화면도 사실상 edge-to-edge였습니다. inset을 처리하지 않는 FrameLayout 화면에서 하단 CTA가 가려졌고, 화면을 시스템 바 아래로 그리게 만드는 바로 그 함수에서 34 이하일 때 하단 처리도 같이 하도록 묶었습니다. API 29 이하는 legacy systemWindowInsets에 키보드 높이가 섞여 있어 하단을 0으로 만들지 않고 Navigation Bar 높이만 뺐습니다."
---

구독 화면 하단의 CTA 버튼이 Navigation Bar에 반쯤 가려진다는 제보를 받았습니다.
예전에 하단 버튼이 잘리는 문제를 한 번 고친 적이 있어서 같은 문제가 다시 생긴 줄 알았는데, 이번에는 원인이 달랐습니다.
같은 실수를 반복하지 않으려고 기록해봅니다.

## 지난번에 고친 것

Android 15(API 35)부터는 targetSdk를 올리면 edge-to-edge가 강제됩니다.
앱 화면이 Status Bar와 Navigation Bar 아래까지 그려지기 때문에 하단 inset만큼 직접 띄워야 합니다.

그래서 앱 전체에 공통 처리를 하나 넣어 두었습니다.
모든 Activity의 content 영역에 하단 inset만큼 padding을 주는 방식입니다.

그런데 이렇게 하니 `fitsSystemWindows="true"`를 쓰는 화면에서는 하단이 두 번 빠졌습니다.
content가 한 번 띄우고, 루트 레이아웃이 같은 inset을 받아서 한 번 더 띄운 겁니다.
Navigation Bar 위에 같은 높이의 빈 띠가 생겼습니다.

이때는 content에서 padding을 준 뒤 하위 뷰에 넘기는 inset의 하단 값을 0으로 바꿔서 해결했습니다.
여기서 하나 헷갈렸던 점은 `navigationBars` 타입만 0으로 바꾸면 효과가 없다는 것입니다.
`fitsSystemWindows`를 처리하는 쪽은 예전 방식의 `systemWindowInsets`를 읽기 때문에 둘 다 바꿔야 했습니다.

```kotlin
// 의사코드
fun padContentBottom(content: View) {
    content.onApplyInsets { insets ->
        val bars = insets.systemBars
        content.paddingBottom = bars.bottom
        insets.copy(
            navigationBarsBottom = 0,
            systemWindowInsetsBottom = 0
        )
    }
}
```

문제는 이 처리를 API 35 이상에서만 돌게 해 두었다는 점입니다.
"edge-to-edge가 강제되는 건 35부터니까, 그 아래는 시스템이 알아서 띄워 준다"고 생각했습니다.

## 이번에 잘린 이유

제보받은 기기는 API 35 미만이었습니다.
코드를 따라가 보니 그 전제가 이미 깨져 있었습니다.

다크 테마에 맞춰 Navigation Bar 색을 정리하면서 화면마다 호출하는 공통 함수를 만들었는데, 그 함수 첫 줄이 이랬습니다.

```kotlin
// 의사코드
fun applyNavBarPolicy(window: Window) {
    WindowCompat.setDecorFitsSystemWindows(window, false)
    // Navigation Bar 색, 아이콘 톤 설정 ...
}
```

`setDecorFitsSystemWindows(window, false)`는 버전과 관계없이 화면을 시스템 바 아래까지 그리게 만듭니다.
API 34 이하에서도 이 함수를 거친 화면은 사실상 edge-to-edge 상태였습니다.

정리하면 이렇습니다.

| API | 시스템 바 아래로 그림 | 하단 padding | 결과 |
|---|---|---|---|
| 35 이상 | 강제 | 공통 처리 | 정상 |
| 34 이하 | 공통 함수가 켬 | 없음 | 하단이 가려짐 |

`fitsSystemWindows` 루트를 쓰는 화면은 루트가 스스로 띄우기 때문에 티가 안 났습니다.
구독 화면은 스크롤 영역 위에 하단 CTA를 겹쳐 올리는 평범한 FrameLayout이라 inset을 아무도 처리하지 않았고, 그래서 이 화면에서 먼저 드러났습니다.

지난번 수정이 이 경우를 막지 못한 이유도 같습니다.
이중 적용을 막는 함수는 API 35 미만에서 바로 return하도록 되어 있었습니다.

## 고친 방법

화면을 시스템 바 아래로 그리게 만드는 곳과 다시 띄우는 곳이 서로 다른 조건을 보고 있던 게 근본 원인이었습니다.
그래서 화면을 시스템 바 아래로 그리게 만드는 바로 그 함수 안에서, API 34 이하일 때 하단 처리도 같이 하도록 묶었습니다.

```kotlin
// 의사코드
fun applyNavBarPolicy(window: Window) {
    WindowCompat.setDecorFitsSystemWindows(window, false)
    if (SDK_INT < 35) {
        padContentBottom(window.contentView)
    }
    // Navigation Bar 색, 아이콘 톤 설정 ...
}
```

API 35 이상은 기존 공통 처리가 그대로 맡기 때문에 건드리지 않았습니다.
이 함수를 쓰는 화면은 이제 버전과 관계없이 같은 결과가 나오고 새 화면을 만들 때 따로 챙길 필요도 없습니다.

## 키보드 높이는 남겨야 합니다

API 29 이하에서는 하나 더 조심할 게 있었습니다.

API 30부터는 inset이 타입별로 나뉘어서 시스템 바 inset을 0으로 바꿔도 키보드(IME) inset은 따로 남습니다.
그런데 29 이하의 `systemWindowInsets`는 시스템 바와 키보드 높이가 합쳐진 값 하나입니다.
여기서 하단을 그냥 0으로 바꾸면 키보드가 올라와도 `fitsSystemWindows` 루트가 줄어들지 않고 입력칸이 키보드에 가려집니다.

그래서 29 이하에서는 0 대신 Navigation Bar 높이만 빼고 나머지를 남겼습니다.

```kotlin
// 의사코드
val remainingBottom =
    if (SDK_INT >= 30) 0
    else max(0, insets.systemWindowInsetBottom - bars.bottom)
```

## 정리

- edge-to-edge가 "강제되는 버전"과 실제로 "켜져 있는 버전"은 다를 수 있습니다. `setDecorFitsSystemWindows(false)`를 부르는 순간 모든 버전이 edge-to-edge입니다.
- 화면을 시스템 바 아래로 그리게 만드는 코드와 inset을 처리하는 코드는 같은 곳에 두는 게 안전합니다. 조건이 따로 놀면 한쪽만 바뀌었을 때 바로 틈이 생깁니다.
- inset을 소비할 때 API 29 이하는 키보드 높이가 같은 값에 섞여 있으니 통째로 0으로 만들지 않습니다.
- 아직 API 34 이하 실기기 검증이 남아 있어서 확인되면 결과를 덧붙일 예정입니다.
