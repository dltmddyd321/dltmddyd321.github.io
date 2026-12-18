---
title: "챗GPT 리코 GR 필름 감성 보정 프롬프트 3종"
description: "구도는 그대로 두고 색만 바꾸게 하는 리코 GR 필름 감성 보정 프롬프트 세 가지(포지티브, 네거티브, 따뜻한 필름)와 실제 카페 사진에 적용한 결과를 정리했습니다."
pubDate: 2026-12-18T02:00:00Z
category: ai-lab
tags: ["AI", "Prompt", "Image Editing", "Color Grading", "Ricoh GR"]
aiPreview: "이미지 편집 모델에 구도·물건·글자는 그대로 두고 색만 바꾸라고 못 박은 뒤 리코 GR 필름 모드 색감을 입히는 영어 프롬프트 세 가지입니다. 공통 블록에 LOOK 블록만 갈아 끼우는 구조이고, 포지티브는 청록 그림자와 진한 색, 네거티브는 들린 그림자와 회녹색, 따뜻한 필름은 크림색과 호박색 톤을 냅니다. 카페 사진 한 장에 각각 적용해 보니 크기와 구도는 유지됐지만 포지티브는 손 주름을 다시 그렸고 따뜻한 필름은 손에 주황빛이 돌았습니다. 결과가 어긋났을 때 쓰는 후속 요청 문장도 함께 적었습니다."
---
구도와 물건은 그대로 두고 색만 바꾸라고 못 박으면, 이미지 편집 모델로도 리코 GR 필름 모드 비슷한 색감을 낼 수 있습니다.
카페 사진 한 장에 포지티브, 네거티브, 따뜻한 필름 프롬프트를 각각 한 번씩 적용한 결과가 아래 이미지입니다.

![카페 사진 원본과 포지티브·네거티브·따뜻한 필름 프롬프트 적용 결과 2×2 비교](/uploads/1797557331000-ricoh-film-compare.jpg)

이 글은 인스타그램 @ai.trend.kr 님의 게시글에서 영감을 얻어 직접 테스트해 본 경험을 정리한 것입니다.
@ai.trend.kr 님은 폰으로 찍은 사진을 챗GPT로 리코 GR 감성으로 보정하는 방법을 소개하셨습니다.
사진 종류에 따라 프롬프트를 세 가지로 나눠 쓰는 방식이었습니다.

| 필름 톤 | 어울리는 사진 |
|---|---|
| 포지티브 필름 (쨍함) | 바깥 사진, 흐린 날 사진 |
| 네거티브 필름 (차분함) | 흰 테이블 위 정물 |
| 따뜻한 필름 | 실내, 조명 아래 사진 |

게시글에는 프롬프트 원문이 없었습니다.
댓글을 남기면 DM으로 보내 주는 방식이라 캡션 설명을 바탕으로 프롬프트를 새로 짰습니다.

## 보정 프롬프트에 넣은 것

이미지 편집 모델은 필터처럼 색만 바꾸지 않고 사진을 새로 그립니다.
그래서 "필름 느낌으로"라고만 쓰면 손 모양이나 글자까지 바뀌기 쉽습니다.
프롬프트에는 다섯 가지를 넣었습니다.

| 항목 | 예시 | 효과 |
|---|---|---|
| 바꾸지 말 것 목록 | 얼굴 보정 금지, 글자·로고 유지, 해상도·비율 유지 | 다른 그림이 되는 걸 막음 |
| 영역별 색 지정 | 하이라이트 크림색, 섀도 청록 | 모호한 "따뜻하게"보다 결과가 일정함 |
| 필름 특성 용어 | grain, highlight roll-off, vignette, halation | 필름 느낌을 구체적 요소로 쪼갬 |
| 강도 | 80% strength | 과보정 방지 |
| 피할 것 | 과한 orange-and-teal, HDR look | 실패 패턴을 미리 차단 |

이미지 모델은 색과 필름 용어를 영어로 받을 때 결과가 가장 일정해서 프롬프트도 영어로 썼습니다.
공통 블록은 그대로 두고 `LOOK` 블록만 바꿔 끼우시면 됩니다.

## 포지티브 필름 프롬프트

바깥 사진처럼 색을 선명하게 살리고 싶을 때 쓰는 완성본입니다.

```text
TASK
You are a professional photo color grader. Color-grade the attached photo only. This is a color edit, not a redraw.

PRESERVE (hard rules — do not break any of these)
- Keep the exact composition, framing, crop, aspect ratio, and resolution.
- Keep every object, person, hand, finger, face, and background element exactly as it is. Do not add, remove, move, reshape, or redraw anything.
- Keep all text, logos, labels, and packaging exactly as they are.
- Keep focus and depth of field unchanged. No added blur, bokeh, or sharpening halos.
- No skin smoothing, no beauty retouching, no face changes.
- No borders, frames, watermarks, or added text.

LOOK: Ricoh GR "Positive Film" style — vivid but natural, like slide film
- Contrast: medium-high, punchy midtones, deep but not crushed blacks (keep shadow detail).
- Saturation: noticeably richer than the original, but colors must stay believable. No neon.
- Shadows: cool, slightly cyan/teal tint.
- Highlights: clean and slightly warm, with a soft roll-off. Do not clip skies or white objects.
- Blues and skies: deeper, cleaner cyan-blue.
- Greens: slightly toward teal, not lime.
- Reds and pinks: rich and dense, not orange.
- Yellows: clean and bright, not muddy.
- Skin (if present): natural, slightly warm, never orange or magenta.
- White balance: neutral to very slightly cool overall. Overcast scenes should still look crisp and colorful.

TEXTURE
- Fine, even film grain, visible only on close inspection.
- Very subtle edge vignette (about -5%).
- Optional: barely visible warm halation around the brightest highlights only.

INTENSITY
Apply the look at about 80% strength. The result should look like it was shot on the camera, not filtered afterward.

AVOID
- Instagram-style orange-and-teal overgrading
- HDR look, crunchy local contrast, glowing edges
- Faded or washed-out matte blacks (that belongs to a different look)
- Color banding or posterization

OUTPUT
Return one full image at the same size and aspect ratio as the original.
```

## 네거티브 필름 프롬프트

흰 테이블 위 정물처럼 차분한 사진에 맞습니다.
포지티브 프롬프트에서 `LOOK` 블록을 아래로 바꾸고 `AVOID`의 세 번째 줄을 `- Deep, contrasty blacks or vivid saturated color (that belongs to a different look)`로 바꾸시면 됩니다.

```text
LOOK: Ricoh GR "Negative Film" style — calm, muted, quiet morning light
- Contrast: low and soft. Lift the shadows gently so the darkest areas sit at a soft charcoal, not pure black.
- Saturation: reduced by about 20–30%, colors muted and slightly dusty.
- Whites and bright surfaces: move toward a pale sage-gray or soft cream, never pure digital white.
- Shadows: faint green-cyan tint.
- Highlights: soft, slightly creamy, gentle roll-off.
- Wood, coffee, and warm objects: keep their color but quieter.
- Skin (if present): soft and natural, slightly less saturated.
- Overall mood: still, airy, understated.
```

## 따뜻한 필름 프롬프트

실내 조명 아래에서 찍은 사진용입니다.
마찬가지로 `LOOK` 블록을 바꾸고 `AVOID`의 세 번째 줄을 `- Cold or blue-tinted shadows, or a heavy orange cast over everything`으로 바꾸시면 됩니다.

```text
LOOK: Warm film style — cozy indoor light, like consumer color negative film
- Contrast: medium-low, gentle tone curve.
- White balance: warm, with a soft amber tint, but whites should stay readable as white-ish cream.
- Shadows: warm brown, slightly lifted, never muddy.
- Highlights: soft and slightly faded warm cream, gentle roll-off around lamps and windows.
- Saturation: moderate. Reds, oranges, and wood tones rich; blues and greens slightly subdued.
- Skin (if present): healthy and warm, not orange.
- Overall mood: cozy, nostalgic, evening-at-home.
```

## 실제 사진에 적용한 결과

Wikimedia Commons에 CC BY 2.0으로 올라온 카페 사진을 1536×1024로 줄여서 썼습니다.
OpenAI 이미지 모델(Codex CLI의 `image_gen` 도구)에 같은 입력 사진과 위 프롬프트를 글자 하나 바꾸지 않고 넣었고 프롬프트마다 한 번씩만 생성했습니다.
세 결과 모두 입력과 같은 1536×1024로 나왔고 컵과 손의 위치도 그대로였습니다.

| 프롬프트 | 결과 |
|---|---|
| 포지티브 필름 | 배경 그림자가 짙은 청록으로 내려가고 나무 테이블과 소매 색이 진해졌습니다. 대비가 셋 중 가장 강했습니다. |
| 네거티브 필름 | 그림자가 들리고 채도가 빠져 전체에 회녹색이 돌았습니다. 원본보다 흐린 아침 같은 느낌입니다. |
| 따뜻한 필름 | 컵과 거품이 크림색, 테이블이 호박색으로 바뀌었습니다. 실내 카페 사진이라 셋 중 가장 자연스러웠습니다. |

손 부분을 원본 크기 그대로 잘라 비교하면 차이가 더 잘 보입니다.

![원본과 세 결과의 손과 컵 손잡이 부분 확대 비교](/uploads/1797557331000-ricoh-film-detail.jpg)

포지티브 결과는 손의 주름과 손톱 테두리가 원본보다 또렷해졌습니다.
색만 바꾼 게 아니라 손을 다시 그렸다는 뜻입니다.
따뜻한 필름 결과는 프롬프트에 "not orange"를 넣었는데도 손에 주황빛이 강하게 돌았습니다.
네거티브 결과가 원본의 질감에 가장 가까웠습니다.
라테 거품의 기포 모양도 세 결과 모두 원본과 조금씩 다릅니다.

## 결과가 어긋났을 때

같은 대화에서 이어서 요청하시면 됩니다.

| 문제 | 후속 요청 |
|---|---|
| 물건 모양이나 글자가 바뀜 | `Redo it. The [object/text] changed. Match the original pixels exactly and change color only.` |
| 너무 과함 | `Same look, but reduce the intensity to 50%.` |
| 너무 약함 | `Same look, push it to 100% intensity.` |
| 특정 색이 이상함 | `Keep everything, but make the skin less orange`처럼 문제 색만 지정 |

## 쓰기 전에 알아 둘 것

이미지 편집 모델은 사진을 새로 그리기 때문에 해상도가 떨어지거나 글자, 손가락, 작은 물건이 미묘하게 바뀔 수 있습니다.
같은 프롬프트라도 사진마다 톤이 다르게 나옵니다.
결과는 원본과 나란히 놓고 손가락, 글자, 작은 물건부터 확인하시는 게 좋습니다.
ChatGPT나 Gemini처럼 편집 기능이 있는 모델에서만 쓰실 수 있고 Midjourney처럼 새로 그리기만 하는 모델은 원본을 유지하지 못합니다.
같은 톤을 수십 장에 똑같이 입혀야 한다면 Lightroom 프리셋이나 LUT가 더 확실합니다.
LUT는 ffmpeg로 영상에도 그대로 적용됩니다.

이번 테스트는 사진 한 장에 프롬프트마다 한 번씩 돌린 결과라, 여러 사진에서 일관적인지와 실제 리코 GR 색감에 얼마나 가까운지는 확인하지 않았습니다.

## 출처

- 영감을 준 글: 인스타그램 @ai.trend.kr 님의 리코 GR 감성 보정 게시글 (2026-12-04). 이 글의 프롬프트와 테스트 결과는 이 게시글을 보고 직접 구성하고 실험한 것입니다.
- 테스트 사진: [Warm cup of coffee on a table at a cafe](https://commons.wikimedia.org/wiki/File:Warm_cup_of_coffee_on_a_table_at_a_cafe.jpg) · Shixart1985, Wikimedia Commons · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) (축소 후 색보정, 비교 이미지로 합성)
