# Development Plan — Global Alpha Radar

> 本文件记录 Global Alpha Radar 项目的开发阶段划分、当前进度和剩余工作。
> 新 session 启动时应首先阅读本文件，再进入 dev-builder。

**基于信息**：
- 源 Spec：Product-Spec.md v1.5.1
- 源 Brief：Design-Brief.md v1.5.1
- UI 基准：design-exports/README.md 登记的 `v1.5-*` PNG 导出图，按 v1.5.1 解释
- 当前代码基线：Next.js App Router + SQLite/Drizzle + 数据源/事件/卡片/假设/学习/导出已有实现
- 生成日期：2026-05-11
- 覆盖 Spec 功能：23 个 / 总 23 个

---

## 当前代码基线

已有代码已经覆盖一批基础能力，后续 Phase 不从零重建：

- Next.js 工作台骨架：`src/app/page.tsx`、`src/components/layout/app-shell.tsx`、`src/components/workbench/*`。
- SQLite + Drizzle schema：`src/db/schema.ts`、`src/db/migrate.ts`、`src/db/seed.ts`、`src/db/self-test.ts`。
- 数据源、预算、凭证、连接器和采集任务：`src/server/connectors/*`、`src/server/jobs/*`、`src/server/repositories/source-*.ts`。
- EventCluster、覆盖缺口、来源可信度和事件级评分：`src/server/pipeline/*`、`src/server/services/event-service.ts`。
- InsightCard、Hypothesis、WatchTarget、LearningNote、Export、Notification 的初版能力。

v1.5.1 主要缺口：

- 缺 `scan_tasks`、`opportunity_candidates`、`validation_tasks` 三个 v1.5.1 核心对象。
- 首页和机会流仍以事件聚类列表为主，未按 UI 基准变成机会候选优先。
- 机会评分缺敏感度、价值路径、证据强度、关注/时效匹配、反证风险的可加总拆解。
- 机会解读卡片缺“创建验证任务”主操作和验证任务草案。
- UI 仍有旧文案和旧路径，需要对齐“今日机会 / 机会流 / 机会解读卡片 / 扫描任务”。

---

## 功能覆盖矩阵

| Spec 功能 | 覆盖位置 |
| --- | --- |
| 配置情报源 | 当前代码基线 + Phase 1 回归 |
| 管理凭证与采集预算 | 当前代码基线 + Phase 1 回归 |
| 配置机会扫描任务 | Phase 1、Phase 2 |
| 采集已覆盖来源原始信息 | 当前代码基线 + Phase 3 回归 |
| 识别敏感信号与机会候选 | Phase 3 |
| 生成每日机会简报 | Phase 4 |
| 生成机会解读卡片 | 当前代码基线 + Phase 5 |
| 识别转化周期 | 当前代码基线 + Phase 3、Phase 5 |
| 计算机会优先级评分 | Phase 1、Phase 3、Phase 4 |
| 建立投资假设库 | 当前代码基线 + Phase 6 |
| 跟踪后续事件 | 当前代码基线 + Phase 6 |
| 评估信息覆盖与缺口 | 当前代码基线 + Phase 3、Phase 5 |
| 创建验证任务 | Phase 1、Phase 5、Phase 6 |
| 提供学习模式 | 当前代码基线 + Phase 7 |
| 标注风险与免责声明 | Phase 4、Phase 5、Phase 6、Phase 8 |
| 保存与复盘研究记录 | 当前代码基线 + Phase 6 |
| 管理关注列表 | 当前代码基线 + Phase 7 |
| 手动添加线索 | 当前代码基线 + Phase 7 |
| 生成研究问题 | 当前代码基线 + Phase 5、Phase 7 |
| 导出机会简报与假设 | 当前代码基线 + Phase 7 |
| 多语言摘要 | 当前代码基线 + Phase 5 |
| 基础通知提醒 | 当前代码基线 + Phase 6 |
| 来源可信度标注 | 当前代码基线 + Phase 3 |

## 功能依赖图

`当前代码基线` → `v1.5.1 数据模型与类型契约` → `扫描任务配置` → `机会候选生成与评分` → `今日机会 / 机会流 UI` → `机会解读卡片 + 验证任务` → `假设复盘 / 后续事件 / 通知联动` → `关注列表 / 学习 / 手动线索 / 导出对齐` → `发布前质量门禁`

## 开发前产品裁剪闸门

除非 Product-Spec.md 后续明确变更，dev-builder 必须遵守：

- V1 自动连接器只包括 GDELT、RSS、手动链接、YouTube 元数据、SEC EDGAR、FRED。
- 设计稿里的政府公告、公司公告、市场价格、Reddit、搜索趋势只能作为证据类型、手动线索、自定义 RSS 或 V2 来源方向；不能假装 V1 已自动接入。
- 所有机会候选都是待验证研究线索，不输出买入、卖出、仓位、收益承诺或违法灰色赚钱渠道。
- 首页和机会流第一层必须展示“为什么有价值、可能转化成什么、缺什么证据、下一步做什么”。
- 评分总分必须能由拆解项解释，不能保留总分和拆解项不一致的样例。

---

## Phase 1: v1.5.1 数据模型 + 类型契约

**交付内容**：
- 扩展 SQLite/Drizzle schema，增加扫描任务、机会候选、验证任务和嵌入向量表。
- 定义机会类型、敏感信号、评分拆解、验证任务状态和 UI 导出契约的 TypeScript 类型。
- 清理工作台旧命名入口，确保事件基线仍可运行，并为机会候选迁移保留兼容层。

**关键文件**：
- `[修改] src/db/schema.ts` — 新增 `scan_tasks`、`opportunity_candidates`、`validation_tasks`、`embedding_vectors` 表定义，并补充 v1.5.1 评分字段。
- `[修改] src/db/migrate.ts` — 用增量迁移创建新表和必要索引，保留已有 SQLite 数据。
- `[新增] src/lib/opportunity-types.ts` — 定义机会候选、敏感信号、机会类型、评分拆解和候选状态。
- `[新增] src/lib/scan-task-types.ts` — 定义扫描任务模板、输入来源、敏感判定规则和输出字段。
- `[新增] src/lib/validation-task-types.ts` — 定义验证任务草案、状态和关联对象。
- `[修改] src/lib/event-types.ts` — 保留 EventCluster 类型，同时增加从事件到机会候选的兼容字段。
- `[修改] src/lib/insight-card-types.ts` — 增加价值转化路径、反证条件、评分拆解、来源轨迹和验证任务草案字段。

**依赖前置 Phase**：
- 无（基于当前代码基线）。

**已知风险**：
- SQLite 已有表较多，迁移必须只做向前兼容的新增表/新增列，不能破坏现有本地数据。
- `validation_tasks` 与 `validation_metrics` 名称接近，代码里必须区分“任务”和“指标”。

**验收标准**：
- 最低：`pnpm db:migrate`、`pnpm db:self-test`、`pnpm typecheck` 通过；新表可被 Drizzle 类型引用。
- 回归：数据源设置、采集任务、事件列表、旧 InsightCard 读取不报错。

---

## Phase 2: 机会扫描任务配置页

**交付内容**：
- 用户能创建、编辑、启用、停用扫描任务，并选择默认模板。
- 扫描任务页按设计稿 p04 展示任务列表、运行状态、输入来源、敏感判定规则、自动化流程和输出字段。
- 扫描任务只能引用 V1 已接入来源、手动线索、自定义 RSS 或 V2 来源标签，不新增隐藏连接器。

**关键文件**：
- `[新增] src/app/scan-tasks/page.tsx` — 扫描任务页面入口。
- `[新增] src/components/scan-tasks/scan-task-view.tsx` — 扫描任务列表和详情编辑主视图。
- `[新增] src/components/scan-tasks/scan-task-rule-editor.tsx` — 输入来源、敏感判定和输出字段编辑器。
- `[新增] src/components/scan-tasks/scan-task-template-list.tsx` — 全球政策资金、跨市场异常、公司公告、行业供需等模板。
- `[新增] src/app/api/scan-tasks/route.ts` — 扫描任务列表、创建和更新 API。
- `[新增] src/server/repositories/scan-task-repository.ts` — `scan_tasks` CRUD 和默认模板读写。
- `[新增] src/server/actions/scan-task-actions.ts` — 页面提交和服务端校验动作。
- `[修改] src/components/workbench/sidebar.tsx` — 导航从旧入口对齐到“今日机会 / 机会流 / 扫描任务”。

**依赖前置 Phase**：
- 依赖 Phase 1（扫描任务表和类型）。

**已知风险**：
- 默认模板容易越过 V1 数据源边界，必须把社媒热度、搜索趋势和 Reddit 标为手动线索或 V2 来源方向。

**验收标准**：
- 最低：用户能新建并保存一个扫描任务；刷新页面后任务仍存在；禁用任务不会参与候选生成。
- 回归：数据源设置页仍能保存凭证、预算和连接器状态。

---

## Phase 3: 机会候选生成 + 评分拆解

**交付内容**：
- 系统能从 EventCluster 和 ScanTask 生成 OpportunityCandidate。
- 系统能识别敏感信号、机会类型、价值转化路径、证据缺口、下一步验证动作和反证风险。
- 系统能计算 0-100 总分，并保存敏感度、价值路径、证据强度、关注/时效匹配、反证风险五类拆解。

**关键文件**：
- `[新增] src/server/pipeline/detect-opportunity-signals.ts` — 从事件中识别敏感信号和机会类型。
- `[新增] src/server/pipeline/score-opportunity.ts` — 计算 v1.5.1 机会优先级总分和评分拆解。
- `[新增] src/server/repositories/opportunity-candidate-repository.ts` — 机会候选创建、列表、忽略、收藏和转假设状态读写。
- `[新增] src/server/services/opportunity-service.ts` — 扫描任务、事件聚类和候选生成的业务编排。
- `[修改] src/server/jobs/source-refresh-job.ts` — 采集完成后触发候选生成，并把失败写入 `job_runs.metadata_json`。
- `[修改] src/server/pipeline/coverage-gap.ts` — 支持候选级新闻证据、一手证据、数据证据、价格证据和反方证据缺口。
- `[修改] src/server/pipeline/source-credibility.ts` — 明确官方、主流媒体、自媒体、聚合源、手动链接、数据源的可信度分类。
- `[新增] src/app/api/opportunities/route.ts` — 机会候选列表、忽略、收藏和转假设 API。

**依赖前置 Phase**：
- 依赖 Phase 1（机会候选表和评分类型）。
- 依赖 Phase 2（扫描任务规则）。
- 依赖当前代码基线中的 RawItem、EventCluster、Evidence 和 SourceRun。

**已知风险**：
- 敏感信号不能只靠关键词命中；候选必须写出可解释原因和证据缺口。
- V1 不自动获取完整市场价格，价格相关信号必须能降级成“价格证据缺失”或用户手动补证据。

**验收标准**：
- 最低：手动刷新或采集任务结束后，至少能从现有 EventCluster 生成 OpportunityCandidate；候选能显示敏感信号、机会类型、价值路径、证据缺口和评分拆解。
- 回归：EventCluster 原列表和旧版简报接口仍能返回数据；单个连接器失败不阻断候选生成。

---

## Phase 4: 今日机会首页 + 机会流 UI 对齐

**交付内容**：
- 首页按设计稿 p01 改为今日机会候选优先，展示机会候选数、高敏信号、待验证路径、来源健康和右侧解读预览。
- 机会流按设计稿 p02 展示候选标题、来源数/影响窗口、敏感信号、机会类型、评分、证据/缺口、优先级筛选和证据缺口筛选。
- 旧版用户可见文案全部迁移到“机会流 / 今日机会 / 机会候选”口径。

**关键文件**：
- `[修改] src/app/page.tsx` — 首页接入今日机会候选和来源健康。
- `[新增] src/app/opportunities/page.tsx` — 机会流页面入口。
- `[修改] src/app/feed/page.tsx` — 旧路径重定向或显示到 `/opportunities` 的兼容入口。
- `[新增] src/components/workbench/opportunity-feed.tsx` — 候选表格列表，替代面向用户的 `InformationFeed`。
- `[新增] src/components/workbench/today-opportunities-panel.tsx` — 首页统计卡、机会队列和状态说明。
- `[修改] src/components/workbench/insight-preview.tsx` — 右侧预览展示敏感信号、价值路径和证据缺口。
- `[修改] src/components/workbench/topbar.tsx` — 搜索、扫描任务、筛选、刷新入口按 UI 基准对齐。
- `[新增] src/app/api/opportunities/today/route.ts` — 今日机会候选、来源健康和状态变体 API。

**依赖前置 Phase**：
- 依赖 Phase 3（机会候选数据）。

**已知风险**：
- 机会流不应退回普通新闻列表；列表第一层必须直接显示机会判断，而不是只显示新闻标题。
- 评分数字不能暗示收益概率，必须和证据缺口、风险、免责声明同屏出现。

**验收标准**：
- 最低：首页首屏能看到今日机会候选、评分、敏感信号、价值路径和证据缺口；机会流可按优先级和证据缺口筛选。
- 回归：手动链接入口、刷新采集入口、来源健康提示仍可用。

---

## Phase 5: 机会解读卡片 v1.5.1 + 创建验证任务

**交付内容**：
- 机会解读卡片按设计稿 p03 展示摘要、总分、评分拆解、来源轨迹、价值转化路径、证据矩阵、下一步验证和创建验证任务。
- AI schema 输出敏感信号、机会类型、反证条件、价值转化路径、验证任务草案，并保持事实字段来源可审计。
- 用户能从证据缺口或下一步验证动作创建 ValidationTask。

**关键文件**：
- `[修改] src/server/ai/schemas/insight-card-schema.ts` — 增加 v1.5.1 卡片字段和验证任务草案 schema。
- `[修改] src/server/ai/prompts/insight-card.ts` — 提示词改成机会研究员口径，要求来源引用和反证条件。
- `[修改] src/server/services/insight-card-service.ts` — 支持 `opportunityCandidateId` 输入、候选级缓存和降级生成。
- `[修改] src/server/repositories/insight-card-repository.ts` — 增加机会候选关联和 v1.5.1 字段持久化。
- `[新增] src/server/repositories/validation-task-repository.ts` — 验证任务草案保存、状态更新和关联查询。
- `[新增] src/server/services/validation-task-service.ts` — 从卡片证据缺口生成任务并校验 V1 来源边界。
- `[修改] src/components/workbench/insight-panel.tsx` — 展示评分拆解、来源轨迹、证据矩阵和创建验证任务按钮。
- `[新增] src/app/api/validation-tasks/route.ts` — 创建、列表和更新验证任务 API。

**依赖前置 Phase**：
- 依赖 Phase 1（InsightCard、ValidationTask 类型和表）。
- 依赖 Phase 3（OpportunityCandidate）。
- 依赖 Phase 4（候选选择和右侧面板入口）。

**已知风险**：
- OpenAI Structured Outputs 要求 schema 可被严格校验，Zod schema 转 JSON schema 时不能出现根级 union。
- AI 失败时必须降级输出证据不足卡片，不能编造来源、ticker、价格、财报或宏观数据。

**验收标准**：
- 最低：点击机会候选能生成或读取卡片；卡片含事实、敏感信号、机会类型、价值路径、反证条件、风险、证据缺口和验证任务草案；用户能创建一条验证任务。
- 回归：旧 eventClusterId/manualRawItemId 卡片入口仍可用，并能显示内容缺口。

---

## Phase 6: 假设库 + 验证任务 + 后续事件联动

**交付内容**：
- 用户能在验证任务队列中查看待验证、进行中、已补证、无法验证和已关闭任务。
- 用户能把验证任务结果关联回假设状态，更新观察中、待验证、增强、削弱、已兑现、已失效、已归档。
- 后续事件扫描能把新证据关联到假设时间线，并触发站内提醒。

**关键文件**：
- `[新增] src/app/validation-tasks/page.tsx` — 验证任务队列页面。
- `[新增] src/components/validation/validation-task-list.tsx` — 验证任务列表、状态和关联对象展示。
- `[新增] src/components/validation/validation-task-detail.tsx` — 任务结果摘要、证据链接和关闭动作。
- `[修改] src/components/hypotheses/hypothesis-detail.tsx` — 展示关联验证任务和证据变化。
- `[修改] src/components/hypotheses/evidence-timeline.tsx` — 区分新闻证据、一手证据、数据证据、价格证据和反方证据。
- `[修改] src/server/jobs/refresh-hypotheses-job.ts` — 扫描已保存假设和验证任务的新证据。
- `[修改] src/server/services/hypothesis-tracking-service.ts` — 统一假设状态、验证指标和验证任务结果。
- `[修改] src/server/services/notification-service.ts` — 复盘到期和新证据提醒。

**依赖前置 Phase**：
- 依赖 Phase 5（验证任务创建）。

**已知风险**：
- 验证任务结果不能自动改写假设结论；系统只能提示增强、削弱或无法验证，最终状态由用户确认。

**验收标准**：
- 最低：用户能查看验证任务队列，修改任务状态，并在假设详情看到关联任务和证据时间线。
- 回归：原假设库列表、状态修改、复盘记录和通知入口仍正常。

---

## Phase 7: 关注列表 / 学习 / 手动线索 / 导出对齐

**交付内容**：
- 关注列表影响扫描任务、候选评分和用户关注匹配度。
- 手动链接、研究问题和学习笔记能承接 OpportunityCandidate 与 ValidationTask。
- Markdown / CSV 导出支持今日机会候选、机会解读卡片和假设集合，并过滤密钥和未授权全文。

**关键文件**：
- `[修改] src/server/services/watch-target-service.ts` — 关注对象参与扫描任务和候选评分。
- `[修改] src/components/watchlist/watchlist-view.tsx` — 关注对象显示类型、关键词、优先级、默认过滤规则和最近匹配。
- `[修改] src/server/services/manual-link-service.ts` — 手动链接可生成候选、卡片和验证任务入口。
- `[修改] src/app/api/research-questions/route.ts` — 研究问题允许转成 ValidationTask 草案。
- `[修改] src/server/services/learning-service.ts` — 学习笔记关联机会候选、卡片和假设。
- `[修改] src/components/learning/learning-mode-view.tsx` — 学习模式保持工作台风格，支持从卡片和假设进入。
- `[修改] src/server/services/export-markdown-service.ts` — 导出今日机会、卡片、假设和证据缺口。
- `[修改] src/server/services/export-csv-service.ts` — CSV 导出机会候选评分拆解和验证任务状态。

**依赖前置 Phase**：
- 依赖 Phase 3（OpportunityCandidate）。
- 依赖 Phase 5（ValidationTask 和卡片 v1.5.1 字段）。

**已知风险**：
- 导出不能包含 API Key、User-Agent 明文、未授权全文或 AI prompt 明文。
- 学习模式不能变成课程平台或文章阅读器，仍保持工作台风格。

**验收标准**：
- 最低：手动链接能进入机会候选链路；研究问题可转验证任务；导出文件包含机会候选评分和证据缺口且不泄露凭证。
- 回归：关注列表、学习笔记、导出旧入口仍可访问。

---

## Phase 8: 发布前质量门禁 + 本地交付

**交付内容**：
- 系统健康检查覆盖数据库、数据源、密钥遮罩、采集预算、AI 配置、机会候选和验证任务表。
- 安全审计检查密钥泄露、Prompt 泄露、导出泄露、XSS 风险和未授权全文保存风险。
- 完成本地 Web 服务交付前的构建、数据库自检和浏览器冒烟测试。

**关键文件**：
- `[修改] src/server/services/system-health-service.ts` — 增加机会候选、扫描任务、验证任务和来源健康检查。
- `[修改] src/server/services/security-audit-service.ts` — 增加导出隐私、AI prompt、凭证和来源边界审计。
- `[修改] src/app/api/system/health/route.ts` — 暴露健康检查摘要。
- `[修改] src/app/error.tsx` — 全局错误态保留证据不足和连接器降级解释。
- `[修改] src/app/loading.tsx` — 加载态对齐设计稿状态变体。
- `[修改] src/components/workbench/workbench-error-state.tsx` — 对齐“暂无高可信机会 / 部分来源不可用 / 不能生成机会结论”状态。
- `[修改] package.json` — 保留 `typecheck`、`build`、`db:migrate`、`db:self-test`，只在需要时新增审计脚本。

**依赖前置 Phase**：
- 依赖 Phase 1 至 Phase 7。

**已知风险**：
- 本项目是本地 Web 服务，关闭应用后不保证后台采集；发布说明必须写清楚。
- 完整实时行情、社媒监听、YouTube 字幕和多模态分析不进入 V1。

**验收标准**：
- 最低：`pnpm typecheck`、`pnpm build`、`pnpm db:migrate`、`pnpm db:self-test` 全部通过；本地启动后能完成首页、机会流、卡片、验证任务、假设库、设置页的冒烟路径。
- 回归：已有数据源配置和本地数据库不会被迁移清空。

---

## 技术栈

版本以 `package.json` 当前锁定值为准。2026-05-11 已核对 Next.js 16 官方升级说明、Drizzle SQLite 官方文档和 OpenAI Structured Outputs 官方文档；发布前仍需跑 `pnpm audit` 和本地构建。

| 层级 | 技术 | 版本 | 说明 |
|------|------|------|------|
| 运行时 | Node.js | >=24.15.0 <25 | 与 `package.json.engines` 一致 |
| 包管理 | pnpm | 10.33.4 | 与 `packageManager` 一致 |
| 框架 | Next.js App Router | 16.2.5 | 现有项目已采用 Next 16；官方升级说明覆盖 React 19.2 路线 |
| UI 运行库 | React / React DOM | 19.2.6 | 与 Next 16 组合使用 |
| 语言 | TypeScript | 5.9.2 | 项目类型检查入口为 `pnpm typecheck` |
| 样式 | Tailwind CSS + @tailwindcss/postcss | 4.2.4 | 当前项目已用 CSS 变量 + Tailwind v4 入口 |
| 图标 | lucide-react | 1.14.0 | 工作台按钮和状态图标 |
| 数据库 | SQLite + better-sqlite3 | better-sqlite3 12.9.0 | 本地优先存储，适合个人版；高并发团队版再迁 PostgreSQL |
| ORM / 迁移 | Drizzle ORM / Drizzle Kit | 0.45.2 / 0.31.10 | Drizzle 官方支持 SQLite 和 better-sqlite3 方案 |
| Schema 校验 | Zod | 4.4.3 | API 输入、AI 输出和前端类型保护 |
| RSS 解析 | fast-xml-parser | 5.7.3 | V1 RSS 连接器 |
| AI 接入 | OpenAI Responses REST API | 服务端 fetch | 只从服务端读取 `OPENAI_API_KEY`，使用 JSON Schema Structured Outputs |
| 部署方式 | 本地 Web 服务 | Next start | V1 不做云端多租户和团队权限 |

## 技术验证依据

- Next.js 16 官方升级说明：`https://nextjs.org/docs/app/guides/upgrading/version-16`
- Drizzle SQLite 官方文档：`https://orm.drizzle.team/docs/get-started-sqlite`
- OpenAI Structured Outputs 官方文档：`https://platform.openai.com/docs/guides/structured-outputs?api-mode=responses`
- better-sqlite3 12.9.0 安全状态参考：`https://security.snyk.io/package/npm/better-sqlite3/12.9.0`

## 数据库表

| 表名 | 创建 Phase | 修改记录 | 用途（含外键关系）|
|------|-----------|---------|------|
| `app_settings` | 当前代码基线 | — | 全局设置和值类型，支持加密标记 |
| `sources` | 当前代码基线 | Phase 1 保留来源实例健康口径 | 数据源配置，记录连接器类型、启用状态、刷新频率、失败状态和连接器版本 |
| `source_credentials` | 当前代码基线 | — | 加密凭证，`source_credentials.source_id → sources.id` |
| `source_budgets` | 当前代码基线 | — | 每日调用上限、剩余额度、最小刷新间隔，`source_budgets.source_id → sources.id` |
| `source_runs` | 当前代码基线 | — | 连接器运行日志，`source_runs.source_id → sources.id` |
| `job_runs` | 当前代码基线 | Phase 3 写入候选生成状态 | 手动刷新、定时采集、候选生成和假设扫描任务日志 |
| `fred_series` | 当前代码基线 | — | V1 默认 FRED 指标配置 |
| `entities` | 当前代码基线 | — | 标准化公司、国家、行业、资产、商品、宏观指标和政策主题 |
| `watch_targets` | 当前代码基线 | Phase 7 参与评分 | 关注对象，`watch_targets.entity_id → entities.id` |
| `raw_items` | 当前代码基线 | — | 原始信息条目，`raw_items.source_id → sources.id` |
| `event_clusters` | 当前代码基线 | Phase 1 保留兼容评分，Phase 3 输出候选引用 | 事件聚类主表 |
| `event_cluster_items` | 当前代码基线 | — | 事件和原始条目关系，`event_cluster_items.event_cluster_id → event_clusters.id` |
| `scan_tasks` | Phase 1 | Phase 2 增加模板和启用状态读写 | 机会扫描任务，记录视角、关键词、实体、时间窗口、机会类型偏好和排除条件 |
| `opportunity_candidates` | Phase 1 | Phase 3 写入评分拆解和候选状态 | 机会候选，关联 `event_clusters.id`、`scan_tasks.id` 和后续 `hypotheses.id` |
| `evidence` | 当前代码基线 | Phase 5 支持验证任务关联 | 证据对象，关联事件、卡片、假设和验证任务 |
| `insight_cards` | 当前代码基线 | Phase 1/5 增加机会候选、价值路径、评分拆解、验证任务草案字段 | 机会解读卡片，关联 `opportunity_candidates.id`、`event_clusters.id` 或 `raw_items.id` |
| `validation_metrics` | 当前代码基线 | Phase 6 与验证任务联动 | 假设验证指标，`validation_metrics.hypothesis_id → hypotheses.id` |
| `validation_tasks` | Phase 1 | Phase 5/6 增加卡片创建和状态流转 | 验证任务，关联机会候选、卡片、假设和证据 |
| `hypotheses` | 当前代码基线 | Phase 6 关联验证任务状态 | 投资假设，`hypotheses.insight_card_id → insight_cards.id` |
| `review_logs` | 当前代码基线 | Phase 6 记录验证任务驱动的状态变化 | 复盘记录，`review_logs.hypothesis_id → hypotheses.id` |
| `notifications` | 当前代码基线 | Phase 6 增加验证任务提醒 | 站内提醒，关联假设或事件 |
| `learning_notes` | 当前代码基线 | Phase 7 关联机会候选 | 学习笔记，关联事件、卡片和假设 |
| `export_jobs` | 当前代码基线 | Phase 7 记录候选和验证任务导出 | 导出任务日志和隐私审计结果 |
| `embedding_vectors` | Phase 1 | Phase 7 用于相似线索和学习检索 | 信息、机会候选、假设、概念和笔记的向量 JSON |

## 开发规则

**项目特定规则**：
- 包管理器：pnpm。
- V1 只做本地 Web 服务，不实现团队空间、权限、协作评论、移动 App、券商接入、自动交易或高频行情。
- 数据源 API Key 和 SEC User-Agent 通过服务端本地加密凭证保存；OpenAI Key 只从服务端环境变量 `OPENAI_API_KEY` 读取。
- 所有外部连接器必须实现 `Connector` 统一接口，并记录 `source_runs`；失败时降级单个来源，不阻塞全局机会简报。
- 手动刷新、定时采集、机会候选生成、验证任务检查和假设扫描必须通过 `job-runner` 记录 `job_runs`。
- AI 输出必须经过 Zod schema 校验；事实、敏感信号、机会类型、推断、假设、价值转化路径、反证条件、风险、证据缺口和下一步研究必须分字段保存。
- 不允许生成买入、卖出、仓位、收益承诺或违法灰色赚钱渠道文案；所有卡片、候选和假设都必须保留学习研究免责声明。
- 设计稿中的 Reddit、搜索趋势、政府公告、公司公告、市场价格不作为 V1 默认自动连接器；没有接入来源时必须显示为证据缺口或 V2 候选。
- 数据库迁移只做向前兼容新增表/新增列，不清空用户本地数据。
- 每个 Phase 完成时至少运行：`pnpm typecheck`；涉及数据库运行 `pnpm db:migrate` 和 `pnpm db:self-test`；发布前运行 `pnpm build`。

**通用规则**：
- 详细见 dev-builder SKILL.md，本文件不重复定义。
