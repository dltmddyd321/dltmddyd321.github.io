---
title: "웹에서는 보이는 일정이 앱에서만 안 보였던 이유"
description: "카테고리 식별자에 들어 있던 대괄호 하나 때문에, 특정 카테고리의 일정이 Android 앱에 한 번도 동기화되지 않고 있었습니다."
pubDate: 2026-12-14T09:00:00Z
category: dev-log
tags: ["android", "okhttp", "retrofit", "url-encoding", "sync"]
aiPreview: "외부 캘린더 연동을 복원할 때 생기는 카테고리는 식별자에 대괄호가 들어가는데, OkHttp addPathSegment와 Retrofit @Path는 대괄호를 인코딩하지 않습니다. 서버 앞단의 Tomcat이 이 요청을 400으로 거절했고, 앱은 실패한 카테고리만 조용히 건너뛰고 동기화를 성공으로 기록해 수개월 동안 아무도 몰랐습니다. 기기 DB와 네트워크 로그로 특정 카테고리만 400이 나는 것을 찾았고, 응답이 API 에러가 아닌 Tomcat 기본 에러 페이지라는 점이 결정적 단서였습니다. 식별자를 직접 퍼센트 인코딩해 encoded 경로로 넣도록 고치자 누락된 일정이 모두 내려왔습니다."
---

"웹과 앱에서 같은 계정으로 로그인했는데 보이는 일정이 다르다"는 문의가 들어왔습니다.
웹 캘린더에는 12월 일정이 빼곡한데, 앱에는 매년 반복되는 생일 몇 개만 떠 있었습니다.
데이터가 빠지는 종류의 버그라 가볍게 넘길 수 없었고 원인이 꽤 의외의 곳에 있어서 기록해봅니다.

## 동기화 로직을 의심하기 전에 기기 DB부터

처음엔 동기화 로직이나 서버 응답을 의심했습니다.
다만 추측으로 코드를 뒤지기보다, 기기에 실제로 무엇이 저장돼 있는지부터 보기로 했습니다.
디버그 빌드라 `run-as`로 앱 데이터베이스를 꺼내 바로 조회할 수 있었습니다.

```
adb exec-out run-as <패키지명> cat databases/<DB 파일> > local.db
sqlite3 local.db "select category, count(*) from block group by category"
```

카테고리 목록은 웹과 똑같이 들어와 있었습니다.
그런데 웹에서 일정이 가장 많이 보이던 카테고리 하나가 앱에서는 블럭 0개였습니다.
카테고리는 있는데 내용물만 한 번도 내려오지 않은 상태였습니다.

## 그 카테고리만 400

앱은 카테고리마다 "이 카테고리의 기간 내 일정을 달라"는 요청을 하나씩 보냅니다.
디버그 빌드의 OkHttp 로그를 보니 나머지는 전부 200인데, 두 카테고리만 매번 400이었습니다.

```
--> GET /categories/[restored]calendar@example.com/events?...
<-- 400 (text/html)
```

실패한 두 카테고리에는 공통점이 있었습니다.
외부 캘린더 연동을 복원하면서 만들어진 카테고리라 식별자가 대괄호로 시작했습니다.

결정적인 단서는 응답 본문이었습니다.
서버가 평소 돌려주는 JSON 에러가 아니라 `HTTP Status 400 – Bad Request`라는 Tomcat 기본 에러 페이지가 왔습니다.
요청이 API 로직까지 가지도 못하고 웹서버 단계에서 거절됐다는 뜻입니다.

Tomcat은 URL 경로에 인코딩되지 않은 `[`, `]`가 있으면 요청을 400으로 막습니다.
같은 요청을 대괄호만 `%5B`, `%5D`로 바꿔 직접 호출해 보니 200과 함께 웹에서 보이던 일정이 전부 내려왔습니다.

## 라이브러리가 알아서 인코딩해 준다는 착각

URL을 만드는 쪽은 OkHttp의 `addPathSegment`였습니다.
이름만 보면 넣은 문자열을 경로 세그먼트에 맞게 인코딩해 줄 것 같지만 실제로는 RFC상 경로에 허용되는 문자는 그대로 둡니다.
`#`이나 공백은 바꿔 주는데 `[`, `]`, `@`는 손대지 않습니다.

아래 코드로 바로 확인할 수 있습니다.

```kotlin
val base = "https://example.com/".toHttpUrl()

base.newBuilder()
    .addPathSegment("[restored]a@b.com#x")
    .build()
// https://example.com/[restored]a@b.com%23x

base.newBuilder()
    .addEncodedPathSegment("%5Brestored%5Da%40b.com")
    .build()
// https://example.com/%5Brestored%5Da%40b.com
```

Retrofit의 `@Path`도 같습니다.
경로 파라미터를 인코딩하긴 하지만 대괄호는 대상이 아니라서 식별자를 `@Path`로 넘기는 다른 API들도 같은 카테고리에서는 똑같이 실패할 수 있는 상태였습니다.

URL 스펙만 보면 라이브러리가 틀린 건 아닙니다.
문제는 클라이언트 라이브러리가 허용하는 범위와 서버가 받아 주는 범위가 서로 달랐다는 점입니다.

## 몇 달 동안 아무도 몰랐던 이유

400이 나는데도 티가 나지 않았던 건 동기화가 실패를 처리하는 방식 때문이었습니다.
카테고리 하나가 실패하면 그 카테고리만 건너뛰고 다음으로 넘어갔고 전체 동기화는 성공으로 기록됐습니다.

```
for (category in categories) {
    val response = fetchEvents(category) ?: continue   // 실패하면 조용히 다음으로
    save(response)
}
markSynced()
```

사용자 입장에선 에러 메시지도 없고 앱은 정상적으로 동기화를 마쳤다고 알고 있습니다.
데이터가 없는 게 아니라 "원래 없는 것"처럼 보이니 신고가 들어오기 전까지는 드러날 수가 없었습니다.

## 수정

식별자를 경로에 넣을 때 직접 퍼센트 인코딩하고 이미 인코딩된 값이라고 알려 주는 쪽으로 바꿨습니다.

```kotlin
fun String.encodePathSegment(): String =
    URLEncoder.encode(this, Charsets.UTF_8.name()).replace("+", "%20")

// OkHttp
builder.addEncodedPathSegment(categoryId.encodePathSegment())

// Retrofit
@DELETE("categories/{id}")
fun delete(@Path("id", encoded = true) id: String): Call<Unit>
```

`URLEncoder`는 원래 폼 인코딩용이라 공백을 `+`로 바꿉니다.
경로에서는 `+`가 공백으로 해석되지 않으므로 `%20`으로 한 번 더 바꿔 줘야 합니다.

일정 조회뿐 아니라 식별자를 경로에 넣는 카테고리 API를 전부 같은 방식으로 맞췄습니다.
수정한 빌드를 같은 계정으로 실행하니 그 카테고리 요청이 200으로 바뀌었고 블럭이 0개에서 수백 개로 늘면서 웹과 같은 일정이 앱 캘린더에 그대로 나타났습니다.

## 정리

- OkHttp `addPathSegment`와 Retrofit `@Path`는 `[`, `]`, `@` 같은 문자를 인코딩하지 않습니다. 외부에서 들어온 식별자를 경로에 넣는다면 직접 인코딩하고 encoded 경로로 넘기는 편이 안전합니다.
- 응답 본문이 서버의 JSON이 아니라 웹서버 기본 에러 페이지라면, 요청이 API까지 도달하지 못한 것입니다. 원인 범위가 크게 좁혀집니다.
- 실패를 조용히 건너뛰는 처리는 에러를 데이터 누락으로 바꿔 숨깁니다. 최소한 어떤 단위가 실패했는지는 남겨야 합니다.
- "보이는 데이터가 다르다"류의 문의는 코드보다 기기에 저장된 데이터와 네트워크 로그를 먼저 보는 게 빨랐습니다.
