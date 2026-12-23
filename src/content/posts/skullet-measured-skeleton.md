---
title: "Skullet — 실제 화면을 재서 스켈레톤을 그려 주는 라이브러리"
description: "실제 컴포넌트를 측정해 로딩 스켈레톤을 자동으로 그리는 Skullet으로 데모를 만들어 보고, 사용법과 등장 효과, 써 보며 찾은 문제를 정리했습니다."
pubDate: 2026-12-23T01:11:00Z
category: insight
tags: ["skullet", "react", "skeleton-ui", "frontend"]
aiPreview: "Skullet은 샘플 데이터로 실제 컴포넌트를 보이지 않게 그려 크기를 잰 뒤 그 자리에 스켈레톤을 그리는 MIT 라이선스 라이브러리입니다. React, Vue, Svelte와 순수 JavaScript를 지원하고, 스켈레톤 컴포넌트를 따로 만들 필요가 없습니다. 스토어·갤러리·리포트 세 화면짜리 데모에서 색과 등장 효과를 바꿔 가며 시험했습니다. 0.0.3 버전에서는 scale이나 rotate를 쓰는 커스텀 효과가 끝나기 전에 페이지를 떠나면 줄어든 크기가 localStorage에 남아 다음 방문 때 스켈레톤이 찌그러지며, 기본 효과나 translate 효과에서는 나타나지 않았습니다."
---

[Skullet](https://skullet.lochie.me)은 실제 화면의 크기를 재서 로딩 스켈레톤을 자동으로 그려 주는 웹 라이브러리입니다.
스켈레톤용 컴포넌트를 따로 만들지 않아도 됩니다.
가상의 데이터로 화면 세 개짜리 데모를 만들어 직접 돌려 봤습니다.

<figure class="phone-capture">
  <video src="/uploads/1797988500000-skullet-hero.mp4" autoplay muted loop playsinline></video>
  <figcaption>스토어, 갤러리, 리포트 화면이 스켈레톤에서 실제 콘텐츠로 바뀌는 모습</figcaption>
</figure>

영상 속 스켈레톤은 전부 Skullet이 그렸습니다.
높이가 제각각인 카드도, 원형 그래프와 막대그래프도 실제 화면과 같은 자리에 같은 크기로 나옵니다.

## 스켈레톤을 직접 만들 때의 문제

스켈레톤은 보통 실제 화면을 흉내 낸 회색 상자를 손으로 배치해서 만듭니다.
그러면 같은 레이아웃을 두 벌 관리하게 됩니다.
배너 높이를 바꾸거나 섹션 순서를 옮기고 스켈레톤을 그대로 두면, 데이터가 도착하는 순간 화면이 덜컥 움직입니다.

Skullet은 실제 컴포넌트에 샘플 데이터를 넣어 보이지 않게 그립니다.
그 위에 글자 한 줄마다 막대를, 이미지와 버튼마다 블록을 얹습니다.
실제 컴포넌트를 고치면 스켈레톤도 같이 바뀝니다.

아래는 응답이 1.5초 걸릴 때 일반 로딩 애니메이션과 나란히 놓은 영상입니다.

<figure>
  <video src="/uploads/1797988500000-skullet-compare.mp4" autoplay muted loop playsinline></video>
  <figcaption>왼쪽은 로딩 애니메이션, 오른쪽은 Skullet 기본 설정</figcaption>
</figure>

기다리는 시간은 같지만 오른쪽은 배너와 카드가 어디에 놓일지 먼저 보입니다.

## 사용법

React에서는 아래 명령어로 설치하실 수 있습니다.

```sh
npm install skullet
```

컴포넌트를 `Skeleton`으로 감싸고 `data`와 `sample`을 넘깁니다.

```jsx
import { Skeleton } from "skullet/react";
import "skullet/styles.css";

const SAMPLE_WORKS = [
  { id: 1, title: "작품 제목 자리", author: "이름", image: "" },
  { id: 2, title: "작품 제목 자리", author: "이름", image: "" },
];

<Skeleton data={works} sample={SAMPLE_WORKS} label="작품 불러오는 중">
  {(works) => <Gallery works={works} />}
</Skeleton>
```

`data`가 `null`이면 로딩 중으로 보고 스켈레톤을 그립니다.
`sample`은 처음 방문했을 때 크기를 재는 데 쓰는 가짜 데이터라서 개수와 글자 길이를 실제와 비슷하게 맞추시는 편이 좋습니다.
`label`은 스크린 리더가 읽는 문구입니다.
React 19에서는 스타일이 자동으로 들어가고, 제가 쓴 React 18에서는 위처럼 CSS를 직접 import해야 합니다.

이미지에는 `width`와 `height`, 또는 `aspect-ratio`가 있어야 합니다.
원형 그래프처럼 CSS로만 그린 요소는 `skullet-block` 속성을 붙이면 한 덩어리로 그려집니다.

Vue, Svelte, 순수 JavaScript, 웹 컴포넌트용도 같은 패키지에 들어 있습니다.
브라우저의 DOM을 재는 방식이라 Android나 iOS 네이티브 화면에는 쓸 수 없습니다.

## 등장 효과 바꾸기

스켈레톤이 콘텐츠로 바뀌는 방식은 `together`, `sequence`, `sweep`, `smart` 네 가지이고 기본값은 `smart`입니다.
`smart`는 150ms 안에 끝난 로딩에는 스켈레톤을 띄우지 않고, 다시 불러올 때는 짧게 교차시키는 식으로 상황에 따라 고릅니다.

직접 만들 수도 있습니다.
데모에는 네 가지를 만들어 넣었습니다.

<figure>
  <video src="/uploads/1797988500000-skullet-effects.mp4" autoplay muted loop playsinline></video>
  <figcaption>같은 화면에 커스텀 등장 효과 네 가지를 적용한 모습</figcaption>
</figure>

"솟아오르기"는 아래 코드로 만들었습니다.

```jsx
const diagonal = ({ rect, reveal }) =>
  ((rect.top - reveal.top) / Math.max(reveal.height, 1)) * 320 +
  ((rect.left - reveal.left) / Math.max(reveal.width, 1)) * 180;

const rise = {
  hold: 150,
  order: diagonal,
  enter: { transform: "translateY(48px)" },
  duration: 500,
};

<SkulletProvider reveal={rise}>
  <App />
</SkulletProvider>
```

`order`는 조각마다 몇 ms 뒤에 나타날지 돌려주는 함수입니다.
왼쪽 위에서 오른쪽 아래로 갈수록 값이 커져서 대각선으로 물결치듯 나타납니다.
`enter`는 시작할 때의 모습인데 `transform`, `filter`, `clipPath` 등 정해진 속성만 받습니다.

색과 움직임은 `SkulletProvider`의 `theme`으로 라이트와 다크를 따로 정합니다.

## 써 보며 찾은 문제

영상을 녹화하다가 스켈레톤이 찌그러져 나오는 경우를 발견했습니다.

![왼쪽은 카드 이미지가 아래로 갈수록 점점 좁아진 스켈레톤, 오른쪽은 실제 콘텐츠 위에 크기가 57px 어긋났다는 debug 표시가 붙은 화면](/uploads/1797988500000-skullet-squeezed.jpg)

카드 이미지의 폭이 전부 같아야 하는데 왼쪽 화면에서는 제각각입니다.
오른쪽 위의 빨간 표시는 Skullet의 `debug` 옵션이 띄운 것인데, 스켈레톤과 실제 콘텐츠의 높이가 57px 다르다는 뜻입니다.

Skullet은 한 번 보여 준 화면의 모양을 localStorage에 저장했다가 다음 방문 때 스켈레톤으로 씁니다.
글자는 다른 문자로 바꿔 저장하고 레이아웃만 남깁니다.
저장은 콘텐츠가 나타나기 시작할 때 한 번, 잠시 뒤에 한 번 더 일어났습니다.
첫 번째 저장이 등장 애니메이션 도중이라 `scale(0.6)`으로 시작하는 효과에서는 이미지 폭이 60%로 기록됐습니다.
두 번째 저장 전에 페이지를 떠나면 그 값이 그대로 남습니다.

콘텐츠가 나타나고 0.15초 뒤에 페이지를 떠났다가 다시 들어와서 저장된 이미지 폭을 확인했습니다.

| 등장 효과 | 시작 모습 | 다음 방문의 이미지 폭 |
|---|---|---|
| 기본값 | `smart` | 159.5px (정상) |
| 솟아오르기 | `translateY(48px)` | 159.5px (정상) |
| 톡톡 | `scale(0.6)` | 95.7px |
| 흐림에서 선명 | `scale(1.15)`, `blur(16px)` | 183.4px |
| 뒤집기 | `rotateY(80deg)` | 28.4px |

톡톡은 0.5초 뒤에 떠나도 같았고 1.5초를 기다리면 정상으로 저장됐습니다.
직접 효과를 만드신다면 크기를 바꾸지 않는 `translate`나 `filter` 쪽이 안전합니다.
데모에서는 다시 불러올 때마다 `forgetShapes()`로 저장된 모양을 지우게 했습니다.

제가 쓴 버전은 0.0.3이고 npm에 처음 올라온 날은 2026년 10월 26일입니다.
아직 초기 버전이라 서비스에 넣으실 때는 버전을 고정하고 화면 하나에서 먼저 시험해 보시는 편이 좋습니다.

- 홈페이지: [skullet.lochie.me](https://skullet.lochie.me)
- 저장소: [github.com/lochie/skullet](https://github.com/lochie/skullet)
- npm: [npmjs.com/package/skullet](https://www.npmjs.com/package/skullet)
