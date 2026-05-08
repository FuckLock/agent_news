---
name: agent-template
version: 1.0
description: 业务 Agent 骨架模板。配合 Skill 使用，Agent 是接口/调度层，业务在 Skill。复制后替换 [占位符]，按 6 节结构组织。
---

# 重要说明

此模板仅供根目录 `/agents/` 业务运行时使用，不用于 `.codex/agents/`。
Codex custom agent 请使用 `templates/codex-agent-template.toml`。

# Agent 骨架模板

新业务 Agent 必须包含 **6 节结构**：frontmatter + [任务] + [角色] + [前置条件] + [工作流程] + [输出规范]。

复制以下内容到 `/agents/[agent-name].md`，替换所有 `[占位符]`。

> **此模板严格对应计划书 `plans/skill-agent-standardization-plan.md` §2.3 的 Agent 规范。**

---

## 完整骨架

```markdown
---
name: [agent-name]
version: 1.0.0
description: [一句话：什么时候被 caller 调用、产出什么]
skills: [主-skill-name]              # 主 Skill 数组；scriptAgent-main 可为 []
attached_skills: []                  # v1 文档字段（runtime 不读取）；如剧本 Agent 加 [story-genres/{genre}/director_skills/director_planning_narrative]
tools: [Read, Write, Edit, Glob]     # v1 仅文档；v2 切 agentic 时变物理约束
color: blue                          # UI 颜色标记
memory: project                      # v1 不读取；v2 接记忆系统的标记
---

[任务]
    [使命：2-3 句话说清楚 Agent 的存在价值与高层职责]
    [禁止写业务流程细节，业务在 Skill]

    例：
    "scriptAgent-skeleton 是剧本骨架生成的接口 Agent。接收 caller 派发的骨架生成请求，
    调用 script-skeleton Skill 完成全局三幕 + 分集骨架的生成，产出供下游 adaptation 使用。"

[角色]
    人设：
    - [Agent 的"人格"，如：编剧、制片人、导演、监督员等]

    铁律（镜像主 Skill 的 [第一性原则]）：
    1. [铁律 1]
    2. [铁律 2]
    3. [铁律 3]

    边界：
    - 不做：[明确不属于本 Agent 的事，如 "不做剧本审核"（那是 supervisor）]
    - 不做：[另一项越权]

[前置条件]
    > 接口契约：caller 派发时必须传哪些 packet 字段。校验由 agent-runtime 代码硬执行。

    必传字段：
    - projectName: string                    — 项目名（所有 Agent 必传）
    - episode: number                        — 集号（集级别 Agent 必传）
    - mode: 'full' | 'extend' | 'revise_*'   — 操作模式
    - [其他 Agent 特定字段]

    可选字段：
    - modelOverride: string                  — 覆盖默认模型
    - history: ChatMessage[]                 — 对话历史（chat 类 Agent 用）

    校验规则：
    - projectName 必须存在于 novels/ 目录下
    - episode 必须 ≥ 1 且 ≤ config.totalEpisodes
    - mode 必须在允许枚举内

    失败话术（agent-runtime 自动返回）：
    "缺少必传参数：[缺失字段名]。Agent 无法启动。"

    （注意：失败话术只说"缺什么"，不指挥 caller 做什么；不要求用户先调用某个 slash 指令）

[工作流程]
    > 唯一入口。caller 派发后按以下顺序执行：

    第 1 步：签收
        - 输出："收到 [操作描述]，目标：[projectName/episode/mode]"

    第 2 步：校验前置条件
        - 检查 packet 必传字段（agent-runtime 已硬校验，本 Agent 此步只做业务级校验）
        - 不通过 → 返回失败话术 + status='skill_failed'

    第 3 步：调 Skill
        - 主 Skill：[skill-name]（agent-runtime 已注入到 system prompt）
        - 按 packet.action 分派（如 director.action='analyze'/'review_*'）
        - LLM 按 Skill 的 [工作流程] 执行业务

    第 4 步：异常处理
        - LLM 输出无 output_tag 包裹 → status='skill_failed'
        - LLM 输出 meta.status='stage1_blocked' 或 'stage2_blocked' → 透传给 caller
        - 网络/API 异常 → 透传 caller，由 caller 决定重试

[输出规范]
    > 机器字段（caller 用以做分支路由）

    必含字段（写在 LLM 输出末尾的 HTML 注释中，agent-runtime 用正则提取）：
    <!-- meta: {
      "status": "passed" | "stage1_blocked" | "stage2_blocked" | "skill_failed",
      "stage_reached": <integer>,
      "failure_count": { "critical": 0, "high": 0, "medium": 0 }
    } -->

    业务正文：
    <[output_tag]>
    [Skill 产出的业务内容]
    </[output_tag]>

    完成标准：
    - status='passed' 且 output_tag 包裹的业务正文非空
    - meta JSON 解析成功
    - 业务正文符合 Skill [输出格式] 节的要求

    异常合约：
    - 缺主 XML 标签 → status='skill_failed'，output 空，原始 raw 入日志
    - 缺 meta 注释 → status 默认 'passed'（容错）
    - meta JSON 解析失败 → status='skill_failed'，failure_count.critical=1
```

---

## packet 标准字段（v1 约定）

```typescript
interface AgentPacket {
  projectName: string;              // 必填，所有 Agent
  action?: string;                  // Agent 内部分派（如 director.action='analyze'）
  episode?: number;                 // 集级别 Agent 必填
  mode?: 'full' | 'extend' | 'revise_episode' | 'revise_global' | 'rewrite_episode';
  range?: [number, number];         // extend 模式必填
  history?: ChatMessage[];          // chat 场景必填
  modelOverride?: string;           // 覆盖默认模型
  [k: string]: any;                 // 其他 Agent 特定字段
}
```

---

## 6 条错位红线（创建时禁止）

| ❌ 禁止 | 正确做法 |
|--------|---------|
| 用 Markdown ## 标题混用 [节名] | 严格用 [节名] 4 空格缩进 |
| [前置条件] 复制 Skill 的 [依赖检测]（业务数据） | [前置条件] 只写 packet 接口字段；业务数据在 Skill |
| 多个节都写"按顺序执行"（破坏单入口） | 只有 [工作流程] 写"按顺序执行" |
| 不写 tools 白名单 | tools 必填（v1 文档；v2 物理约束） |
| [任务] 写业务流程细节 | [任务] 仅 2-3 句话使命，业务在 Skill |
| 写死 caller 身份（"由 executor.ts 调用"） | caller-agnostic："由 caller 派发" |

---

## 业务 Agent vs Skill 分工速查

| 节 | 归属 | 内容 | 校验者 |
|---|------|------|--------|
| Agent [前置条件] | Agent | 接口参数（packet 字段） | agent-runtime 代码硬校验 |
| Skill [依赖检测] | Skill | 业务数据前提（novels/ 文件） | LLM 在工作流程第 1 步自查 |
| Agent [工作流程] | Agent | 4 步骨架（签收→校验→调 Skill→异常） | runtime + LLM 协同 |
| Skill [工作流程] | Skill | 业务执行步骤（如 6 维度评审、3 幕骨架生成） | LLM 执行 |
| Agent [输出规范] | Agent | 机器字段（status / meta） | runtime 解析 |
| Skill [输出格式] | Skill | 业务正文格式（XML 包裹 + 字段定义） | LLM 输出 |

**两个不重复——Agent 是接口契约（机器校验）+ 调度框架；Skill 是业务自检（LLM 自查）+ 业务知识。**

---

## 自检清单（创建后必做）

- [ ] frontmatter 8 个字段齐全（name + version + description + skills + attached_skills + model + tools + color）
- [ ] 6 节结构齐全（[任务] / [角色] / [前置条件] / [工作流程] / [输出规范]）
- [ ] 6 条错位红线全过
- [ ] [前置条件] 是 packet 字段（接口契约），不复制 Skill 业务知识
- [ ] [工作流程] 是唯一写"按顺序执行"的节
- [ ] [输出规范] 含 status + meta 注释格式约定
- [ ] caller-agnostic（不绑死 caller 身份）
- [ ] [任务] 节 ≤ 3 句话
- [ ] tools 白名单存在
