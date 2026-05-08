# Development Plan — Global Alpha Radar

> 本文件记录 Global Alpha Radar 项目的开发阶段划分、当前进度和剩余工作。
> 新 session 启动时应首先阅读此文件，了解项目状态后再继续开发。

**基于信息**：
- 源 Spec：Product-Spec.md v1.4
- 源 Brief：Design-Brief.md
- 设计导出：design-exports/*.png
- 生成日期：2026-05-07
- 覆盖 Spec 功能：20 个 / 总 20 个

---

## 功能覆盖矩阵

| Spec 功能 | 覆盖 Phase |
| --- | --- |
| 配置情报源 | Phase 3 |
| 管理凭证与采集预算 | Phase 2、Phase 3 |
| 采集已覆盖来源信息流 | Phase 4、Phase 5 |
| 生成每日情报简报 | Phase 5、Phase 6 |
| 生成信息差卡片 | Phase 7 |
| 识别转化周期 | Phase 5、Phase 7 |
| 计算信息优先级评分 | Phase 5 |
| 建立投资假设库 | Phase 8 |
| 跟踪后续事件 | Phase 9 |
| 评估信息覆盖与缺口 | Phase 5、Phase 7、Phase 9 |
| 提供学习模式 | Phase 7、Phase 10 |
| 标注风险与免责声明 | Phase 6、Phase 7、Phase 8 |
| 保存与复盘研究记录 | Phase 8 |
| 管理关注列表 | Phase 10 |
| 手动添加线索 | Phase 4、Phase 6、Phase 7 |
| 生成研究问题 | Phase 7、Phase 10 |
| 导出简报与假设 | Phase 11 |
| 多语言摘要 | Phase 7 |
| 基础通知提醒 | Phase 9 |
| 来源可信度标注 | Phase 5、Phase 6、Phase 7 |

## 功能依赖图

`项目骨架` → `SQLite 数据模型 + 本地密钥` → `数据源设置` → `采集任务队列 / 连接器采集` → `归一化 / 聚类 / 评分` → `今日简报工作台 / 信息流` → `AI 信息差卡片` → `假设库 / 复盘` → `后续事件跟踪 / 通知` → `关注列表 / 学习模式` → `导出与收尾`

---

## Phase 1: Next.js 工作台骨架 + 设计系统落地

**交付内容**：
- 创建 Next.js App Router 项目骨架，用户能打开本地 Web 工作台。
- 落地左侧导航、顶部工具栏、三栏工作台基础布局。
- 定义 Global Alpha Radar 的设计 token、标签、按钮和空状态组件。

**关键文件**：
- `[新增] package.json` — 固定脚本、依赖和 pnpm 包管理入口。
- `[新增] next.config.ts` — Next.js 运行配置。
- `[新增] src/app/layout.tsx` — App Router 根布局。
- `[新增] src/app/page.tsx` — 今日简报工作台首页入口。
- `[新增] src/app/globals.css` — Tailwind v4 入口和设计变量。
- `[新增] src/components/layout/app-shell.tsx` — 左侧导航 + 主内容区 + 右侧面板外壳。
- `[新增] src/components/ui/tag.tsx` — 周期、风险、置信度、来源、证据标签组件。
- `[新增] src/lib/design-tokens.ts` — 设计稿色彩、间距、圆角和状态枚举。

**依赖前置 Phase**：
- 无（独立 Phase，项目骨架）。

**已知风险**：
- Next.js 16 默认使用 Turbopack；如果后续依赖引入不兼容配置，需要优先简化构建配置。

**验收标准**：
- 最低：`pnpm build` 通过 + `pnpm dev` 启动 + 浏览器显示三栏工作台骨架。
- 回归：无（首个 Phase）。

---

## Phase 2: SQLite 数据模型 + 本地凭证安全基础

**交付内容**：
- 创建 SQLite 数据库、Drizzle schema 和迁移命令，系统能初始化 V1 核心对象模型。
- 实现 API Key / User-Agent 的服务端本地加密保存，不进入浏览器 LocalStorage。
- 建立连接器预算、失败状态、运行日志和默认 FRED series 配置。

**关键文件**：
- `[新增] src/db/schema.ts` — Source、RawItem、EventCluster、InsightCard、Hypothesis 等表定义。
- `[新增] src/db/client.ts` — better-sqlite3 + Drizzle 数据库连接。
- `[新增] src/db/migrate.ts` — 本地迁移执行入口。
- `[新增] src/db/seed.ts` — 默认连接器、FRED series 和示例空状态种子。
- `[新增] drizzle.config.ts` — Drizzle Kit 迁移配置。
- `[新增] src/lib/crypto/secret-store.ts` — 服务端密钥加密、解密和遮罩显示。
- `[新增] src/server/repositories/settings-repository.ts` — 应用设置和密钥引用读写。
- `[新增] src/server/repositories/source-repository.ts` — 数据源、预算、状态和运行日志读写。

**依赖前置 Phase**：
- 依赖 Phase 1（需要项目骨架和运行脚本承载数据库初始化）。

**已知风险**：
- Node 24 + better-sqlite3 原生模块安装依赖预编译包；首轮实现必须在本机验证安装和构建。

**验收标准**：
- 最低：能运行迁移 + 创建本地 SQLite 文件 + 写入和读取加密后的测试凭证 + 前端无法读取明文密钥。
- 回归：Phase 1 的工作台骨架仍能启动。

---

## Phase 3: 数据源设置 + 连接器状态页

**交付内容**：
- 用户能在数据源设置页启用 GDELT、RSS、手动链接、YouTube、SEC EDGAR、FRED。
- 用户能配置关键词、地区、语言、行业、资产类别、刷新频率和每日调用预算。
- 用户能测试连接器并看到正常、未配置、降级、失败、配额不足和最近失败原因。

**关键文件**：
- `[新增] src/app/settings/page.tsx` — 数据源设置页面。
- `[新增] src/components/settings/source-settings-view.tsx` — 设置页主视图。
- `[新增] src/components/settings/connector-card.tsx` — 单个连接器配置和状态卡片。
- `[新增] src/components/settings/credential-field.tsx` — 隐藏显示、替换和保存凭证的输入控件。
- `[新增] src/app/api/sources/route.ts` — 数据源列表、创建和更新 API。
- `[新增] src/app/api/sources/[sourceId]/test/route.ts` — 单个连接器测试 API。
- `[新增] src/server/actions/source-actions.ts` — 设置页服务端动作。
- `[新增] src/server/services/source-budget-service.ts` — 预算扣减、剩余额度和降级判定。

**依赖前置 Phase**：
- 依赖 Phase 2（设置页依赖 Source、Credential、Budget 和 SourceRun 表）。

**已知风险**：
- SEC EDGAR User-Agent 合规配置必须在 UI 和 API 中强制校验，不能允许空 User-Agent 执行测试采集。

**验收标准**：
- 最低：用户能保存一个 RSS、一个 YouTube Key、一个 FRED Key 和一个 SEC User-Agent，并看到连接器状态变化。
- 回归：Phase 2 的迁移、密钥遮罩和预算读写仍正常。

---

## Phase 4: 采集任务队列 + V1 连接器 + 手动线索入口

**交付内容**：
- 系统能按刷新频率创建采集任务，手动刷新和定时刷新复用同一个任务执行器。
- 系统能按统一接口采集 GDELT、RSS、YouTube 元数据、SEC EDGAR company submissions/company facts、FRED 指标和手动链接。
- 用户能粘贴手动链接或 YouTube 链接，系统保存链接、摘要、来源类型、原始元数据和后续 AI 卡片生成状态。

**关键文件**：
- `[新增] src/server/connectors/types.ts` — 连接器统一接口、预算输入和采集结果类型。
- `[新增] src/server/connectors/built-in-connectors.ts` — GDELT、RSS、YouTube、SEC EDGAR 和 FRED 的 V1 连接器实现。
- `[新增] src/server/services/manual-link-service.ts` — 手动链接保存、来源识别和摘要字段整理。
- `[新增] src/server/jobs/source-refresh-job.ts` — 按启用来源、刷新频率、预算和降级状态生成采集任务。
- `[新增] src/server/jobs/job-runner.ts` — 串行执行本地任务、记录成功失败和单连接器降级。
- `[新增] src/server/jobs/scheduler.ts` — 应用启动后按刷新频率创建采集任务，并避免同一来源并发运行。
- `[新增] src/app/api/ingest/refresh/route.ts` — 手动刷新 API，入队后返回任务 ID 和当前状态。
- `[新增] src/app/api/jobs/route.ts` — 查询最近采集任务、失败原因和下次计划刷新时间。

**依赖前置 Phase**：
- 依赖 Phase 3（连接器采集依赖用户启用状态、凭证、预算和刷新频率）。

**已知风险**：
- RSS 源格式差异较大；实现时只保存标题、链接、摘要、发布时间和源元数据，不能把失败源阻塞全局刷新。
- V1 不处理 YouTube 字幕、音频转写或视频画面理解。
- 本地 Web 服务没有常驻守护进程；定时采集以应用启动后的轻量 scheduler 为准，关闭应用时不保证后台运行。

**验收标准**：
- 最低：用户点击刷新会创建任务并写入 RawItem、SourceRun 和 JobRun；到达刷新频率后 scheduler 能自动创建下一轮任务；单个连接器失败时其他连接器继续运行并标记覆盖缺口。
- 回归：Phase 3 的连接器状态页能显示最新成功时间、失败次数、剩余额度和降级状态。

---

## Phase 5: 信息归一化、事件聚类、覆盖缺口和优先级评分

**交付内容**：
- 系统能把 RawItem 归一化为统一字段，并按标题、来源、发布时间、实体和链接去重聚类。
- 系统能计算新颖度、来源可信度、证据完整度、资产相关性、月度转化可能性、风险等级和用户关注匹配度。
- 系统能为事件和卡片标记覆盖来源、缺失来源、证据类型和价格证据缺失。

**关键文件**：
- `[新增] src/server/pipeline/normalize-raw-item.ts` — 原始条目统一字段和语言标记。
- `[新增] src/server/pipeline/cluster-events.ts` — 事件去重、聚类和 EventCluster 生成。
- `[新增] src/server/pipeline/score-event.ts` — 信息优先级评分和可解释原因。
- `[新增] src/server/pipeline/source-credibility.ts` — 官方机构、主流媒体、自媒体、聚合源和手动链接可信度标注。
- `[新增] src/server/pipeline/coverage-gap.ts` — 新闻证据、一手证据、数据证据、价格证据缺口计算。
- `[新增] src/server/repositories/event-repository.ts` — EventCluster 和聚类关系读写。
- `[新增] src/server/repositories/evidence-repository.ts` — Evidence 表读写。
- `[新增] src/server/repositories/watch-target-repository.ts` — 关注对象匹配查询。

**依赖前置 Phase**：
- 依赖 Phase 4（归一化、聚类和评分依赖 RawItem）。

**已知风险**：
- 嵌入向量检索先用 SQLite 中的 JSON 向量字段和本地相似度函数实现；如性能不足，再在后续计划中迁移到专用向量库。

**验收标准**：
- 最低：同一事件的多条新闻能合并为 EventCluster；列表按评分排序；每条事件能显示评分原因和证据缺口。
- 回归：Phase 4 的采集结果仍可追溯到原始链接和连接器运行记录。

---

## Phase 6: 今日简报工作台 + 信息流状态

**交付内容**：
- 用户打开首页能看到今日重点事件、潜在线索、风险事件和需要跟踪的问题。
- 用户能从左侧导航分别进入今日简报和信息流，并通过搜索、日期范围、转化周期、资产类别和风险等级筛选信息流。
- 工作台覆盖默认、加载、空、错误和连接器降级状态，并保留风险提示和免责声明。

**关键文件**：
- `[修改] src/app/page.tsx` — 首页接入真实事件、今日简报和右侧面板状态。
- `[新增] src/app/feed/page.tsx` — 独立信息流页面，承载左侧“信息流”导航目标。
- `[新增] src/components/workbench/topbar.tsx` — 搜索、日期范围、筛选和刷新入口。
- `[新增] src/components/workbench/sidebar.tsx` — 今日简报、信息流、假设库、学习笔记、关注列表、数据源设置导航。
- `[新增] src/components/workbench/information-feed.tsx` — 聚类信息流列表。
- `[新增] src/components/workbench/briefing-panel.tsx` — 今日简报摘要和风险事件区域。
- `[新增] src/app/api/events/route.ts` — 信息流查询 API。
- `[新增] src/app/api/briefings/today/route.ts` — 今日简报读取和生成 API。

**依赖前置 Phase**：
- 依赖 Phase 5（首页依赖 EventCluster、评分、覆盖缺口和来源可信度）。

**已知风险**：
- 首页不能做大面积仪表盘；列表密度和右侧详情必须以设计稿为准。

**验收标准**：
- 最低：用户能在“今日简报”和“信息流”两个入口间切换；能刷新采集、看到事件列表、筛选结果、来源状态和空/错误/降级提示。
- 回归：Phase 5 的评分、证据缺口和来源可信度在首页显示一致。

---

## Phase 7: AI 信息差卡片 + 多语言摘要 + 研究问题

**交付内容**：
- 用户点击事件或手动线索后，系统生成结构化信息差卡片，区分事实、推断、假设、风险、置信度、证据缺口和下一步研究。
- 系统能识别即时观察、1-3 个月、3-12 个月、12-36 个月转化周期，并解释判断依据。
- 系统能对英文或其他语言信息生成中文摘要，保留原文链接并通过 schema 校验防止编造来源。

**关键文件**：
- `[新增] src/server/ai/openai-client.ts` — OpenAI Responses API 服务端客户端，仅读取服务端 `OPENAI_API_KEY` 并暴露配置健康状态。
- `[新增] src/server/ai/prompts/insight-card.ts` — 信息差卡片、摘要和研究问题提示词。
- `[新增] src/server/ai/schemas/insight-card-schema.ts` — Zod 结构化输出校验。
- `[新增] src/server/services/insight-card-service.ts` — 从 EventCluster 或手动 RawItem 生成卡片、缓存、重试和持久化。
- `[新增] src/app/api/insight-cards/route.ts` — 信息差卡片生成和读取 API，支持 `eventClusterId` 或 `manualRawItemId` 输入。
- `[新增] src/app/api/research-questions/route.ts` — 下一步研究问题生成 API。
- `[新增] src/components/workbench/insight-panel.tsx` — 右侧信息差卡片面板。
- `[新增] src/components/workbench/evidence-gap-list.tsx` — 证据缺口、价格证据缺失和免责声明展示。

**依赖前置 Phase**：
- 依赖 Phase 6（AI 卡片入口来自首页事件和右侧解读面板）。

**已知风险**：
- AI 输出不得编造 ticker、价格、财报数据、宏观数据或来源链接；所有输出必须经过 schema 校验，校验失败时显示“证据不足”或生成失败状态。

**验收标准**：
- 最低：用户选择一条事件或一条手动线索后能生成卡片；事实字段只引用已有来源；右侧面板显示保存为假设、保存为学习笔记和下一步研究动作。
- 回归：Phase 6 的信息流筛选、来源状态和风险提示仍正常。

---

## Phase 8: 假设库 + 假设详情 + 复盘记录

**交付内容**：
- 用户能把信息差卡片保存为投资假设，并记录假设句、相关资产/行业、验证指标、触发条件、风险和复盘日期。
- 用户能在假设库按观察中、待验证、增强、削弱、已兑现、已失效、已归档管理假设。
- 用户能打开假设详情查看原始信息、AI 解读、用户笔记、复盘记录和状态变化。

**关键文件**：
- `[新增] src/app/hypotheses/page.tsx` — 假设库列表页。
- `[新增] src/app/hypotheses/[id]/page.tsx` — 假设详情与复盘页。
- `[新增] src/components/hypotheses/hypothesis-list.tsx` — 状态分组假设列表。
- `[新增] src/components/hypotheses/hypothesis-detail.tsx` — 假设详情主区域。
- `[新增] src/components/hypotheses/review-editor.tsx` — 用户笔记、复盘结论和经验总结编辑器。
- `[新增] src/components/hypotheses/status-control.tsx` — 假设状态切换控件。
- `[新增] src/app/api/hypotheses/route.ts` — 假设创建、列表和状态更新 API。
- `[新增] src/server/repositories/hypothesis-repository.ts` — Hypothesis、ValidationMetric 和 ReviewLog 读写。

**依赖前置 Phase**：
- 依赖 Phase 7（假设保存依赖结构化信息差卡片）。

**已知风险**：
- 兑现判断必须基于保存时写下的验证指标；编辑复盘时不能覆盖原始假设内容和原始 AI 输出。

**验收标准**：
- 最低：用户能从卡片保存假设、在假设库看到分组列表、打开详情并新增一条复盘记录。
- 回归：Phase 7 的卡片生成和证据缺口展示仍正常。

---

## Phase 9: 后续事件跟踪 + 基础通知 + 覆盖缺口追踪

**交付内容**：
- 系统能扫描已保存假设相关的新 EventCluster，并关联到假设时间线。
- 系统能在复盘日期到期或假设出现新证据时生成站内提醒。
- 系统能在假设详情中显示新闻证据、一手证据、数据证据、价格证据缺失和反方证据变化。

**关键文件**：
- `[新增] src/server/jobs/refresh-hypotheses-job.ts` — 已保存假设关联事件扫描任务，通过 `job-runner` 记录任务状态。
- `[新增] src/server/services/hypothesis-tracking-service.ts` — 假设匹配、证据增强、削弱和推翻判定。
- `[新增] src/server/services/notification-service.ts` — 复盘到期和新证据提醒生成。
- `[新增] src/components/hypotheses/evidence-timeline.tsx` — 假设详情证据时间线。
- `[新增] src/components/notifications/inbox-popover.tsx` — 站内提醒入口。
- `[新增] src/app/api/notifications/route.ts` — 通知列表和已读 API。
- `[新增] src/app/api/hypotheses/[id]/events/route.ts` — 单条假设关联事件 API。
- `[新增] src/server/repositories/notification-repository.ts` — Notification 读写。

**依赖前置 Phase**：
- 依赖 Phase 8（跟踪对象来自已保存假设和验证指标）。

**已知风险**：
- V1 不做突发事件推送、移动推送或复杂通知规则；通知只服务复盘到期和已保存假设的新证据。

**验收标准**：
- 最低：到期假设能生成站内提醒；刷新后新事件能追加到假设时间线；证据变化不会自动改写用户复盘结论。
- 回归：Phase 8 的状态切换、复盘记录和详情页面仍正常。

---

## Phase 10: 关注列表 + 学习模式

**交付内容**：
- 用户能管理国家、行业、公司、ETF、商品、加密资产和关键词等关注对象，并设置优先级和关注原因。
- 用户能在信息差卡片或假设详情中点击概念、公司、行业、指标或政策术语，查看解释、投资常识、案例和风险提示。
- 用户能从信息差卡片、术语解释或假设生成学习笔记，并把研究问题关联回事件或假设。

**关键文件**：
- `[新增] src/app/watchlist/page.tsx` — 关注列表页面。
- `[新增] src/components/watchlist/watchlist-view.tsx` — 关注对象列表、筛选、统计、新增和编辑表单。
- `[新增] src/app/learning/page.tsx` — 学习模式页面。
- `[新增] src/components/learning/learning-mode-view.tsx` — 学习卡片列表和阅读面板。
- `[新增] src/components/learning/term-explainer.tsx` — 卡片和假设详情中的术语解释弹层。
- `[新增] src/app/api/watch-targets/route.ts` — WatchTarget CRUD API。
- `[新增] src/app/api/learning/route.ts` — 术语解释、LearningNote 创建、列表和关联 API。
- `[新增] src/server/services/learning-service.ts` — 概念解释、学习笔记和关联信息保存。

**依赖前置 Phase**：
- 依赖 Phase 7（学习笔记可由信息差卡片生成）。
- 依赖 Phase 5（关注对象用于评分中的用户关注匹配度）。

**已知风险**：
- 学习模式必须保持工作台风格，不能变成课程平台或营销文章页。

**验收标准**：
- 最低：用户能新增关注对象、在评分中体现匹配度、点击一个术语查看解释、保存一条学习笔记并从学习模式打开。
- 回归：Phase 5 的评分理由、Phase 7 的研究问题和 Phase 8 的假设详情关联仍正常。

---

## Phase 11: Markdown / CSV 导出 + 安全与运行收尾

**交付内容**：
- 用户能按日期导出今日简报 Markdown / CSV，按假设集合导出假设 Markdown / CSV。
- 系统能在导出中排除 API Key、内部错误堆栈、AI prompt 和未授权全文内容。
- 系统提供本地健康检查，确认数据库、连接器配置、密钥遮罩、采集预算和 AI 配置状态。

**关键文件**：
- `[新增] src/app/api/export/briefing/route.ts` — 简报 Markdown / CSV 导出 API。
- `[新增] src/app/api/export/hypotheses/route.ts` — 假设 Markdown / CSV 导出 API。
- `[新增] src/server/services/export-markdown-service.ts` — Markdown 导出内容组装。
- `[新增] src/server/services/export-csv-service.ts` — CSV 导出内容组装。
- `[新增] src/components/export/export-dialog.tsx` — 导出范围、格式和确认控件。
- `[新增] src/server/services/security-audit-service.ts` — 导出脱敏、密钥泄露检查和日志过滤。
- `[新增] src/app/api/system/health/route.ts` — 本地健康检查 API。
- `[新增] docs/fred-series.md` — V1 默认 FRED series、用途和来源链接说明。

**依赖前置 Phase**：
- 依赖 Phase 6（导出简报依赖 Briefing 和 EventCluster）。
- 依赖 Phase 8（导出假设依赖 Hypothesis、InsightCard 和 ReviewLog）。

**已知风险**：
- V1 不导出 PDF；如果用户后续要求 PDF，应作为新的 Spec 变更进入计划迭代。

**验收标准**：
- 最低：用户能导出当天简报和一个假设集合；导出文件不包含明文 API Key、不包含未授权全文、不包含内部 prompt。
- 回归：Phase 3 的密钥遮罩、Phase 4 的原始来源链接、Phase 7 的引用来源和 Phase 8 的复盘记录仍正常。

---

## 技术栈

| 层级 | 技术 | 版本 | 说明 |
|------|------|------|------|
| 运行时 | Node.js | 24.15.0 LTS | 固定当前 v24 LTS；Next.js 16.2.5 最低要求 Node.js 20.9.0+。 |
| 包管理 | pnpm | 10.33.4 | 生成 `pnpm-lock.yaml`，通过 Corepack 固定项目包管理器版本。 |
| Web 框架 | Next.js App Router | 16.2.5 | 全栈 Web、API Routes、本地服务优先；Next.js 16 默认 Turbopack。 |
| UI 运行库 | React / React DOM | 19.2.6 | 与 Next.js 16.2.5 peerDependencies 的 React 19 范围兼容。 |
| 语言 | TypeScript | 5.9.2 | 固定 Next.js 16.2.5 发布包使用的 TypeScript minor，避免首轮引入 TypeScript 6 兼容风险。 |
| 样式 | Tailwind CSS | 4.2.4 | CSS-first 配置，设计 token 写入 `src/app/globals.css`。 |
| 图标 | lucide-react | 1.14.0 | 工作台按钮、导航、状态和操作图标；peerDependencies 支持 React 19。 |
| ORM | Drizzle ORM + Drizzle Kit | 0.45.2 / 0.31.10 | 类型安全 SQL schema、迁移和 SQLite 查询。 |
| 数据库 | SQLite + better-sqlite3 | 12.9.0 | 本地优先、单用户个人工作台；better-sqlite3 支持 Node 24。 |
| Schema 校验 | Zod | 4.4.3 | AI 结构化输出、API 输入和连接器结果校验。 |
| AI 引擎 | OpenAI Responses API + openai Node SDK | 6.36.0 | 服务端生成每日简报、信息差卡片、摘要和研究问题。 |
| 部署 | 本地 Web 服务 | Node 24.15.0 + pnpm 10.33.4 | V1 本机运行；后续服务器部署另行规划。 |

**版本核实来源**：
- Node.js 24.15.0：<https://nodejs.org/dist/latest-v24.x/>
- pnpm 10.33.4：<https://registry.npmjs.org/pnpm/latest>
- Next.js 16.2.5：<https://registry.npmjs.org/next/latest>
- React / React DOM 19.2.6：<https://registry.npmjs.org/react/latest>、<https://registry.npmjs.org/react-dom/latest>
- TypeScript 5.9.2：<https://registry.npmjs.org/typescript/5.9.2>
- Tailwind CSS 4.2.4：<https://registry.npmjs.org/tailwindcss/latest>
- lucide-react 1.14.0：<https://registry.npmjs.org/lucide-react/latest>
- Drizzle ORM 0.45.2 / Drizzle Kit 0.31.10：<https://registry.npmjs.org/drizzle-orm/latest>、<https://registry.npmjs.org/drizzle-kit/latest>
- better-sqlite3 12.9.0：<https://registry.npmjs.org/better-sqlite3/latest>
- Zod 4.4.3：<https://registry.npmjs.org/zod/latest>
- OpenAI Node SDK 6.36.0 / Responses API：<https://registry.npmjs.org/openai/latest>、<https://platform.openai.com/docs/api-reference/responses>

## V1 默认 FRED Series

| 类别 | Series ID | 名称 | 用途 |
| --- | --- | --- | --- |
| 利率 | `FEDFUNDS` | Federal Funds Effective Rate | 观察政策利率周期。 |
| 利率 | `DGS10` | 10-Year Treasury Constant Maturity | 观察长端利率变化。 |
| 利率 | `DGS2` | 2-Year Treasury Constant Maturity | 观察短端利率和收益率曲线。 |
| 通胀 | `CPIAUCSL` | CPI All Items | 观察总体通胀。 |
| 通胀 | `CPILFESL` | Core CPI | 观察核心通胀。 |
| 通胀 | `PCEPI` | PCE Price Index | 观察 PCE 通胀。 |
| 通胀 | `PCEPILFE` | Core PCE Price Index | 观察核心 PCE 通胀。 |
| 就业 | `PAYEMS` | All Employees, Total Nonfarm | 观察非农就业。 |
| 就业 | `UNRATE` | Unemployment Rate | 观察失业率。 |
| 就业 | `ICSA` | Initial Claims | 观察初请失业金。 |
| 增长 | `GDPC1` | Real Gross Domestic Product | 观察实际 GDP。 |
| 增长 | `INDPRO` | Industrial Production: Total Index | 观察工业生产。 |
| 增长 | `RSAFS` | Advance Retail Sales | 观察零售销售。 |
| 能源 | `DCOILWTICO` | WTI Cushing Crude Oil Price | 观察能源冲击。 |
| 金融条件 | `DTWEXBGS` | Nominal Broad U.S. Dollar Index | 观察美元指数代理。 |
| 金融条件 | `NFCI` | Chicago Fed National Financial Conditions Index | 观察金融条件代理。 |

**FRED 来源核实**：上述 series 均来自 FRED 官方 series 页面，落地文档见 Phase 11 的 `docs/fred-series.md`。

## 数据库表

| 表名 | 创建 Phase | 修改记录 | 用途（含外键关系）|
|------|-----------|---------|------|
| `app_settings` | Phase 2 | — | 本地应用设置、默认刷新频率和全局安全选项。 |
| `sources` | Phase 2 | Phase 3 增加 UI 状态字段 | 数据源配置，记录连接器类型、启用状态、刷新频率和失败状态。 |
| `source_credentials` | Phase 2 | — | 加密凭证引用，`source_credentials.source_id → sources.id`。 |
| `source_budgets` | Phase 2 | — | 每日调用上限、剩余额度和最小刷新间隔，`source_budgets.source_id → sources.id`。 |
| `source_runs` | Phase 2 | Phase 4 记录采集批次统计 | 每次连接器运行日志，`source_runs.source_id → sources.id`。 |
| `job_runs` | Phase 4 | — | 手动刷新、定时采集和假设扫描任务状态，关联触发来源、运行结果和失败原因。 |
| `entities` | Phase 2 | Phase 10 增加用户别名字段 | 公司、国家、行业、资产、商品、宏观指标、人物或政策主题。 |
| `watch_targets` | Phase 2 | Phase 10 增加关注原因和默认过滤规则 | 用户关注对象，`watch_targets.entity_id → entities.id`。 |
| `raw_items` | Phase 2 | Phase 4 增加原始元数据 JSON 和手动线索状态 | 原始信息条目，`raw_items.source_id → sources.id`；手动线索以 `source_type=manual` 保存。 |
| `event_clusters` | Phase 2 | Phase 5 增加评分和覆盖缺口字段 | 聚类事件主表。 |
| `event_cluster_items` | Phase 5 | — | 聚类与原始条目关系，`event_cluster_items.event_cluster_id → event_clusters.id`，`raw_item_id → raw_items.id`。 |
| `evidence` | Phase 2 | Phase 5 增加证据缺口和反方证据标记 | 新闻证据、一手证据、数据证据、价格证据和反方证据，关联事件、卡片或假设。 |
| `embedding_vectors` | Phase 5 | — | 事件、假设、概念和笔记的向量 JSON，关联目标类型和目标 ID。 |
| `briefings` | Phase 6 | Phase 11 支持导出时间戳 | 每日简报摘要、风险事件、潜在线索和覆盖缺口。 |
| `insight_cards` | Phase 7 | — | 信息差卡片，关联 `event_clusters.id` 或手动线索对应的 `raw_items.id`。 |
| `hypotheses` | Phase 8 | Phase 9 增加最近证据变化字段 | 投资假设，`hypotheses.insight_card_id → insight_cards.id`。 |
| `validation_metrics` | Phase 8 | — | 验证指标，`validation_metrics.hypothesis_id → hypotheses.id`。 |
| `review_logs` | Phase 8 | — | 用户复盘记录，`review_logs.hypothesis_id → hypotheses.id`。 |
| `notifications` | Phase 9 | — | 站内提醒，关联假设、事件或复盘日期。 |
| `learning_notes` | Phase 10 | — | 术语解释和学习笔记，关联概念、卡片、事件或假设。 |
| `export_jobs` | Phase 11 | — | Markdown / CSV 导出记录和脱敏检查结果。 |

## 开发规则

**项目特定规则**：
- 包管理器：pnpm。
- V1 只做本地 Web 服务，不实现团队空间、权限、协作评论、移动 App、券商接入或自动交易。
- 数据源 API Key 和 SEC User-Agent 通过本地加密凭证保存；OpenAI Key 只从服务端环境变量 `OPENAI_API_KEY` 读取。所有密钥都不写入浏览器 LocalStorage、不进入日志、不进入导出文件、不进入 AI prompt 明文。
- 所有外部连接器必须实现 `Connector` 统一接口，并记录 `source_runs`，失败时降级单个来源而不是阻塞全局简报。
- 手动刷新、定时采集和假设扫描必须通过 `job-runner` 统一记录 `job_runs`，不能在页面 API 中直接串联多个外部连接器。
- AI 输出必须通过 Zod schema 校验；事实、推断、假设、风险、证据缺口和下一步研究必须分字段保存。
- 禁止生成买入、卖出、仓位或收益承诺文案；所有卡片和假设都必须显示学习研究免责声明。
- V1 只导出 Markdown / CSV；PDF、YouTube 字幕、音频转写、视频画面理解和完整实时行情均不进入本计划。
- FRED 默认 series 固定写入种子数据，用户可在设置页禁用或调整预算。

**通用规则**（按 dev-builder [开发规则]）：
- 详细见 dev-builder SKILL.md，本文件不重复定义。
