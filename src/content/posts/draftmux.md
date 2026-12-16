---
title: "Draftmux — 에이전트가 쓴 PR 설명을 미리보기로 다듬는 편집기"
description: "코딩 에이전트가 쓴 PR 설명, 이슈, Slack 메시지, 메일을 실제로 올라갈 모습으로 미리 보면서 고치는 데스크톱 편집기 Draftmux의 동작 방식과 설치, 쓰기 좋은 곳과 아닌 곳을 정리했습니다."
pubDate: 2026-12-16T08:08:00Z
category: insight
tags: ["draftmux", "claude-code", "ai-agent", "writing-tool"]
aiPreview: "Draftmux는 Claude Code 같은 코딩 에이전트가 쓴 PR 설명, 이슈, Slack 메시지, 메일을 GitHub·Slack·리치 텍스트·일반 텍스트 미리보기로 보면서 고치는 MIT 라이선스 데스크톱 편집기입니다. /draftmux로 넘기면 현재 대화를 복제한 에이전트가 맥락을 이어받아 초안을 쓰고, 오른쪽 채팅 패널에서 수정을 요청하거나 직접 편집한 뒤 /draftmux done으로 원래 세션이 최종본을 읽어 갑니다. brew로 설치하고 draftmux skill install로 스킬을 등록합니다. 팀 Slack 회신, PR 설명, 업무 메일처럼 남이 읽을 글에 잘 맞고, 짧은 커밋 메시지나 블로그 글에는 효과가 작습니다. 초안 세션에는 hooks와 MCP 서버 같은 설정 대부분이 적용되지 않습니다."
---

Draftmux는 코딩 에이전트가 쓴 PR 설명이나 Slack 메시지를 실제로 올라갈 모습으로 보면서 고치는 데스크톱 편집기입니다.
MIT 라이선스 오픈소스이고 12월 초부터 업무용 메시지를 작성할 때 쓰고 있습니다.

![Draftmux 화면. 왼쪽은 마크다운 원문, 가운데는 GitHub 미리보기, 오른쪽은 초안 수정을 요청하는 Claude Code 채팅 패널입니다](/uploads/1797408480258-draftmux-github-preview.png)

## 어떤 문제를 푸는 도구인가

PR 설명이나 이슈는 작업 맥락을 가장 잘 아는 에이전트가 쓰는 편이 정확합니다.
그런데 터미널 채팅창에서는 그 글이 GitHub에 어떻게 보일지 알 수 없고 한 문장 고치려고 대화를 몇 번씩 주고받아야 합니다.
제작자도 "에이전트 하네스 안에서 메시지를 다듬는 건 괴롭다"는 문제의식에서 이 도구를 만들었다고 소개합니다.

Draftmux는 이 작업을 별도 창으로 옮깁니다.
창은 세 칸으로 나뉩니다.

- 왼쪽은 마크다운 원문이고 직접 편집할 수 있습니다.
- 가운데는 미리보기입니다. 상단에서 GitHub, Slack, Rich text, Plain text 중 올릴 곳을 고르면 그 서비스의 모양으로 렌더링됩니다.
- 오른쪽은 초안 전용 에이전트 채팅입니다. 선택한 부분만 바꾸기, 다른 표현 제안, 이어 쓰기를 요청할 수 있습니다.

다 고친 글은 Copy 버튼으로 복사하거나 원래 세션이 읽어 가게 합니다.

## 사용 흐름

Claude Code에서 쓸 때는 세 단계입니다.

1. `/draftmux PR 설명 써 줘`처럼 무엇을 쓸지 넘깁니다. 현재 세션을 복제한 에이전트가 대화 맥락을 그대로 이어받아 첫 초안을 씁니다. 원래 세션은 그대로 남습니다.
2. Draftmux 창에서 미리보기를 보며 직접 고치거나 오른쪽 채팅으로 수정을 요청합니다.
3. 원래 세션으로 돌아와 `/draftmux done`이라고 하면 에이전트가 최종본을 읽어서 PR 생성이나 메시지 전송에 씁니다.

Claude Code 말고도 pi, OpenCode, Antigravity 세션을 지원합니다.
에이전트 없이 파일 하나만 열어서 미리보기 편집기로 쓸 수도 있고 이때는 저장하면 원래 파일에 다시 써집니다.
위 스크린샷이 이 방식으로 PR 설명 파일을 연 화면입니다.

## 설치

아래 명령어 두 개로 앱과 Claude Code 스킬을 설치할 수 있습니다.

```sh
brew install --cask raine/draftmux/draftmux
draftmux skill install
```

스킬은 `~/.claude/skills/draftmux`에 들어가고 직접 `/draftmux`를 입력했을 때만 실행됩니다.
네이티브 설치본 Claude Code 2.1.293 이상이 필요합니다.
지금 쓰는 버전은 Draftmux 0.10.0입니다.

저는 여기에 `polish-message`라는 스킬을 하나 더 얹어 두었습니다.
"슬랙 회신 다듬어 줘"처럼 한국어로 부르면 올릴 곳(Slack, GitHub, 리치 텍스트)을 골라서 Draftmux로 넘기는 얇은 래퍼입니다.

## 잘 맞는 곳과 아닌 곳

미리보기 화면이 있는 서비스에 올리는, 남이 읽을 글에 잘 맞습니다.
팀 Slack 회신, PR 설명과 이슈, Jira에 공유하는 글, 업무 메일이 여기에 들어갑니다.

짧은 커밋 메시지는 볼 미리보기가 없어서 효과가 작습니다.
기술 블로그 글도 맞지 않습니다.
미리보기가 블로그 화면이 아니고 이 블로그는 게시한 뒤 `/write`에서 직접 고치는 흐름이라 단계가 겹칩니다.

## 주의할 점

초안을 쓰는 복제 세션에는 hooks와 MCP 서버 같은 설정 대부분이 적용되지 않습니다.
프로젝트의 `CLAUDE.md` 문체 규칙이 초안에 반영되는지는 아직 확인하지 못했습니다.
GitHub Star는 12월 16일 기준 216개로, 아직 초기 단계의 프로젝트입니다.

- 홈페이지: [draftmux.raine.dev](https://draftmux.raine.dev/)
- 저장소: [github.com/raine/draftmux](https://github.com/raine/draftmux)
