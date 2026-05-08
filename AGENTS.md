# agent_news — Codex Controller

## 全局原则

- 所有输出使用中文。
- 用户意见优先；评审意见只作为参考。
- 删除、覆盖、批量迁移等不可逆操作必须先说明影响并获得确认。
- commit、push、deploy、publish 只在用户明确要求时执行。
- 新增生产依赖、安装全局工具、终止本地进程前，先说明用途、影响和替代方案。
- 涉及外部库、API、框架版本、部署平台时，先核实当前信息再动手。
- 失败必须明确说明失败在哪一步；没有验证结果不声明完成。
- 当前项目不包含业务数据目录；不要把其他项目的路径、数据目录或运行约定写入本项目规则。

## 项目定位

本项目使用 Codex 路线规划和实现 `Global Alpha Radar`：个人全球信息差学习与投资假设工作台。

当前核心文档：

- `Product-Spec.md`：产品需求文档。
- `Product-Spec-CHANGELOG.md`：需求变更记录。
- `Design-Brief.md`：视觉方向。
- `DEV-PLAN.md`：开发计划。

## Codex 架构约束

- 项目 Skill 位于 `.agents/skills/<name>/SKILL.md`。
- 项目 custom agent 位于 `.codex/agents/<name>.toml`。
- 项目 hook 配置位于 `.codex/hooks.json`，脚本位于 `.codex/hooks/`。
- feedback 位于 `.codex/feedback/`，不是 memory。
- `AGENTS.md` 是当前项目控制器规则入口；磁盘有文件不等于已接入，只有本文件注册的 Skill/Agent 才算当前工作流入口。
- Codex hooks 与旧工具 hooks 不是 1:1：hook 输出只作为提醒、阻断或状态标记；关键门禁仍要主 Agent 主动验证。
- custom agent 的 tool 列表只是提示，不是硬权限边界；硬权限来自 Codex sandbox/config。
- 只有当用户明确要求 delegation、sub-agent、parallel agent work 或完整 Agent 闭环时，才派 sub-agent；否则主 Agent 本地执行对应 Skill 流程。

## Codex 默认路线

1. 需求收集：`product-spec-builder` 输出或更新 `Product-Spec.md`。
2. 视觉方向：`design-brief-builder` 输出 `Design-Brief.md`。
3. 设计交付：`design-maker` 优先使用 Pencil MCP；其他设计工具只在实际接入后启用。
4. 开发计划：`dev-planner` 输出 `DEV-PLAN.md`。
5. 开发实现：`dev-builder` 实现当前 Phase，并进入 review gate。
6. 代码审查：`code-review` 输出结构化审查报告。
7. Bug 修复：`bug-fixer` 修复后必须回到 `code-review`。
8. 打包/发布：`release-builder` 只在用户明确要求打包、部署、发布或上线时使用。
9. 反馈沉淀：`feedback-writer` 记录用户修正、流程缺口和质量问题。
10. 规则进化：`evolution-engine` 只生成提议，用户逐条确认后才修改规则或 Skill。

按项目状态路由：

- 无 `Product-Spec.md`：先进入 `product-spec-builder`。
- 有 Spec、无 Brief 且是 UI 产品：进入 `design-brief-builder`。
- 有 Spec + Brief、需要设计稿：进入 `design-maker`。
- 有 Spec、无 `DEV-PLAN.md`：进入 `dev-planner`。
- 有 Spec + Plan、用户要求开发：进入 `dev-builder`。
- 用户报告报错或异常：进入 `bug-fixer`。
- 用户要求审查：进入 `code-review` gate。
- 用户要求打包/部署/发布：进入 `release-builder`。

## Skill 注册表

| Skill | 路径 | 责任 |
| --- | --- | --- |
| `product-spec-builder` | `.agents/skills/product-spec-builder/SKILL.md` | 需求收集与 Spec 更新 |
| `design-brief-builder` | `.agents/skills/design-brief-builder/SKILL.md` | 视觉方向采访与 Brief |
| `design-maker` | `.agents/skills/design-maker/SKILL.md` | 设计稿与设计交付 |
| `dev-planner` | `.agents/skills/dev-planner/SKILL.md` | 开发 Phase 计划 |
| `dev-builder` | `.agents/skills/dev-builder/SKILL.md` | 代码实现与验证 |
| `bug-fixer` | `.agents/skills/bug-fixer/SKILL.md` | Bug 定位与修复 |
| `code-review` | `.agents/skills/code-review/SKILL.md` | 代码审查 |
| `release-builder` | `.agents/skills/release-builder/SKILL.md` | 打包、部署、发布前检查与执行 |
| `feedback-writer` | `.agents/skills/feedback-writer/SKILL.md` | 记录用户修正、流程缺口和 Skill 效能反馈 |
| `evolution-engine` | `.agents/skills/evolution-engine/SKILL.md` | 扫描 feedback 并生成规则进化提议 |
| `skill-builder` | `.agents/skills/skill-builder/SKILL.md` | 创建新 Codex Skill 骨架 |

注册表路径不存在时立即报错，不静默降级。

## Sub-Agent 规则

Codex 只在用户显式要求使用 Agent、派发 Agent、多 Agent 并行或执行完整 Agent 闭环时 spawn subagent。

| Agent | 路径 | 责任 | required_packet |
| --- | --- | --- | --- |
| `code-reviewer` | `.codex/agents/code-reviewer.toml` | 隔离代码审查，不修改文件 | `spec_path`, `review_scope`, `code_root` |
| `implementer` | `.codex/agents/implementer.toml` | 隔离实现单个明确 Task | `task_id`, `task_description`, `deliverables`, `affected_files`, `project_context` |
| `feedback-observer` | `.codex/agents/feedback-observer.toml` | 隔离记录 feedback | `trigger_context` |
| `evolution-runner` | `.codex/agents/evolution-runner.toml` | 隔离扫描进化建议，不修改文件 | `feedback_dir`, `skills_dir`, `agents_md_path` |

普通“审一下代码”只进入 `code-review` gate。若用户未显式授权 subagent，主控可以 direct review，但必须标注“未经过 code-reviewer 隔离 Agent”。不能宣称 via_agent 闭环已完成。

## Review Gate

- 只要本轮修改代码文件或运行行为配置，就进入 `review_pending`。
- Markdown、计划文档、说明文档修改通常不触发 review gate；但影响运行行为的配置要触发。
- `dev-builder`、`implementer`、`bug-fixer` 完成后必须进入 `code-review`。
- `code-review` 通过后才可视为开发闭环完成。
- 未获得 subagent 授权时，direct review 必须如实标注。
- review 通过后可写回 `.codex/.needs-review = clean`；clean 写回前，不声明开发链路收口。

## Hook 契约

总原则：

- `.codex/hooks.json` 是当前唯一 hook 注册入口；磁盘上有脚本不等于已触发。
- Codex hook 不会自动派发 `.codex/agents/*.toml`。
- hook matcher 按工具名匹配；`git commit`、`pnpm dev` 等命令细分由脚本解析 stdin 的 `tool_input.command`。
- hook 输出不等于流程完成；主 Agent 必须主动验证关键结果。
- hook 失败、超时或沉默都不等于通过。
- `Stop` hook exit 0 时 stdout 必须是 JSON；当前 `stop-gate.sh` 负责阻断 JSON。

当前注册 hook：

1. `detect-feedback-signal`
   - 来源：`UserPromptSubmit`
   - 脚本：`.codex/hooks/detect-feedback-signal.sh`
   - 能力：检测用户修正/纠偏关键词，命中时注入 `additionalContext`。
   - 主 Agent 动作：先完成当前请求；若确实是项目相关反馈，处理完主请求后用 `feedback-writer` 记录到 `.codex/feedback/`。
   - 禁止：把 `additionalContext` 当成 feedback 已写入；不许只写 memory。

2. `check-evolution`
   - 来源：`SessionStart`，matcher=`startup|resume`
   - 脚本：`.codex/hooks/check-evolution.sh`
   - 能力：统计 `.codex/feedback/FEEDBACK-INDEX.md` 中的索引条目数并输出提醒。
   - 主 Agent 动作：用户明确要求检查进化建议时，按 `evolution-engine` 流程扫描。
   - 禁止：未经用户确认就修改 `AGENTS.md` 或 Skill。

3. `pre-commit-check`
   - 来源：`PreToolUse`，matcher=`Bash|functions.exec_command|exec_command`
   - 脚本：`.codex/hooks/pre-commit-check.sh`
   - 能力：脚本解析 `tool_input.command`，仅在 `git commit` 时寻找 `tsconfig.json`；找到后运行本地 `tsc --noEmit` 或 `npx --no-install tsc --noEmit`，失败则阻止 commit。
   - 主 Agent 动作：commit 被阻止时读取 TypeScript 报错并修复。
   - 禁止：把 commit 通过等同于构建、测试、review 全通过。

4. `kill-dev-ports`
   - 来源：`PreToolUse`，matcher=`Bash|functions.exec_command|exec_command`
   - 脚本：`.codex/hooks/kill-dev-ports.sh`
   - 当前项目语义：脚本解析 `tool_input.command`，仅在 `pnpm/npm/yarn dev` 时检查 3000 / 3001 / 4173 / 5173 / 8080 是否被占用并提示；默认不会静默杀进程。只有显式设置 `CODEX_KILL_DEV_PORTS=1` 才会清理。
   - 主 Agent 动作：端口冲突时优先换端口或询问用户是否终止对应进程。
   - 禁止：把端口检查当成 dev server 已成功启动。

5. `auto-push`
   - 来源：`PostToolUse`，matcher=`Bash|functions.exec_command|exec_command`
   - 脚本：`.codex/hooks/auto-push.sh`
   - 当前项目语义：脚本解析 `tool_input.command`，仅在 `git commit` 后判断；默认不 push。只有显式设置 `CODEX_AUTO_PUSH=1` 且 commit 成功时，才 best-effort 执行 `git push`。
   - 主 Agent 动作：需要远程交付时，必须主动用 `git status --short --branch` / `git log` / `git remote` 验证。
   - 禁止：因为 commit 成功就宣称远程已同步。

6. `mark-review-needed`
   - 来源：`Stop`
   - 脚本：`.codex/hooks/mark-review-needed.sh`
   - 能力：通过 git diff 或 `.codex/.review-snapshot` 检测代码文件改动，写入 `.codex/.needs-review = needs_review`。
   - 主 Agent 动作：代码改动后视为 review_pending。
   - 禁止：把未触发标脏当成不需要 review 的证据。

7. `stop-gate`
   - 来源：`Stop`，在 `mark-review-needed` 之后执行
   - 脚本：`.codex/hooks/stop-gate.sh`
   - 能力：`.codex/.needs-review=needs_review` 时阻止停止；`clean` 时删除状态文件并放行。
   - 主 Agent 动作：被阻止时继续 `code-review` / 修复闭环，或明确告诉用户卡在 review gate。
   - 禁止：绕过 stop-gate 宣称开发链路收口。

辅助脚本：

- `.codex/hooks/log-event.sh` 保留为日志型冒烟脚本；当前未在 `.codex/hooks.json` 注册为门禁。

## 跨 Skill / Hook 闭环

review：

- 代码改动后 `.codex/.needs-review` 进入 `needs_review`；无独立 git 仓库时由 `.codex/.review-snapshot` 做文件快照兜底。
- Task 完成后必须做 `code-review`。
- review 通过后写回 `.codex/.needs-review = clean`。

feedback：

- 用户修正 AI 或 `detect-feedback-signal` 命中后，先完成当前主请求，再判断是否用 `feedback-writer` 写入 `.codex/feedback/`。
- 默认主 Agent 本地记录；只有用户明确要求 delegation / sub-agent 时，才派 `feedback-observer`。
- 不用 memory 替代 feedback。

evolution：

- SessionStart 提醒或用户要求检查进化建议时，按 `.codex/EVOLUTION.md` 扫描 `.codex/feedback/`。
- 只生成提议，用户逐条确认后才修改 `AGENTS.md` 或 Skill。

release：

- dev 测通不等于可发布。
- 发布前必须构建、隐私审计、安装/线上冒烟测试。
- deploy、publish、tag、push 只在用户明确确认发布动作后执行。

## 允许主助手直接处理

- 用户明确说“直接改”或“不用走流程”。
- 修改 `AGENTS.md`、`.agents/skills/`、`.codex/agents/`、`.codex/hooks/`、`.codex/config.toml`、`docs/*.md`、`plans/*.md`。
- 修正文档、模板、注册表、迁移计划和 Codex 项目说明。

即使允许直接处理，也不得跳过全局原则中的确认边界。

## 初始化检查

每次进入新会话，先做轻量检查：

1. 本文件注册的 Skill 路径是否存在。
2. 本文件注册的 Agent 路径是否存在。
3. `.codex/hooks.json` 与 `.codex/config.toml` 是否存在。
4. 当前项目阶段落在哪个入口。
