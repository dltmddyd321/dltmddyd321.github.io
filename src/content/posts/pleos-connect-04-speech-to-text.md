---
title: "Pleos SpeechToText로 음성 입력 받기"
description: "Pleos SpeechToText SDK를 온디바이스 모드로 붙이면서 확인한 초기화 순서, 한국어 로케일 설정, 말이 끝난 시점을 판단하는 방법을 기록했습니다."
pubDate: 2027-01-02T08:05:00Z
category: insight
tags: ["pleos", "android-automotive", "aaos", "kotlin", "android"]
series: pleos-connect
seriesOrder: 4
aiPreview: "Pleos SpeechToText는 ON_DEVICE, SERVER, HYBRID 세 모드가 있고 온디바이스 모드는 앱 등록 없이 쓸 수 있습니다. 권한은 STT_SERVICE와 RECORD_AUDIO가 모두 필요합니다. 한국어는 Locale.KOREAN이 아니라 Locale.KOREA로 설정해야 온디바이스 엔진이 받아들입니다. 초기화가 비동기라 준비 중과 듣는 중 상태를 나눴고, 최종 결과가 오지 않을 때를 위해 새 글자도 큰 소리도 없는 상태가 1.5초 이어지면 말이 끝난 것으로 처리했습니다. TTS는 온디바이스와 서버 모드의 차이를 짧게 다뤘습니다."
---

Pleos의 SpeechToText는 온디바이스 모드로 쓰면 앱 등록 없이 한국어 음성을 글자로 바꿔 줍니다.
저는 제품명을 말로 입력하는 화면에 이 SDK를 썼습니다.
사용한 버전은 SpeechToText 3.3.1입니다.

![음성 입력 화면. 상태 바에 초록색 마이크 아이콘이 켜져 있고 앱 가운데의 파란 원이 움직이면서 듣는 중이라고 표시됨](/uploads/pleos-connect-04-listening.gif)

녹음이 시작되면 상태 바에 초록색 마이크 아이콘이 켜집니다.
이 아이콘은 시스템이 표시합니다.

## 모드는 세 가지입니다

`SpeechToText`를 만들 때 모드를 정합니다.

| 모드 | `registerApp` | 제가 쓴 곳 |
| --- | --- | --- |
| `ON_DEVICE` | 호출하지 않음 | 음성 입력 화면에 사용 |
| `SERVER` | 호출함 | 초기화와 앱 등록 테스트 |
| `HYBRID` | 호출함 | 모드를 바꿔 보는 임시 화면 |

`SERVER`와 `HYBRID`는 초기화한 뒤 개발자 콘솔에서 받은 Client ID와 Secret으로 `registerApp`을 호출하고 연결을 기다립니다.
개발하던 때에는 콘솔에 음성 기능이 Coming Soon으로 표시되어 있었습니다.
아래 내용은 온디바이스 모드를 기준으로 적었습니다.

## 권한은 두 개가 필요합니다

Manifest에는 Pleos 권한과 안드로이드 마이크 권한을 함께 선언합니다.

```xml
<uses-permission android:name="pleos.car.permission.STT_SERVICE" />
<uses-permission android:name="android.permission.RECORD_AUDIO" />
```

`RECORD_AUDIO`는 휴대폰 앱과 똑같이 실행 중에 사용자에게 물어야 합니다.

![음성 입력 화면 위에 뜬 오디오 녹음 권한 창. 앱 사용 중에만 허용과 허용 안함 두 버튼이 앱 영역 너비에 맞춰 크게 나옴](/uploads/pleos-connect-04-permission.png)

권한 창은 앱 영역 너비에 맞춰 뜨고 버튼도 휴대폰보다 훨씬 큽니다.

에뮬레이터에서는 권한을 허용해도 소리가 들어오지 않을 수 있습니다.
`-allow-host-audio` 옵션을 붙여 실행하셔야 컴퓨터의 마이크가 연결됩니다.

## 초기화가 끝난 뒤에 녹음을 요청합니다

호출 순서는 아래와 같습니다.

```mermaid
graph TD
    A[SpeechToText 생성] --> B[initialize]
    B --> C[setLocale, addListener]
    C --> D{모드}
    D -->|ON_DEVICE| F[request]
    D -->|SERVER, HYBRID| E[registerApp]
    E --> F
    F --> G[onReady: 녹음 시작]
    G --> H[onUpdated: 중간 결과, 최종 결과]
```

`initialize()`의 결과는 콜백으로 오기 때문에 바로 다음 줄에서 `request()`를 호출하면 안 됩니다.

```kotlin
val engine = SpeechToText(context.applicationContext, Mode.ON_DEVICE)

engine.initialize(object : OnInitializeListener {
    override fun onSuccess() {
        engine.setLocale(Locale.KOREA)
        engine.addListener(resultListener)
        engine.request()
    }

    override fun onFailure(errorType: ErrorType) {
        engine.release()
        showError(errorType)
    }
})
```

사용자가 버튼을 누른 시점에 엔진이 아직 준비되지 않았을 수도 있습니다.
그때는 시작 요청을 플래그로 기억해 두었다가 초기화가 끝나면 이어서 녹음을 시작했습니다.
초기화에 실패하면 엔진을 해제해서 다시 시도할 때 새로 만들게 했습니다.

## Locale.KOREAN은 실패했습니다

처음에는 언어를 `Locale.KOREAN`으로 넣었는데 온디바이스 엔진에서 지원하지 않는 로케일이라는 오류가 났습니다.

| 상수 | 값 | 온디바이스 결과 |
| --- | --- | --- |
| `Locale.KOREAN` | `ko` | unsupported locale |
| `Locale.KOREA` | `ko_KR` | 동작 |

이름은 한 글자 차이지만 `KOREAN`에는 국가 코드가 없습니다.
국가 코드까지 들어 있는 `Locale.KOREA`로 바꾸자 인식이 시작됐습니다.

## 준비 중과 듣는 중을 나눕니다

인식 결과와 상태는 `ResultListener`로 들어옵니다.

| 콜백 | 들어오는 시점 |
| --- | --- |
| `onReady` | 엔진이 녹음을 시작했을 때 |
| `onStartedRecognition` | 인식을 시작했을 때 |
| `onUpdated(text, isFinal)` | 중간 결과와 최종 결과가 나왔을 때 |
| `onUpdatedRms(rms)` | 마이크 소리 크기가 바뀔 때 |
| `onEndedRecognition` | 인식이 끝났을 때 |
| `onError(errorType)` | 오류가 났을 때 |

화면에는 `onReady`를 받은 뒤부터 "듣는 중"이라고 표시했습니다.
화면을 열자마자 이 문구를 띄우면 녹음이 시작되기 전에 한 말은 앞부분이 잘립니다.
그전까지는 "준비 중"으로 보여 줍니다.

`onUpdatedRms` 값은 가운데 파란 원의 움직임에 연결했습니다.
값의 범위가 기기마다 달라서 지금까지 들어온 최솟값과 최댓값을 기준으로 0에서 1 사이로 바꿔 썼습니다.

## 말이 끝난 시점을 한 번 더 판단합니다

`onUpdated`의 `isFinal`이 `true`로 오면 그 글자를 최종 결과로 쓰고 끝냅니다.
최종 결과가 늦거나 오지 않을 때를 대비해 조건을 하나 더 두었습니다.

- 인식된 글자가 있습니다.
- 1.5초 동안 새 글자가 들어오지 않았습니다.
- 같은 시간 동안 소리 크기도 기준값 0.35를 넘지 않았습니다.

```kotlin
while (!finished) {
    delay(100)
    val silentFor = System.currentTimeMillis() - lastVoiceAt
    if (transcript.isNotEmpty() && silentFor >= 1_500) {
        finish(transcript)
    }
}
```

`lastVoiceAt`은 새 글자가 들어오거나 소리 크기가 기준값을 넘을 때마다 현재 시각으로 바뀝니다.
글자가 하나도 없을 때는 끝내지 않으므로 말을 꺼내기 전에 잠시 생각해도 화면이 닫히지 않습니다.

화면을 나갈 때는 `removeListener`와 `release()`를 호출해 엔진을 정리합니다.

## TTS도 모드에 따라 달랐습니다

음성 합성 SDK인 TextToSpeech 3.3.1도 모드를 고르고 초기화하는 순서가 같습니다.
온디바이스 모드는 서버 연결이나 앱 등록 없이 차에 들어 있는 엔진으로 읽습니다.
서버 모드는 2026년 11월에 시도했을 때 `PERMISSION_DENIED`가 났습니다.

이 서버 오류는 `onStart`가 불린 다음에 올 수도 있습니다.
그래서 테스트에서는 `onStart`가 아니라 `onDone`까지 와야 성공으로 처리했습니다.

### 참고

- [Pleos Connect SDK 문서](https://document.pleos.ai/en/api-reference/connect-sdk-pleos/)
- [Pleos Playground](https://pleos.ai/playground/develop)
- [Android Developers: Locale](https://developer.android.com/reference/java/util/Locale)
