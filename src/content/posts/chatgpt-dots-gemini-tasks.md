---
title: "ChatGPT Dots와 Gemini Tasks 비교"
description: "2026년 12월 2일 같은 날 확대 출시된 ChatGPT Dots와 Gemini Tasks를 실행 환경, 반복 작업, 연결 앱, 승인 범위, 제공 지역 기준으로 비교했습니다."
pubDate: 2026-12-17T02:10:00Z
category: ai-lab
tags: ["AI", "Agent", "ChatGPT", "Gemini", "OpenAI", "Google"]
aiPreview: "ChatGPT Dots와 Gemini Tasks는 둘 다 일을 맡기면 클라우드에서 혼자 계속 진행하는 백그라운드 에이전트입니다. 2026년 12월 2일 OpenAI와 Google이 같은 날 확대 출시를 발표했고, Dots는 Plus 이상 유료 플랜에 전 세계로, Gemini Tasks는 190개 국가·지역에 무료로 풀렸습니다. 실행 환경, 반복 작업 관리, 연결 앱, 사람 승인이 필요한 동작, 전화 기능을 표로 비교하고, 공식 문서로 확인하지 못한 수치는 따로 표시했습니다."
---
ChatGPT Dots와 Gemini Tasks는 둘 다 질문에 답하는 챗봇이 아니라 일을 맡기면 클라우드에서 혼자 계속 진행하는 백그라운드 에이전트입니다.
"매일 아침", "매주 월요일"처럼 반복 일정을 걸어 두면 대화창을 닫아도 알아서 실행하고 결과나 중요한 변화가 생기면 먼저 알려줍니다.
2026년 12월 2일 OpenAI와 Google이 같은 날 확대 출시를 발표했습니다.

Gemini Tasks는 할일 앱 Google Tasks와 다른 서비스입니다.
Gemini 앱에 추가된 에이전트 모드로, 2026년 5월 I/O에서 "Gemini Spark"라는 이름으로 발표됐다가 11월에 이름이 바뀌었습니다.
오히려 Google Tasks는 Gemini Tasks가 연결해서 쓰는 앱 중 하나입니다.

Dots가 처음 발표된 DevDay 내용은 [OpenAI DevDay 2026 정리](/posts/openai-devday-2026-recap/)에 따로 적어 두었습니다.

## 한눈에 비교

| 항목 | ChatGPT Dots | Gemini Tasks |
|---|---|---|
| 형태 | ChatGPT 안의 상시 에이전트 | Gemini 앱의 Task 모드 (Chat 옆에 추가) |
| 첫 발표 | 2026-09 DevDay | 2026-05 I/O (Gemini Spark) |
| 12월 2일 발표 | Plus, Pro, Business 플랜에 전 세계 제공, EEA·영국·스위스 포함 | 190개 국가·지역 무료 제공(단계적), 유럽 제외 |
| 실행 환경 | 전용 클라우드 컴퓨터와 브라우저 | 원격 브라우저·원격 컴퓨터, 데스크톱은 로컬 Chrome도 가능 |
| 반복 작업 관리 | 대화로 요청, ChatGPT의 Scheduled에서 관리 | 대화로 요청, Scheduled 탭에서 일시정지·재개 |
| 이벤트 트리거 | 공식 자료에 언급 없음 | 메일을 전달하면 작업 생성(미국), Gmail 조건 감시는 Pro/Ultra (2차 출처) |
| 연결 앱 | Google·Microsoft·iCloud 메일과 캘린더, Drive, Slack, OpenTable, Instacart, Figma, Atlassian, 플러그인 1만 개 이상 | Gmail, Calendar, Drive, Docs, Keep, Google Tasks, Maps, Flights, Hotels, Google Pay, 서드파티, 사용자 MCP 서버 |
| 동시 실행 | 공식 수치 없음, Plus는 일일 작업 한도 있음 | 최대 15개 |
| 반드시 승인받는 동작 | 이메일 발송, 모든 구매(Wallet, 미국 한정), 저장된 로그인 사용 | 메시지 발송, 데이터 삭제, 구매·결제, 웹 폼 제출 (2차 출처) |
| 전화 | 사용자가 dot에게 거는 방향만 | 미국 업체에 직접 전화해 예약 |

## ChatGPT Dots

dot마다 자기 클라우드 컴퓨터가 있고 연결한 앱을 넘나들며 맥락을 기억합니다.
OpenAI 발표문은 이렇게 설명합니다.

> "Your dot has its own cloud computer, works across the apps you choose to connect, and remembers context..."

대화가 끝난 뒤에도 일을 이어가고 연결된 정보를 먼저 훑어본 뒤 도울 일을 제안하기도 합니다.
작업 화면은 사용자가 직접 볼 수 있습니다.
"Take over"로 조작을 넘겨받았다가 "Return control"로 다시 돌려줄 수 있습니다.

로컬 컴퓨터 접근은 기본으로 꺼져 있고 데스크톱 앱에서 따로 허용해야 합니다.
메일은 초안까지만 쓰고 보내기 전에 승인을 받으며 구매도 매번 승인을 거칩니다.
dot 전용 이메일 주소도 생길 예정입니다.

OpenAI가 든 예시는 이렇습니다.

- 평일 아침마다 캘린더와 최근 메시지를 보고 그날 챙길 일을 알려주기
- 행사 일정 충돌을 감시하고 조율 메시지 초안 쓰기
- 정기 청구서를 감시해서 가격 인상 잡아내기
- 메일, Slack, 회의록에서 내가 한 약속을 추적해 후속 조치 목록 유지하기

## Gemini Tasks

Gemini 앱의 프롬프트 창 옆에 "Chat"과 함께 "Task"가 생깁니다.
Task를 고르면 질문하는 모드가 아니라 일을 맡기는 모드가 됩니다.

앱을 닫아도 클라우드에서 계속 돌고 진행 상황은 백그라운드 알림으로 옵니다.
끝난 작업과 진행 중인 작업은 채팅 기록에 함께 남습니다.
원격 브라우저는 로그인 페이지에서 멈추고 로그인은 사용자가 직접 합니다.

미국에서는 업체에 직접 전화를 걸고, Google Pay로 결제하고, 메일과 문자를 보낼 수 있습니다.
만 18세 이상, 개인 Google 계정만 쓸 수 있고 직장·학교 계정은 쓸 수 없습니다.

Google이 든 예시는 이렇습니다.

- 휴가 뒤 받은편지함을 정리하고 급한 할일 목록 만들기
- 항공권·호텔 가격이 예산 아래로 떨어지면 알리기
- 학교에서 온 메일들을 캘린더 일정으로 바꾸기
- 근처 업체 두 곳에 전화해 예약을 잡고 캘린더에 넣기

## 아직 확인하지 못한 부분

한국 제공 여부는 두 서비스 모두 공식 자료로 확인하지 못했습니다.
Dots는 공식 페이지에 "globally"라고만 적혀 있습니다.
Gemini Tasks는 11월 무료 제공 6개국에 한국이 들어갔다는 2차 출처가 있지만 12월 2일 기사에는 국가 목록이 없습니다.

Gemini 플랜별 차이도 2차 출처인 eesel 기준입니다.
무료 스케줄 10개, Pro 50개, 정확한 시각 지정은 Pro 이상이라고 하는데 Google 공식 도움말에서는 찾지 못했습니다.
Dots의 동시 실행 수도 공식 자료에 나오지 않습니다.

## 캘린더·할일 앱에서 보면

두 서비스가 든 예시는 대부분 일정 관리 업무입니다.
아침 브리핑, 일정 충돌 감시, 할일 목록, 메일을 캘린더 일정으로 바꾸기가 양쪽 목록에 모두 들어 있습니다.
사용자가 캘린더·할일 앱을 직접 열지 않고 에이전트가 앱을 대신 읽고 쓰는 쪽으로 가고 있습니다.

에이전트 입장에서는 연결 목록에 없는 앱이 보이지 않습니다.
Gemini Tasks는 Google Calendar, Google Tasks, Keep에 바로 붙고 Dots는 플러그인으로 1만 개가 넘는 앱에 붙습니다.
그래서 캘린더·할일 앱이라면 에이전트가 읽고 쓸 수 있는 통로, 즉 MCP 서버, 공개 API, 플러그인을 여는 일이 앱 안에 AI 기능을 넣는 일만큼 중요해질 수 있습니다.

"매일 아침 브리핑"이나 "반복 작업 예약"처럼 앱들이 따로 만들던 기능은 이제 Gemini Tasks가 190개 국가·지역에서 무료로 제공합니다.

## 출처

- [Bringing dots to more people in ChatGPT](https://openai.com/index/bringing-dots-to-more-people-in-chatgpt/)
- [Getting started with your dot](https://help.openai.com/en/articles/20001530-getting-started-with-your-dot)
- [Gemini Tasks free worldwide (9to5Google)](https://9to5google.com/2026/12/02/gemini-tasks-free-world/)
- [Gemini Tasks (eesel)](https://www.eesel.ai/blog/gemini-tasks)
