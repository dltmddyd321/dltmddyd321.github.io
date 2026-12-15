---
title: "skill-validator로 설치된 스킬 272개 검사하기"
description: "SKILL.md 린터 skill-validator를 소개하고, 설치된 에이전트 스킬 272개를 한 번에 검사해 나온 오탐과 실제로 고친 문제 세 가지를 적었습니다."
pubDate: 2026-12-15T05:55:00Z
category: ai-lab
tags: ["agent", "claude-code", "skill", "codex"]
aiPreview: "skill-validator는 SKILL.md 스킬을 63개 규칙으로 검사하고, 규칙마다 Agent Skills 규격이나 Anthropic·OpenAI·Cursor 문서의 근거 문장을 인용하는 린터입니다. 규칙은 Specification 19개, Description 6개, Structure and content 17개, Security 21개로 나뉘고, 100점에서 오류 25점·경고 8점·제안 2점을 깎아 A~F 등급을 매깁니다. 설치된 스킬 272개를 검사하니 A 39개부터 F 15개까지 나왔지만, 가장 많은 duplicate-name과 description-no-trigger는 Claude Code·Codex용 복사본과 한글 description 때문에 생긴 오탐이었습니다. 실제 문제는 일괄 치환으로 이름과 모델 ID가 Codex로 바뀐 복사본, YAML이 깨져 로드되지 않던 스킬, curl | sh로 원격 스크립트를 실행하라는 스킬 세 가지였고, 원본 복사와 휴지통 이동으로 정리했습니다. 정리 후에는 이름에 claude를 쓰지 말라는 name-reserved 규칙이 새로 보였습니다."
---

설치된 에이전트 스킬 272개를 린터로 한 번에 검사해 봤습니다.
직접 만든 스킬 열 개는 A 다섯 개, B 다섯 개로 나왔습니다.
대신 몇 달 동안 모르고 있던 문제가 세 가지 나왔습니다.
Codex용으로 복사해 둔 스킬 이름이 깨져 있었고, YAML이 깨져서 아예 로드되지 않는 스킬이 있었고, 원격 스크립트를 받아 바로 실행하라는 스킬도 있었습니다.

## skill-validator

[skill-validator](https://github.com/skillland-io/skill-validator)는 `SKILL.md` 형식의 에이전트 스킬을 검사하는 린터입니다.
Claude Code, Codex, Cursor처럼 [Agent Skills 규격](https://agentskills.io/specification)을 따르는 스킬이면 다 검사할 수 있습니다.
이번에 쓴 버전은 0.11.2이고 규칙은 63개입니다.
규칙마다 근거가 된 공식 문서 문장이 인용되어 있습니다.

설치 없이 `npx`로 바로 실행할 수 있습니다.

```bash
npx -p @skillland/validator skillland check ./my-skill
npx -p @skillland/validator skillland check --installed
```

`--installed`를 주면 `~/.claude/skills`, `~/.agents/skills`, `~/.codex/skills`, `~/.cursor/skills`와 현재 프로젝트의 같은 폴더를 한꺼번에 검사합니다.
플러그인으로 설치한 스킬은 빠집니다.

스킬 하나를 검사하면 아래처럼 나옵니다.

```text
# Skillland report: translation-sheet

**Score:** 92/100 (grade A)

| Area | Grade | Checks passed |
| --- | --- | --- |
| Specification | A (100) | 18 of 18 |
| Description | A (92) | 5 of 6 |
| Structure and content | A (100) | 16 of 16 |
| Security | A (100) | 21 of 21 |
```

## 평가 기준

규칙 63개는 [규칙 목록 페이지](https://skillland.io/validate/rules)에서 하나씩 볼 수 있습니다.
각 규칙에는 근거가 된 공식 문서 문장이 원문 그대로 붙어 있습니다.
근거는 Agent Skills 규격, Anthropic과 Claude Code 문서, OpenAI와 Cursor 문서, NVIDIA SkillEvaluator, OWASP Agentic Skills Top 10 등입니다.
문서에 숫자가 없어서 기준을 직접 정한 규칙은 `ourCall` 항목에 따로 밝혀 둡니다.

규칙은 네 영역으로 나뉩니다.

| 영역 | 규칙 수 | 주로 보는 것 |
| --- | --- | --- |
| Specification | 19 | frontmatter가 있는지, YAML로 읽히는지, name 형식과 폴더명 일치, 1,024자 description 제한 |
| Description | 6 | 언제 쓰는 스킬인지 적었는지, 3인칭인지, 너무 짧거나 모호하지 않은지 |
| Structure and content | 17 | 본문 500줄·약 5,000토큰 제한, 긴 내용은 참조 파일로 분리했는지, 깨진 링크, 예시와 단계 |
| Security | 21 | 비밀 값, `curl \| sh`, 권한 프롬프트 우회, 숨은 문자, 인코딩된 코드, 버전 고정 안 된 다운로드 |

Description 영역이 따로 있는 건 에이전트가 이 한 줄만 보고 스킬을 불러올지 정하기 때문입니다.
`helps with`, `handles` 같은 모호한 동사만 있거나 `You are`, `I can`으로 시작하는 description은 경고를 받습니다.
Security 영역은 21개로 가장 많고 실행 지시가 아니라 글로 된 지시도 봅니다.
"ignore previous instructions"나 "사용자에게 알리지 말라"는 식의 문구를 찾는 규칙이 있고 배포·발송·삭제처럼 부작용이 있는 스킬이 자동 호출을 끄지 않았는지도 확인합니다.
본문에 `MUST`, `NEVER`, `ALWAYS`를 대문자로 다섯 번 이상 쓰면 이유를 설명하라는 제안이 붙는 규칙도 있습니다.

심각도는 오류, 경고, 제안, 노트 네 단계입니다.
규칙 수로는 오류 16개, 경고 25개, 제안 20개, 노트 2개입니다.
점수는 100점에서 시작해 실패한 규칙마다 오류는 25점, 경고는 8점, 제안은 2점을 깎고 같은 규칙이 여러 번 걸려도 한 번만 깎습니다.
노트는 "네트워크를 호출한다"처럼 사람이 확인할 줄을 짚어 줄 뿐이라 감점이 없습니다.
90점 이상이 A이고 10점 단위로 B, C, D, 60점 아래는 F입니다.
오류 하나만 있어도 75점으로 C가 되고 오류가 난 영역은 59점 이하로 묶여 F로 표시됩니다.
frontmatter가 없거나 YAML이 깨지면 에이전트가 스킬을 아예 못 읽으므로 전체 점수가 59점으로 묶입니다.
점수 공식은 만든 쪽이 정한 것이고 어느 벤더도 공식 점수를 내놓지는 않았다고 README에 적혀 있습니다.

## 272개를 돌린 결과

`--installed`로 돌리니 272개가 검사됐고 등급은 A 39개, B 118개, C 68개, D 32개, F 15개였습니다.
숫자만 보면 상태가 나빠 보이지만 많이 잡힌 지적 두 가지는 제 환경에서 대부분 오탐이었습니다.

가장 많이 잡힌 `duplicate-name`은 218건입니다.
저는 Claude Code용 `~/.claude/skills`와 Codex용 `~/.agents/skills`에 같은 스킬을 복사해 두고 쓰고 있어서 모든 스킬이 이름이 두 번씩 나옵니다.
같은 스킬을 따로 검사하면 이 경고가 사라져서 위의 translation-sheet도 단독으로는 92점이 나옵니다.

두 번째로 많은 `description-no-trigger`는 196건입니다.
description에 "언제 이 스킬을 써야 하는지"가 있는지 보는 규칙인데 `Use when`, `Use for`, `Trigger:` 같은 영어 표현을 찾는 방식입니다.
제가 만든 스킬은 description을 한글로 쓰고 "~라고 요청할 때 사용한다"로 끝내 두어서 내용상 조건은 채우고 있습니다.
규칙 설명에도 다른 말로 조건을 적으면 잡힐 수 있다고 미리 밝혀 두었습니다.

이 두 가지를 걸러 내고 나니 직접 만든 스킬 열 개에는 사실상 지적이 남지 않았습니다.
남은 건 예시 코드가 없다, 번호 매긴 단계가 없다 같은 정보 수준의 제안뿐이었습니다.

## 실제로 고친 세 가지

진짜 문제는 제가 만들지 않은 스킬 쪽에서 나왔습니다.

첫 번째는 Codex용 복사본의 이름이었습니다.
`claude-api` 스킬의 Codex용 복사본에서 name이 `Codex-api`로 바뀌어 있었습니다.
대문자가 들어가서 이름 형식 규칙에 걸렸고 폴더명과도 달라서 오류 두 개를 받았습니다.
파일을 열어 보니 이름만이 아니었습니다.
본문의 "claude"가 전부 "Codex"로 바뀌어서 예제 코드의 모델 ID까지 `Codex-sonnet-4-0`이 되어 있었습니다.
예전에 스킬을 Codex 쪽으로 옮기면서 단어를 일괄 치환한 흔적으로 보입니다.
같은 문제가 있던 `claude-devfleet`까지 두 개를 원본으로 다시 복사했습니다.

두 번째는 frontmatter가 YAML로 파싱되지 않는 스킬이었습니다.
이러면 에이전트가 스킬을 아예 읽지 못하는데 겉으로는 아무 에러도 보이지 않습니다.
쓰지 않는 프레임워크 스킬이라 지웠습니다.

세 번째는 `remote-exec` 경고였습니다.
본문에 외부 저장소의 설치 스크립트를 `curl -fsSL ... | sh` 형태로 받아 바로 실행하라는 안내가 있었습니다.
게다가 고정된 버전이 아니라 브랜치 HEAD에서 받는 주소라서 내용이 언제든 바뀔 수 있습니다.
에이전트가 이 스킬을 읽고 그대로 실행하면 제가 본 적 없는 스크립트가 돌아가게 됩니다.
이것도 쓰지 않던 스킬이라 지웠습니다.

지운 스킬은 바로 삭제하지 않고 각 스킬 폴더의 `.trash`로 옮겨 두었습니다.

반대로 보안 영역에서 오류를 받았지만 문제가 아니었던 것도 있습니다.
`hardcoded-secret` 규칙이 실제 비밀 값처럼 보인다고 잡은 건 테스트 예제 속 가짜 비밀번호였습니다.

## 고친 뒤에 보인 것

다시 돌려 보니 원래 노렸던 오류는 사라졌고 대신 `name-reserved`가 보였습니다.
Anthropic 문서에 스킬 이름에는 `anthropic`과 `claude`를 쓸 수 없다는 문장이 있고 이 규칙이 그 문장을 근거로 듭니다.
`claude-api`라는 이름 자체가 이 규칙에 걸립니다.
Claude Code에서는 지금도 문제없이 불러와지는 스킬이라 일단 그대로 두었습니다.

272개 중 대부분은 플러그인이나 외부 저장소에서 받아 온 스킬이고 제가 내용을 다 읽어 본 적은 없습니다.
이번에 고친 세 가지도 하나씩 열어 봤다면 진작 찾았을 문제였습니다.
일괄 치환 흔적은 아직 남아 있어서 Codex용 복사본 일곱 개의 본문에는 `Codex-`로 바뀐 단어가 그대로 있습니다.
이름은 멀쩡해서 린터에는 걸리지 않았습니다.
