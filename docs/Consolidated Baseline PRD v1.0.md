# AI Creator Brief Tool

## Product Requirements Document (PRD)

# 0. Document Overview｜文档概览

| Item | Description |
|---|---|
| Product Name | AI Creator Brief Tool |
| Document Version | v1.0 — Consolidated Baseline |
| Product Owner | Emily Zhu |
| Baseline Snapshot | December 19, 2026 |
| Product Type | AI-assisted Creator Marketing Productivity Tool |
| Platform | Web Application |
| Primary Channel | TikTok |
| Target Users | Brand & Creator Marketing Teams |
| Current Stage | Pre-AI Functional Prototype — Feature Freeze |
| Document Status | Draft for Product Review（Before Skills Review） |

## 0.1 Document Purpose｜文档目的

本文档整合产品背景、问题定义、目标、功能需求、重要决策与当前开发状态，为后续 Product Review、Real AI Integration、Product Validation 和 Deployment 提供统一依据。

| Status | Definition |
|---|---|
| Implemented | 根据当前项目文档已实现；尚需独立代码及测试验证。 |
| Implemented with Mock | 交互与结构化生成流程已实现，生成服务仍为 Mock API。 |
| Confirmed Decision | 当前有效的产品决策，不表示已经验证用户偏好。 |
| Unvalidated Hypothesis | 尚未经过正式验证的产品假设。 |
| Pending | 待完成的核心工作。 |
| Deferred | 暂未纳入当前范围，不构成未来交付承诺。 |
| TBD / Open | 尚待定义、确认或验证。 |
| Superseded | 已被后续决策替代的历史方案。 |

**Source of Truth｜信息依据**

- 原始 Draft：Product Discovery、真实工作流及历史决策。
- AI Creator Brief Tool — Product Requirements Document v1.0.md：完整的产品战略、假设与需求背景。
- PRD.md（2026-12-19）：当前功能行为、交互规则、技术限制及开发状态的优先参考。
- 本 Consolidated Baseline 综合以上资料与本次逐章节讨论。具体 Requirement IDs、候选指标、测试任务与风险分类是整理框架，尚待确认；若现有文档存在冲突，以最新 PRD.md 的当前行为为准，并在后续核对代码。

本文档尚未经 PM Skills Review；未修改项目代码或现有 PRD.md。

## 0.2 Contents｜目录

- 0. Document Overview
- 1. Executive Summary
- 2. Product Background
- 3. Problem Definition
- 4. Target Users & Jobs to Be Done
- 5. Product Vision & Value Proposition
- 6. Product Goals & Non-Goals
- 7. Product Scope
- 8. User Journey & User Flow
- 9. Functional Requirements
- 10. AI Product Requirements
- 11. Non-functional Requirements
- 12. Success Metrics
- 13. Product Hypotheses & Validation Strategy
- 14. Risks & Limitations
- 15. Key Product Decisions
- 16. Roadmap & Open Questions

---

# 1. Executive Summary｜产品概述

AI Creator Brief Tool 是一款面向品牌方及 Creator Marketing Team 的 AI-assisted Productivity Tool，帮助用户将产品信息和核心卖点转化为结构清晰、视觉统一、可编辑且可直接交付给 TikTok Creator 的 Creator Brief。

产品解决现有 Creator Brief Production Workflow 中重复内容生成、跨工具操作及人工视觉排版问题。通过 Structured AI Content Generation、Granular Content Editing & Regeneration、Automated Visual Design、Local Brief Management，以及 PDF & Editable PPTX Export，旨在减少重复劳动，同时保留用户对产品事实、品牌表达、拍摄要求及最终交付内容的控制权。

**One-line Product Definition**

Turn product information and selling points into creator-ready TikTok briefs through an integrated workflow of AI-assisted content generation, structured editing, automated design, and flexible export.

## Current Product Status｜当前产品状态

根据最新项目文档，目前已完成从 Product Input 到 Content Editing、Visual Customization 和 Document Export 的功能闭环。Initial Generation 和 Individual Regeneration 均由 deterministic Mock API 支持。

当前 Prototype 展示了工作流的初步功能可行性，但尚未验证 Real AI Generation Quality、User Demand、Measurable Productivity Improvement、Commercial Viability 或 Production Readiness。

---

# 2. Product Background｜产品背景

## 2.1 Business Context｜业务背景

在 TikTok 和 TikTok Shop 的 Creator Marketing 场景中，品牌与 Creator 合作制作短视频，展示产品特点、核心卖点和使用场景。拍摄前，品牌方或营销团队通常使用 Creator Brief 传达 Product Information、Key Selling Points、Hook Ideas、Talking Points、Shooting Requirements、Reference Videos 和 Publishing Requirements。

Creator Brief 连接 Brand Intent 与 Creator Execution，目的是将产品信息转化为清晰、具体、可执行的 Content Direction，而非替代 Creator 的创意。

## 2.2 Product Origin｜产品起源

本产品源于 Product Owner 在 Boost Engines 担任 Brand Strategy & TikTok Shop Operations Intern 期间的实际工作经验，涉及鞋服、家电及个人护理等品类。

工作包括收集产品信息、筛选核心 Selling Points、使用 ChatGPT / Gemini 辅助生成 Hooks 和 Talking Points、在 TikTok 搜索参考视频、使用 Canva 排版、根据内部 Review Feedback 修改内容及设计，并通过 BD 等角色将 Brief 交付给 Creator。

实际观察表明，各工具虽能分别完成相关任务，整个 Workflow 仍需要人工衔接及重复操作。

## 2.3 Existing Workflow｜现有工作流程

| Step | Workflow | 主要工具或参与者 |
|---|---|---|
| 1 | Collect Product Information | 产品详情页、品牌材料 |
| 2 | Identify Key Selling Points | Marketing Team |
| 3 | Define Content Direction | Marketing / Content Team |
| 4 | Generate Hooks & Talking Points | ChatGPT / Gemini |
| 5 | Research Reference Videos | TikTok |
| 6 | Organize Creator Brief Content | Marketing Team |
| 7 | Design & Format Creator Brief | Canva |
| 8 | Adapt Content & Layout | Manual Editing |
| 9 | Internal Review & Revision | Manager / Brand Team |
| 10 | Export & Handoff | BD / Creator |

现有 Workflow 已能完成 Creator Brief；真正的机会在于减少工具间人工衔接，以及内容生成、修改与排版中的重复劳动。

## 2.4 Existing Solutions｜现有解决方案

| Existing Solution | Core Capability | Workflow Limitation |
|---|---|---|
| ChatGPT / Gemini | Content Generation、Copywriting、Brainstorming | 生成后仍需人工整理并转移到设计工具。 |
| TikTok | Reference Video Research | 需要人工搜索、筛选及整理参考内容。 |
| Canva | Visual Design、Template Customization | 内容和图片变化可能引起重复排版与 Layout Adjustment。 |
| Manual Review | 品牌审核、内容准确性确认 | 修改内容后可能需要重新调整设计。 |

产品并非替代全部现有工具，而是将 Brief 制作的核心步骤连接为更连续的 Workflow。

## 2.5 Evidence Status｜问题证据状态

已有：Firsthand Internship Experience、Direct Workflow Observation、Existing Creator Brief Production Experience。

尚未完成：Formal User Interviews、Quantitative Workflow Measurement、Systematic Market Research、Controlled Usability Testing。当前痛点是源于真实工作经验的初步观察与产品假设，不是已经验证的市场结论。

---

# 3. Problem Definition｜问题定义

## 3.1 Core Problem Statement｜核心问题

Brand & Creator Marketing Teams 缺少高效、结构化的 Workflow，将产品信息及品牌要求转化为清晰、可执行、视觉统一的 Creator Brief。多个独立工具之间的人工信息筛选、内容生成、修改和排版增加重复劳动，Brief 质量和一致性也可能依赖制作者的个人经验。

若品牌信息未被有效转化为 Creator-friendly Content，Creator 可能难以准确理解卖点及品牌内容要求。

## 3.2 User Pain Points｜用户痛点

| ID | Pain Point | Description | Potential Impact |
|---|---|---|---|
| P1 | Fragmented Workflow | 在产品资料、ChatGPT、TikTok、Canva 之间切换并传递信息。 | 增加操作步骤及制作时间。 |
| P2 | Content Translation | 产品参数及特点需要转化为适合短视频的 Hooks 和 Talking Points。 | 增加创作难度，依赖经验。 |
| P3 | Repetitive Content Production | 不同产品需要重复整理卖点、生成内容。 | 增加重复劳动。 |
| P4 | Generic AI Workflow | 需要反复提供背景、内容要求和修改指令。 | 增加 Prompting 和 Revision 成本。 |
| P5 | Manual Visual Formatting | 手动将内容转移到 Canva，并调整图片、文字和布局。 | 增加设计与修改成本。 |
| P6 | Inconsistent Messaging | 不同制作者可能以不同方式表达相同卖点。 | 品牌沟通可能不一致。 |
| P7 | Inefficient Content Revision | 对部分内容不满意时，可能需要反复 Prompt、重新生成或整理。 | 增加修改成本，可能影响已确认内容。 |
| P8 | Creator Understanding | 卖点及拍摄要求未必能清晰转化为可执行的信息。 | 增加沟通成本及理解偏差。 |

## 3.3 Problem Hierarchy｜问题层级

**Primary Problem — Brief Production Efficiency：** 直接面向 Brief Author，减少跨工具操作、重复内容生产、人工排版和修改成本。

**Secondary Problem — Creator Communication Effectiveness：** 间接面向 Creator，通过结构化 Hooks、Selling Points、Talking Points 和 Shooting Tips 改善产品信息与品牌要求的理解。

预期关系（未验证）：More Efficient Brief Production → Clearer and More Structured Deliverables → Better Creator Understanding → More Effective Brand–Creator Communication。

## 3.4 Root Causes｜问题根源

- **Workflow Fragmentation：** 各工具分别解决 Content Generation、Content Research、Visual Design，但缺少连续的 Brief 制作流程。
- **Manual Content-to-Deliverable Transformation：** AI 文本仍需人工筛选、组织、排版及调整才能交付。
- **Dependence on Individual Expertise：** 内容转化依赖 Product Understanding、Marketing Sense、Content Sense、Copywriting 及 Visual Communication。
- **Communication Gap：** 品牌知道产品与 Campaign 要求，Creator 需要理解如何表达及执行。

## 3.5 Problem Evidence & Validation Status｜问题证据与验证状态

| Evidence Type | Status |
|---|---|
| Firsthand Workflow Experience | Available |
| Direct Problem Observation | Available |
| Formal User Interviews | Pending |
| Quantitative Time Measurement | Pending |
| Pain Point Frequency Analysis | Pending |
| Pain Point Severity Ranking | Pending |
| Market-wide Problem Validation | Pending |

痛点的普遍性、严重程度、优先级、各环节用时及用户对新工具的迁移意愿均未确认。上述编号不代表最终优先级。

---

# 4. Target Users & Jobs to Be Done｜目标用户与核心任务

## 4.1 Primary Users｜核心用户

| User Segment | Responsibilities | Core Needs |
|---|---|---|
| Creator Marketing Managers | 管理 Creator Collaboration、内容方向及品牌沟通。 | 高效制作及审核结构统一的 Brief。 |
| Brand Marketing Specialists | 转化品牌定位与产品卖点。 | 准确且符合产品事实的 Creator-facing Messaging。 |
| TikTok Shop Operations Teams | 协调产品推广、Creator 合作及内容运营。 | 快速制作不同产品的 Brief。 |
| Creator Marketing Agencies | 为不同品牌及产品提供营销服务。 | 可重复的 Workflow 与可编辑交付文件。 |

以上为 Potential Primary Users；具体 Initial Target Segment 待通过 User Research 确定。

## 4.2 Secondary Users｜次要用户

| User Segment | Potential Use Case |
|---|---|
| Business Development Teams | 向 Creator 传递产品信息及合作要求。 |
| Content Production Teams | 获取卖点及内容制作方向。 |
| Small Brand Owners | 自行制作 Creator Brief。 |

当前不将这些次要用户作为独立的优化对象。

## 4.3 End Recipients｜最终接收者

TikTok Creators 是最终 Brief 接收者，并非当前 Web Application 的主要操作者。他们通过 PDF 或其他交付文件获取产品信息、卖点、Hooks、Talking Points、Shooting Tips、Reference Video Links 与 Hashtags。产品同时考虑 Author 的效率及 Creator 的阅读体验。

## 4.4 User Roles｜用户角色

| Role | Responsibility |
|---|---|
| Brief Author | 输入产品信息、生成、修改和导出。 |
| Brief Reviewer | 审核产品事实、营销表达和品牌要求。 |
| Brief Recipient | 阅读 Brief 并据此制作短视频。 |

为业务角色划分，不代表当前存在账户权限或多人协作机制。

## 4.5 Primary Job to Be Done｜核心用户任务

When I am preparing a creator marketing campaign for a product, I want to transform product information and key selling points into a clear, actionable and visually organized creator brief, so that I can communicate product benefits and content expectations to creators without repeatedly writing, organizing and designing materials from scratch.

## 4.6 Supporting Jobs to Be Done｜辅助用户任务

| ID | Job to Be Done |
|---|---|
| JTBD-01 | When preparing product content, I want to translate product features into creator-friendly messaging so that creators can understand and communicate product benefits. |
| JTBD-02 | When developing short-form video ideas, I want to explore different Hooks so that I can identify suitable opening angles. |
| JTBD-03 | When reviewing generated content, I want to edit or regenerate individual items so that I can improve weak content without losing useful existing work. |
| JTBD-04 | When communicating campaign requirements, I want to include specific Shooting Tips and Reference Videos so that creators understand what to demonstrate or film. |
| JTBD-05 | When preparing the final deliverable, I want the content to be automatically organized into a readable visual brief so that I can reduce manual formatting work. |
| JTBD-06 | When further customization is required, I want to export an editable file so that I can continue working in familiar design tools. |
| JTBD-07 | When revising or reusing previous work, I want to reopen and duplicate saved briefs so that I do not need to start from scratch. |

## 4.7 Core Usage Scenario｜核心使用场景

**Scenario: Creating a Product-level TikTok Creator Brief**

Preconditions：品牌已确定推广产品及主要内容方向，用户掌握基本产品信息、至少一个核心 Selling Point，并需要制作适用于 15–30 秒 TikTok 视频的交付文件。

User Workflow：Product Input → Generate Hooks & Pairs → Review / Edit / Regenerate → Add Shooting Tips & Links → Visual Preview / Optional Design → PDF or Editable PPTX → Handoff。

Expected Outcome：经过人工审核、结构清晰、适合移动端阅读，并可交付或继续编辑的 Creator Brief。

## 4.8 User Scope Boundaries｜用户场景边界

当前产品服务于 Campaign Direction 已确定之后的 Brief Production 阶段，不负责 Creator Discovery & Recruitment、Target Audience Definition、Campaign Strategy、Creator Relationship Management、Contract & Payment Management、Video Production & Publishing 或 Campaign Performance Tracking。

---

# 5. Product Vision & Value Proposition｜产品愿景与价值主张

## 5.1 Product Vision｜产品愿景

To simplify the creator brief production workflow through AI-assisted content generation, structured editing and automated visual design.

## 5.2 Core Value Proposition｜核心价值主张

Transform product information into a structured, editable and creator-ready brief through one integrated workflow.

将产品信息到交付文件的核心步骤连接起来，降低反复传递、整理、排版的工作成本；最终产品事实、品牌表达和拍摄要求始终由用户审核决定。

## 5.3 Core Value Pillars｜核心价值支柱

| Value Pillar | Description | Supporting Capabilities |
|---|---|---|
| Efficiency｜效率 | 减少重复写作、Prompting、整理和排版。 | Structured Generation、Automated Layout |
| Consistency｜一致性 | 提供统一内容结构。 | Hooks、Selling Point / Talking Point Pairs |
| Control｜可控性 | 用户控制事实、内容修改及最终表达。 | Manual Editing、Individual Regeneration、Comparison |
| Usability｜可用性 | 适合 Creator 阅读与交付。 | Mobile-first PDF、Visual Preview |
| Flexibility｜灵活性 | 支持品牌化视觉调整和下游编辑。 | Edit Design、Brand Logo、PPTX |

以上属于预期价值，尚未验证。

## 5.4 Why AI?｜为什么使用 AI

Creator Brief 的制作涉及 Product Facts → Marketing Communication 的语言转化。AI 用于理解产品信息、组织卖点、提供不同 Hook Angles、生成 Creator-friendly Talking Points 以及上下文相关的替代建议。AI 不负责独立制定 Campaign Strategy 或虚构未经支持的产品声明。

## 5.5 Why a Dedicated Tool?｜为什么需要独立产品

| Dimension | General-purpose AI Workflow | AI Creator Brief Tool |
|---|---|---|
| Product Context | 通过 Prompt 提供和补充。 | Structured Product Input |
| Content Generation | 对话生成不同形式内容。 | Structured Generation Output |
| Content Revision | 后续对话或人工修改。 | Item-level Editing & Regeneration |
| Content Replacement | 用户自行管理和比较版本。 | Compare Before Replacing |
| Visual Formatting | 通常需额外设计或排版。 | Automated Visual Layout |
| Final Deliverable | 取决于工具、用户操作。 | PDF & Editable PPTX |
| Repeated Workflow | 自行管理 Prompt、内容和文件。 | Local Brief Workspace |

差异化假设不是模型能力更强，而是将 AI 内容生成嵌入针对 Brief Production 的完整工作流，仍需 Comparative Workflow Evaluation 验证。

## 5.6 Human–AI–System Responsibility｜人、AI 与系统的职责划分

| Responsibility | Owner |
|---|---|
| Product Facts & Information | Human |
| Key Selling Points Input | Human |
| Campaign Direction | Human |
| Hook Suggestions | AI |
| Structured Selling Points | AI |
| Talking Points | AI |
| Shooting Tips | Human |
| Reference Video URLs | Human |
| Hashtags | Human |
| Content Review & Approval | Human |
| Visual Layout | System |
| Automatic Color Selection | System |
| Manual Design Customization | Human + System |
| Document Export | System |
| Final Creative Execution | Creator |

## 5.7 Product Philosophy｜产品理念

**Provide direction, not prescription.**

Brand decides WHAT matters. AI assists in communicating and structuring the information. The system organizes the deliverable. Creator decides HOW to execute.

## 5.8 Product Principles｜产品原则

1. AI-assisted, Human-controlled：AI 提供建议，用户决策。
2. Accuracy over Creativity：事实准确性优先于缺乏依据的创意表达。
3. Granular Editing over Full Regeneration：局部修改保护已确认内容。
4. Automation with Optional Customization：自动完成重复设计工作，并提供有限调整。
5. Mobile-first Deliverables：优先适配移动端阅读。
6. Flexible Export：支持直接交付及下游编辑。
7. Workflow Simplicity：减少非必要配置。

---

# 6. Product Goals & Non-Goals｜产品目标与非目标

## 6.1 Primary Product Goal｜核心产品目标

Reduce the time and manual effort required to produce a creator-ready brief while maintaining content accuracy and human control.

核心目标为 Creator Brief Production Efficiency，而非直接提升视频播放量、转化率或 GMV。

## 6.2 Supporting Product Goals｜辅助产品目标

| ID | Product Goal | Description |
|---|---|---|
| G01 | Improve Production Efficiency | 减少重复写作、Prompting、跨工具操作及排版。 |
| G02 | Improve Content Consistency | 提高 Brief 之间的表达一致性。 |
| G03 | Maintain Human Control | 审核、修改、接受或拒绝 AI 内容。 |
| G04 | Reduce Revision Cost | 局部编辑和 Regeneration。 |
| G05 | Improve Creator-facing Usability | 适合移动端阅读。 |
| G06 | Enable Flexible Delivery | PDF 直接交付、PPTX 下游编辑。 |
| G07 | Support Repeated Workflows | 保存、打开、复制及修改 Brief。 |

实际效果均需验证。

## 6.3 Current-stage Objectives｜当前阶段目标

在 Pre-AI Functional Prototype — Feature Freeze 阶段，建立完整稳定的工作流，验证交互、内容编辑、视觉排版及导出的功能可行性，建立结构化 Generation / Regeneration Contracts，为 Real LLM Integration 提供基础，并将模型质量与其他 Workflow 问题相对独立地评估。

## 6.4 Product Non-Goals｜产品非目标

| Category | Non-Goal |
|---|---|
| Campaign Strategy | 自动制定 Campaign Strategy、Goal、Target Audience。 |
| Creator Management | Discovery、Recruitment、Matching、Relationship Management。 |
| Collaboration Management | 合同、支付、多人审批及 CRM。 |
| Content Production | 自动生成、拍摄、剪辑、发布完整视频。 |
| Creative Prescription | 必须逐字执行的脚本或 Shot-by-shot Instructions。 |
| Performance Analytics | TikTok 表现、GMV、ROI、Campaign Attribution。 |
| General-purpose Design | 不受限制的自由排版与专业图形设计。 |
| Product Information Verification | 独立验证产品事实、认证或营销声明。 |

## 6.5 Success Definition｜成功定义

用户以更少的时间及人工操作完成经过审核、准确、结构清晰、可交付或继续编辑的 Brief。成功不能仅通过功能数量或生成/导出次数衡量；具体指标和待确认目标见 Section 12。

---

# 7. Product Scope｜产品范围

## 7.1 Scope Definition｜范围定义

Product Input → Structured Generation → Content Review & Editing → Visual Preview → Export；同时支持 Local Brief Management 和有限 Visual Customization。Implemented Scope 不等同于已经验证的 MVP。

## 7.2 Product Boundaries｜产品边界

| Dimension | Current Boundary |
|---|---|
| Platform | Web Application |
| Content Channel | TikTok |
| Video Format | 15–30 second short-form video（方向而非时长保证） |
| Brief Language | English |
| Product Unit | One product per brief（非颜色/尺码 SKU） |
| Brief Format | Single-page / single-slide portrait 9:16 |
| Content Generation | Three Hooks + three Selling Point / Talking Point Pairs |
| Shooting Tips | User-authored |
| Reference Videos | User-provided URLs |
| Hashtags | User-provided |
| Visual Design | Automated Layout with Limited Customization |
| Export Format | PDF and Editable PPTX |
| Data Storage | Local-first Browser Storage |
| Accounts / Cloud Sync / Real-time Collaboration | Not supported |

## 7.3 Current Functional Scope｜当前功能范围

下表状态依据最新 PRD.md，尚未经独立测试。

| Module | Features | Status |
|---|---|---|
| Workspace & Brief Management | Landing、Create New、Continue Last、My Briefs、Open、Duplicate、Delete、Local Persistence | Implemented |
| Product Input | Name、Description、Key Selling Points、Brand、Image、Price、Color、Size、Hashtags、Shooting Tips、Validation、Description Clarification | Implemented |
| Structured Content Generation | Initial Generation、3 Hooks、3 Content Pairs | Implemented with Mock API |
| Generation Support | Structured Output Validation、Loading、Error Handling、Retry | Implemented |
| Content Editing | Manual Hook/Pair Editing、Save/Cancel、Shooting Tips Management | Implemented |
| Regeneration | Individual Hook/Pair Regeneration | Implemented with Mock API |
| Regeneration Support | Compare Before Replacing、Keep Current / Use New、Error Recovery | Implemented |
| Visual Design | Automated Layout、Automatic Color Palette、Edit Design、Background Softness、Brand Logo、Adaptive Image & Shooting Tips Layout | Implemented |
| Preview | Actual PDF、Fit Page、Fit Width、Zoom、Pan、Overflow Protection | Implemented |
| Delivery | PDF、Native Text、Clickable Links、Editable PPTX | Implemented |
| Canva-compatible Handoff | 手动导入 PPTX；非 Canva API Integration | Manually Verified |
| Real LLM | Real AI Generation | Pending |

## 7.4 Pending Core Scope｜尚未完成的核心范围

| Item | Status |
|---|---|
| Real LLM Integration | Pending |
| AI Quality Evaluation | Pending |
| AI Acceptance Criteria | TBD |
| Problem Validation | Pending |
| Usability Testing | Pending |
| Comparative Workflow Evaluation | Pending |
| Creator-side Evaluation | Pending |
| Public Deployment | Pending |
| Production Readiness | Pending |

## 7.5 Deferred Scope｜暂缓功能范围

Automatic Background Removal、AI-generated Shooting Tips、Automatic Reference Video Discovery、Reference Video Thumbnails、Reference Image Upload、Direct Canva API Integration、Multi-product / Batch Brief Generation、User Authentication、Cloud Storage & Synchronization、Cross-device Access、Multi-user Collaboration、Broader Language Support、Advanced Usage Analytics、Full Visual Design Editor。详见 Section 16.8；不代表将来必须开发。

## 7.6 MVP Scope vs. Implemented Scope｜MVP 与已实现范围的区别

| Concept | Definition |
|---|---|
| Original MVP | 早期用于验证核心产品假设的最小功能集合。 |
| Implemented Scope | 当前 Prototype 已实现功能集合。 |
| Feature Freeze Scope | 当前暂时固定的功能范围。 |
| Validated MVP | 经用户验证后确认能支撑核心价值的最小功能集合。 |

Validated MVP 尚未确定。Editable PPTX、Edit Design、My Briefs、Single-page Constraint 及 Shooting Tips 的核心程度需验证。暂不重新分配 P0/P1/P2，也不会仅因未经验证就删除既有功能。

## 7.7 Feature Freeze Principle｜功能冻结原则

区分 Existing Requirement Correction、Bug Fix、Core Integration Work、New Feature Expansion。新增范围需独立 Product Scope Review，而修复错误或模型接入不等同于扩张功能范围。

---

# 8. User Journey & User Flow｜用户旅程与流程

## 8.1 End-to-End User Journey｜端到端用户旅程

| Stage | User Goal / Action | System Response |
|---|---|---|
| Entry | 新建、继续、打开或复制 Brief。 | 恢复对应 Workspace。 |
| Product Input | 输入事实、卖点及可选内容。 | 验证输入。 |
| Generation | 点击 Generate Brief。 | 生成 3 Hooks、3 Pairs。 |
| Content Review | 审核生成内容。 | 展示结构化可编辑结果。 |
| Content Refinement | 手动编辑或单项 Regenerate。 | 保存修改或展示比较。 |
| Visual Preview | 检查交付效果。 | 渲染实际 PDF。 |
| Design Customization | 可选颜色、Softness、Logo 调整。 | 自动保存并更新 Preview。 |
| Export | 选择 PDF 或 PPTX。 | 生成及下载。 |
| Handoff | 分享 PDF 或在外部工具编辑 PPTX。 | 提供文件，系统不直接发送。 |
| Revisit | 打开、复制或修改已有 Brief。 | 恢复保存内容及设计。 |

## 8.2 Primary User Flow｜核心用户流程

```text
Landing Page → Create New / Continue Last / My Briefs
                   ↓
Product Input → Validation → Generate Brief → Loading
                   ↓
Content Editor ↔ Product Input
   ├─ Manual Editing
   ├─ Individual Regeneration / Compare
   └─ Shooting Tips Management
                   ↓
Visual Preview ↔ Content Editor
   ├─ Edit Design (optional)
   ├─ Export PDF
   └─ Export PPTX
```

已有 Brief 可从有效保存的 Workflow State 恢复，无需每次重填。

## 8.3 Product Input Flow｜产品输入流程

填写 Product Name、Description、至少一个有效 Selling Point，按需补充 Brand、Image、Price、Color、Size、Hashtags 和 Shooting Tips；点击 Generate Brief。

| Condition | System Behavior |
|---|---|
| Required Fields Missing | 阻止生成、提示补充。 |
| Invalid Selling Points | 阻止生成、提示修正。 |
| Short Product Description | 提供 Add Details 或 Generate Anyway。 |
| Valid Input | 进入生成流程。 |

当前 Clarification 不是经过真实模型验证的语义充分性判断。

## 8.4 Initial Generation Flow｜初始生成流程

Generate Brief → Check Generation Context → Unchanged: Reuse Existing Content；New / Changed: Generation Request → Loading → Valid Response → Content Editor；Invalid / Failure → Error State。

仅在完整结果通过验证后替换已有内容。失败、超时或无效结果保留有效内容，提供恢复路径。Navigation 不触发新请求。

## 8.5 Manual Editing Flow｜手动编辑流程

Select Item → Edit → Save（提交）或 Cancel（恢复）。Hook 可独立编辑；Pair 的 Title 与 Talking Point 分别编辑。仅 Saved Content 进入 Preview、Export、Regeneration Context 及已提交的本地记录。

## 8.6 Individual Regeneration Flow｜单项重新生成流程

Select Item → Regenerate → Loading → Compare Current Version / New Version → Keep Current 或 Use New。

失败保留原内容并支持 Retry。Regeneration 最小单位为一个 Hook 或一个完整 Pair；接受新内容只能替换目标单元，其他内容、输入、Tips、设计和目标 ID 保持有效。

## 8.7 Shooting Tips Flow｜拍摄指导流程

Product Input / Content Editor → Add / Edit / Remove Card → Validate → Save / Confirm。有效卡片：Instruction Only、URL Only、Instruction + URL。空卡不展示；无有效卡片时隐藏最终交付中的 Section，保留编辑入口，不自动补充内容。

## 8.8 Visual Preview & Design Flow｜视觉预览与设计流程

Content Editor → Render Actual PDF → Visual Preview → Optional Edit Design / Return to Editor / Export。

基于最新 Saved Content、Product Input、Tips、Assets 和 Design。设计修改自动保存并更新 Preview；失败保留最近有效 Preview、提供恢复；最新版本成功渲染后才可下载。

## 8.9 Export Flow｜导出流程

Check Export Readiness → Ready: PDF or Editable PPTX；Not Ready: Show Issue / Recovery Action。

Preconditions：最新内容与资产已完成渲染、单页 9:16 可完整清晰呈现、无冲突导出请求。PDF 用于直接交付，PPTX 用于兼容工具进一步编辑。Overflow 阻止导出并提示调整，不允许静默截断、删除或重写内容。

## 8.10 Returning User Flow｜回访用户流程

Continue Last Brief 或 My Briefs → Open / Duplicate / Delete / Create New。恢复 Product Information、Saved Hooks、Pairs、Tips、Hashtags、Images、Logo、Design 和有效 Workflow State；不同 Brief 独立管理，副本不影响源文件。

## 8.11 Alternative & Exception Flows｜异常及替代流程

| Scenario | Expected System Behavior |
|---|---|
| Missing / Invalid Input | 阻止生成，提示修正。 |
| Insufficient Description | Add Details / Generate Anyway。 |
| Generation / Regeneration Failure | 保留有效内容、Retry。 |
| Invalid AI Response | 拒绝无效结果。 |
| Duplicate / Stale Response | 防止重复请求、忽略失效结果。 |
| Unsaved Editing | 保护或提示可能丢失的临时编辑。 |
| Regeneration Rejected | 保留 Current Version。 |
| No Product Image | 无图适配布局。 |
| No Shooting Tips | 隐藏交付文件对应 Section。 |
| Preview Rendering Failure | 保留有效 Preview，支持恢复。 |
| Content Overflow | 阻止导出，提示修改。 |
| Missing Image Asset | 恢复、替换或移除。 |
| Local Storage Failure | 保留最后有效记录、提供恢复。 |
| Conflicting Browser Tab | 暂停写入、显式 Reload。 |
| Export Failure | 不修改保存内容和设计。 |

## 8.12 User Journey Principles｜用户流程原则

Content-first；Progressive Workflow；Optional Customization；Preserve Approved Work；Human Confirmation；Recoverable Errors；Consistent Deliverables。

---

# 9. Functional Requirements｜功能需求

## 9.0 Requirement Conventions｜需求规范

每项需求使用唯一 ID `FR-[Module]-[Number]`。Implementation Status 基于文档，Acceptance Criteria 为预期验收条件而非测试结果；未明确记载的交互细节待核对。优先级留待 Product Review。

## 9.1 Landing Page & Navigation｜首页与导航

**Status:** Implemented

### Feature Objective

为用户提供清晰的 Brief 创建、恢复、管理和导航入口。

### User Story

As a brief author, I want to create a new brief or continue existing work so that I can access my creator marketing materials without unnecessary setup.

### Functional Requirements

| ID | Requirement |
|---|---|
| FR-NAV-001 | Landing Page 提供 Create New Brief 入口。 |
| FR-NAV-002 | 存在有效最近 Brief 时提供 Continue Last Brief。 |
| FR-NAV-003 | 提供 My Briefs 入口。 |
| FR-NAV-004 | 支持 Product Input、Content Editor 和 Visual Preview 之间导航。 |
| FR-NAV-005 | 页面导航不得自动触发 Generation Request。 |
| FR-NAV-006 | 导航时保留已保存产品信息、内容和设计。 |
| FR-NAV-007 | 可能丢失未保存编辑时提供保护或确认。 |
| FR-NAV-008 | 打开已有 Brief 时恢复有效 Workflow State。 |

### Business Rules & Specifications

Create New 不覆盖已有 Brief；Continue 指向最近有效 Brief；无需登录；明确区分 Saved Content 与临时编辑。

### Acceptance Criteria & Edge Cases

新用户能创建；有记录则恢复；返回 Input / Editor 不自动生成；无有效最近记录时不提供无效入口；无效保存状态不静默覆盖有效数据。

---

## 9.2 Product Input｜产品信息输入

**Status:** Implemented

### Feature Objective

通过结构化输入收集产品事实及核心卖点，减少重复 Prompting。

### User Story

As a creator marketer, I want to provide product facts and selling priorities through a structured form so that the system can generate relevant content without requiring me to repeatedly explain the product.

### Functional Requirements

| ID | Requirement |
|---|---|
| FR-INP-001 | 支持 Product Name。 |
| FR-INP-002 | 支持 Product Description。 |
| FR-INP-003 | 支持输入、添加、删除 Key Selling Points。 |
| FR-INP-004 | 支持可选 Brand Name。 |
| FR-INP-005 | 支持上传可选 Product Image。 |
| FR-INP-006 | Product Image 支持 JPEG、PNG。 |
| FR-INP-007 | 支持独立的 Price、Color、Size 字段。 |
| FR-INP-008 | 支持用户提供的 Hashtags。 |
| FR-INP-009 | 支持管理 Shooting Tips。 |
| FR-INP-010 | 点击 Generate Brief 执行 Input Validation。 |
| FR-INP-011 | Product Name 和 Description 去除首尾空白后不得为空。 |
| FR-INP-012 | 至少一个有效 Key Selling Point。 |
| FR-INP-013 | 空白或仅分隔符的 Selling Point 不通过验证。 |
| FR-INP-014 | Description 过短展示 Clarification Prompt。 |
| FR-INP-015 | Clarification 提供 Add Details 和 Generate Anyway。 |
| FR-INP-016 | 返回 Product Input 恢复已有信息。 |
| FR-INP-017 | 缺少 Product Image 不阻止生成。 |

### Business Rules & Specifications

必填 Product Name、Product Description、至少一个 Key Selling Point；其余 Brand Name、Product Image、Price、Color、Size、Hashtags、Shooting Tips 可选。Brand Name 不等同 Product Name 或 Workspace Display Name；Hashtags、Shooting Tips、Reference URLs 由用户提供；Must Mention 已从 active workflow 移除；视频方向固定为 15–30 秒；空可选项不占输出空间；旧 Colors/Sizes 合并数据按兼容规则保留。

### Acceptance Criteria & Edge Cases

必填有效才可生成；空白/分隔符输入被拒；短 Description 提示 Add Details 或 Generate Anyway；无图片、无可选字段仍可生成。具体 Clarification Trigger、文件上传限制待 Code Verification。

---

## 9.3 Initial Content Generation｜初始内容生成

**Status:** Implemented with Mock API

### Feature Objective

将产品信息及核心卖点转化为结构化短视频内容建议。

### User Story

As a brief author, I want to generate Hooks and Selling Point / Talking Point pairs from product information so that I can quickly establish a usable starting point for my creator brief.

### Functional Requirements

| ID | Requirement |
|---|---|
| FR-GEN-001 | 基于有效 Product Input 构建 Generation Context。 |
| FR-GEN-002 | 通过 Generation API 请求初始内容。 |
| FR-GEN-003 | 返回三个 Hooks。 |
| FR-GEN-004 | 返回三个 Selling Point / Talking Point Pairs。 |
| FR-GEN-005 | Hooks 应具有独立表达角度。 |
| FR-GEN-006 | Talking Point 与对应 Selling Point 保持语义关联。 |
| FR-GEN-007 | Key Selling Points 为主要生成依据。 |
| FR-GEN-008 | Product Description 为补充事实与上下文。 |
| FR-GEN-009 | 少于三个卖点时允许从不同角度组织现有卖点。 |
| FR-GEN-010 | 不得虚构功能或利益点以满足数量。 |
| FR-GEN-011 | 为生成内容分配稳定 Item IDs。 |
| FR-GEN-012 | 验证数量、结构和文本约束。 |
| FR-GEN-013 | 请求期间展示 Loading。 |
| FR-GEN-014 | 防止重复提交。 |
| FR-GEN-015 | 忽略与当前 Brief 或状态不一致的 Stale Response。 |
| FR-GEN-016 | Context 不变时复用已有生成内容。 |
| FR-GEN-017 | Context 改变且明确重新生成，完整结果通过验证后才替换。 |
| FR-GEN-018 | Generation Failure 不覆盖有效内容。 |
| FR-GEN-019 | 提供错误提示与手动 Retry。 |
| FR-GEN-020 | 不自动生成 Hashtags、Shooting Tips 或 Reference URLs。 |

### Business Rules & Specifications

当前 deterministic Mock；三个 Hooks 和三个 Pairs（每 Pair 为 Title + Talking Point）。Hook 240 characters、Selling Point Title 100 characters、Talking Point 650 characters 上限。Hooks 尝试 Pain Point、Curiosity、Everyday Scenario；不得虚构规格、技术、功能、性能、认证或个人体验；不改变用户输入、设计和资产；结构有效不代表事实正确。

### Acceptance Criteria & Edge Cases

返回完整且有效结构；不完整、过长或无效响应被拒；上下文未变化复用；切换 Brief 后旧响应无效；请求失败保留内容并可 Retry。少量输入、矛盾事实及真实语义质量仍需评估。

---

## 9.4 Content Editor｜内容编辑器

**Status:** Implemented

### Feature Objective

审核并精确修改生成内容，保护已确认工作。

### User Story

As a brief author, I want to edit individual content items so that I can improve the wording while maintaining control over the final creator brief.

### Functional Requirements

| ID | Requirement |
|---|---|
| FR-EDT-001 | 展示三个 Hooks。 |
| FR-EDT-002 | 展示三个 Selling Point / Talking Point Pairs。 |
| FR-EDT-003 | 独立编辑单个 Hook。 |
| FR-EDT-004 | 编辑 Selling Point Title。 |
| FR-EDT-005 | 编辑对应 Talking Point。 |
| FR-EDT-006 | 提供 Save。 |
| FR-EDT-007 | 提供 Cancel。 |
| FR-EDT-008 | Save 提交修改。 |
| FR-EDT-009 | Cancel 恢复已保存内容。 |
| FR-EDT-010 | 保存内容在导航、刷新后保持有效。 |
| FR-EDT-011 | 未保存内容不进入 Export。 |
| FR-EDT-012 | 未保存内容不进入已确认 Regeneration Context。 |
| FR-EDT-013 | 支持返回 Product Input。 |
| FR-EDT-014 | 支持进入 Visual Preview。 |
| FR-EDT-015 | 支持管理 Shooting Tips。 |

### Business Rules & Specifications

Saved Content = 已提交内容；Draft Edit = 未保存的临时编辑；Generated Alternative = 未接受建议。Manual Edit 不自动生成；Preview、Export 使用 Saved Content；对未保存编辑进行保护。

### Acceptance Criteria & Edge Cases

修改一个单元不影响他项；Save 持久化，Cancel 恢复；未保存不进入导出；返回编辑器不触发生成；单项尚未保存时需先 Save/Cancel 再 Regenerate（具体拦截待验证）。长内容可能触发 Overflow。

---

## 9.5 Individual Regeneration｜单项重新生成

**Status:** Implemented with Mock API

### Feature Objective

局部重新生成，不破坏已确认内容。

### User Story

As a brief author, I want to regenerate an individual Hook or content pair so that I can explore alternatives without rewriting the entire brief.

### Functional Requirements

| ID | Requirement |
|---|---|
| FR-REG-001 | 支持单个 Hook Regeneration。 |
| FR-REG-002 | 支持单个完整 Pair Regeneration。 |
| FR-REG-003 | 请求包含当前 Product Context。 |
| FR-REG-004 | 请求包含目标 Item Type 和 Item ID。 |
| FR-REG-005 | 请求包含目标当前 Saved Value。 |
| FR-REG-006 | 请求包含其他已保存 Hooks 与 Pairs。 |
| FR-REG-007 | 验证目标内容与已保存内容一致。 |
| FR-REG-008 | 响应须对应同一目标 Item。 |
| FR-REG-009 | 响应仅返回一个正确类型的替代单元。 |
| FR-REG-010 | 展示 Current Version 与 New Version。 |
| FR-REG-011 | 提供 Keep Current。 |
| FR-REG-012 | 提供 Use New。 |
| FR-REG-013 | Keep Current 保留原内容。 |
| FR-REG-014 | Use New 仅替换选中单元。 |
| FR-REG-015 | 替换后保留 Item ID。 |
| FR-REG-016 | 不修改其他内容、Product Input、Shooting Tips、Design。 |
| FR-REG-017 | 失败保留原内容。 |
| FR-REG-018 | 支持手动 Retry。 |
| FR-REG-019 | 忽略失效响应。 |

### Business Rules & Specifications

Regeneration 最小单位为 Hook 或完整 Pair；手动编辑可分别修改 Pair 字段。依据最新已保存上下文；不自动接受替代；关闭比较保留旧内容。

### Acceptance Criteria & Edge Cases

返回正确类型及 Item ID；Keep Current 无变化；Use New 仅修改目标；关闭比较不提交；失败保留旧内容；切换 Brief 后旧响应无效。处理未保存编辑、重复或低质量建议等场景，真实替代质量待 AI Evaluation。

---

## 9.6 Shooting Tips｜拍摄指导

**Status:** Implemented

### Feature Objective

将人工拍摄要求与参考视频链接整合到同一份 Brief。

### User Story

As a brief author, I want to include filming instructions and reference video links so that creators can understand campaign-specific content expectations.

### Functional Requirements

| ID | Requirement |
|---|---|
| FR-SHT-001 | Product Input 提供管理入口。 |
| FR-SHT-002 | Content Editor 提供管理入口。 |
| FR-SHT-003 | 添加 Card。 |
| FR-SHT-004 | 修改 Card。 |
| FR-SHT-005 | 删除 Card。 |
| FR-SHT-006 | 每 Card 支持 Instruction。 |
| FR-SHT-007 | 每 Card 支持 Reference Video URL。 |
| FR-SHT-008 | Editor 支持 Save Shooting Tips 和 Cancel。 |
| FR-SHT-009 | 允许 Instruction Only。 |
| FR-SHT-010 | 允许 URL Only。 |
| FR-SHT-011 | 允许 Instruction + URL。 |
| FR-SHT-012 | 空 Card 不进入交付。 |
| FR-SHT-013 | URL 需为有效 HTTP 或 HTTPS 格式。 |
| FR-SHT-014 | 无效 URL 提示修正。 |
| FR-SHT-015 | 无有效 Card 时隐藏交付的 Section。 |
| FR-SHT-016 | 有效 URL 在 PDF 中为可点击链接。 |
| FR-SHT-017 | 有效 URL 在 PPTX 中为 Hyperlink。 |
| FR-SHT-018 | Tips 独立保存至对应 Brief。 |
| FR-SHT-019 | 不自动生成缺失 Instruction/URL。 |
| FR-SHT-020 | 支持旧 Reference Videos 兼容恢复。 |

### Business Rules & Specifications

人负责拍摄指导；URL 格式有效不保证实际内容有效。系统不自动访问、分析或总结视频。布局一至三列，文字换行困难时加宽，最后一行合理分配；PDF/PPTX 共用布局依据，不截断。

### Acceptance Criteria & Edge Cases

三种有效 Card 可呈现；空卡不占空间；无效 URL 有提示；无有效 Card 隐藏 Section 但保留入口；删除后 Preview/Export 更新；有效链接保留。

---

## 9.7 My Briefs & Local Persistence｜Brief 管理与本地存储

**Status:** Implemented

### Feature Objective

在同一浏览器中保存、恢复、复用独立 Brief。

### User Story

As a creator marketer, I want to save, reopen and duplicate previous briefs so that I can manage recurring product campaigns without starting from scratch.

### Functional Requirements

| ID | Requirement |
|---|---|
| FR-WS-001 | 支持多个独立 Brief Records。 |
| FR-WS-002 | 创建新 Brief。 |
| FR-WS-003 | My Briefs 查看已有 Brief。 |
| FR-WS-004 | 打开已有 Brief。 |
| FR-WS-005 | 复制已有 Brief。 |
| FR-WS-006 | 删除指定 Brief。 |
| FR-WS-007 | 删除操作应要求确认（具体实现待核对）。 |
| FR-WS-008 | 按最近使用情况组织 Brief（具体排序待核对）。 |
| FR-WS-009 | 未有效操作的空白新表单不创建保存记录。 |
| FR-WS-010 | 新建不覆盖其他记录。 |
| FR-WS-011 | 复制保留已提交产品信息及内容。 |
| FR-WS-012 | 复制保留图片和设计。 |
| FR-WS-013 | 副本独立修改。 |
| FR-WS-014 | Workspace Copy Suffix 不修改 Product Name。 |
| FR-WS-015 | 删除不移除其他记录仍用的图片。 |
| FR-WS-016 | 保存有效 Product Input。 |
| FR-WS-017 | 保存提交的 Hooks 和 Pairs。 |
| FR-WS-018 | 保存 Shooting Tips 和 Hashtags。 |
| FR-WS-019 | 保存 Product Image 和 Logo。 |
| FR-WS-020 | 保存 Design Settings。 |
| FR-WS-021 | 保存可恢复 Workflow State。 |
| FR-WS-022 | 刷新恢复有效本地记录。 |
| FR-WS-023 | 迁移旧单一 Draft。 |
| FR-WS-024 | 切换 Brief 使失效 Pending Requests 无效。 |

### Business Rules & Specifications

LocalStorage 保存结构化记录、状态和设计；IndexedDB 保存图片。未保存编辑和未接受替代不持久化。Revision Checks、Web Locks（localhost / HTTPS）、标签页冲突显式 Reload、无 Automatic Merge；配额或恢复错误保留最后有效记录。旧 V1 Talking Points 原文迁移至可编辑编号标题，保留 IDs、Hooks、产品数据、参考、图像及可恢复状态。

### Acceptance Criteria & Edge Cases

刷新恢复；多记录独立；副本与源独立；删除保护共享资源；失效响应不修改其他记录；无效恢复数据不静默覆盖。无账户、云备份、跨设备、多人协作；清除浏览器数据可丢失记录，导出不是完整备份。

---

## 9.8 Automated Visual Design｜自动视觉设计

**Status:** Implemented

### Feature Objective

自动将结构化内容转化为适合移动端阅读的视觉 Brief。

### User Story

As a brief author, I want my content to be automatically organized into a readable visual layout so that I can prepare a professional deliverable without manually designing every section.

### Functional Requirements

| ID | Requirement |
|---|---|
| FR-VIS-001 | 自动组织已保存产品信息及内容。 |
| FR-VIS-002 | 采用 Portrait 9:16。 |
| FR-VIS-003 | 展示 Product Name、Description。 |
| FR-VIS-004 | 按有效输入展示 Price、Color、Size。 |
| FR-VIS-005 | 按有效输入展示 Product Image。 |
| FR-VIS-006 | 展示 Hooks Section。 |
| FR-VIS-007 | 展示 Selling Point / Talking Point Section。 |
| FR-VIS-008 | 按有效内容展示 Shooting Tips。 |
| FR-VIS-009 | 按有效内容展示 Hashtags 和 Logo。 |
| FR-VIS-010 | 隐藏空可选 Sections。 |
| FR-VIS-011 | 从产品图提取自动配色。 |
| FR-VIS-012 | 最多三个颜色。 |
| FR-VIS-013 | 缺少有效图/配色时用中性默认色。 |
| FR-VIS-014 | 随图像与文字调整布局。 |
| FR-VIS-015 | 保持文字对比及可读性。 |
| FR-VIS-016 | 自适应 Shooting Tips Cards。 |
| FR-VIS-017 | PDF/PPTX 共用布局测量依据。 |
| FR-VIS-018 | 无法完整清晰呈现则 Overflow Protection。 |

### Business Rules & Specifications

自动配色为 System Function 而非 LLM；单页/单 Slide；保留内容事实及文字，不静默修改、删除或重写。

### Acceptance Criteria & Edge Cases

无图适配文字区域；无 Tips 隐藏 Section；无 Hashtags 与 Logo 隐藏 Footer；自动设计不更改营销内容；不满足可读性时阻止导出。

---

## 9.9 Edit Design & Brand Customization｜设计编辑与品牌化

**Status:** Implemented

### Feature Objective

有限手动视觉调整，保留自动设计效率。

### User Story

As a brief author, I want to customize the automatically generated design so that the final brief can better reflect product and brand identity.

### Functional Requirements

| ID | Requirement |
|---|---|
| FR-DSN-001 | Visual Preview 提供 Edit Design。 |
| FR-DSN-002 | 用户调整 Color Palette。 |
| FR-DSN-003 | 支持一至三个手动颜色。 |
| FR-DSN-004 | 支持 Color Picker。 |
| FR-DSN-005 | 支持 HEX 输入。 |
| FR-DSN-006 | 添加、修改、删除颜色。 |
| FR-DSN-007 | 提供 Reset to Auto。 |
| FR-DSN-008 | Reset 根据当前图重新自动配色。 |
| FR-DSN-009 | 更换图时保留手动配色。 |
| FR-DSN-010 | 支持 Background Softness。 |
| FR-DSN-011 | 设计自动保存至当前 Brief。 |
| FR-DSN-012 | 设计更新 Live PDF Preview。 |
| FR-DSN-013 | 支持上传 Logo。 |
| FR-DSN-014 | 支持替换 Logo。 |
| FR-DSN-015 | 支持删除 Logo。 |
| FR-DSN-016 | Logo 支持 PNG、JPEG、WebP。 |
| FR-DSN-017 | Logo 保持比例及颜色。 |
| FR-DSN-018 | Logo 不参与自动配色。 |
| FR-DSN-019 | Logo 在 PDF/PPTX 有效展示。 |
| FR-DSN-020 | 设计设置独立保存。 |

### Business Rules & Specifications

Background Softness：40–90，默认 65，步长 5；Reset to Auto 保留 Softness。Edit Design 可选，不修改产品输入和生成内容；Logo 与 Hashtags 共享 Footer；不支持自由 Canvas 编辑。

### Acceptance Criteria & Edge Cases

调整颜色后更新 PDF；Reset 恢复自动色；换图保留手动色；Logo 可上传、替换、删除；刷新恢复设计；不同 Brief 设计隔离。

---

## 9.10 Product Image Handling｜产品图片处理

**Status:** Implemented

### Feature Objective

适配不同图片尺寸和比例，保护文字可读性。

### Functional Requirements

| ID | Requirement |
|---|---|
| FR-IMG-001 | Product Image 可选。 |
| FR-IMG-002 | 保留原始 Aspect Ratio。 |
| FR-IMG-003 | 按产品文字区域与空间调整尺寸。 |
| FR-IMG-004 | 保留原有透明背景。 |
| FR-IMG-005 | 布局计算可裁掉透明边缘。 |
| FR-IMG-006 | 不破坏原始图片。 |
| FR-IMG-007 | 不影响文字时允许有限 Decorative Overlap。 |
| FR-IMG-008 | 无法安全重叠则使用适合内容区域的布局。 |
| FR-IMG-009 | 缺图时调整产品信息区域。 |
| FR-IMG-010 | 缺失资源提供替换或删除。 |

### Business Rules & Specifications

不可拉伸或遮挡文字；背景可能影响取色；Transparent Padding Trimming 不等于 Background Removal，后者延期。

### Acceptance Criteria & Edge Cases

横纵图保持比例；透明区域保留；原资源不改变；缺图有恢复路径；无图可完成全流程。

---

## 9.11 Visual Preview｜视觉预览

**Status:** Implemented

### Feature Objective

在导出前检查实际 PDF。

### User Story

As a brief author, I want to preview the actual generated PDF so that I can verify the final content and layout before sharing it with creators.

### Functional Requirements

| ID | Requirement |
|---|---|
| FR-PRV-001 | 展示实际生成 PDF。 |
| FR-PRV-002 | 使用最新保存 Product Input。 |
| FR-PRV-003 | 使用最新 Hooks 与 Pairs。 |
| FR-PRV-004 | 使用有效 Tips 和 Hashtags。 |
| FR-PRV-005 | 使用当前产品图、Logo。 |
| FR-PRV-006 | 使用最新 Design Settings。 |
| FR-PRV-007 | 支持 Fit Page。 |
| FR-PRV-008 | 支持 Fit Width。 |
| FR-PRV-009 | 支持 Zoom。 |
| FR-PRV-010 | 支持 Pan 和必要 Viewer Scrolling。 |
| FR-PRV-011 | PDF Text 可选择。 |
| FR-PRV-012 | 有效链接可交互。 |
| FR-PRV-013 | 支持 Return to Editor。 |
| FR-PRV-014 | 设计变更后重新渲染。 |
| FR-PRV-015 | 更新期间保留上一次有效 PDF。 |
| FR-PRV-016 | Preview Failure 提供 Retry。 |
| FR-PRV-017 | 忽略失效渲染结果。 |
| FR-PRV-018 | 最新内容未成功渲染时禁用下载。 |

### Business Rules & Specifications

基于 Saved Content；不触发 AI；旧 Preview 不得作为最新导出；返回 Editor 可修正 Overflow。

### Acceptance Criteria & Edge Cases

实际 PDF 可检查；保存或设计变化更新 Preview；失败不破坏工作；未完成新渲染禁用下载；可返回编辑。

---

## 9.12 PDF Export｜PDF 导出

**Status:** Implemented

### Feature Objective

直接提供适合移动端阅读的交付文件。

### User Story

As a brief author, I want to export a reviewed PDF so that I can directly share a consistent and readable creator brief with creators.

### Functional Requirements

| ID | Requirement |
|---|---|
| FR-PDF-001 | 支持 PDF 导出。 |
| FR-PDF-002 | 单页 Portrait 9:16。 |
| FR-PDF-003 | 页面 540 × 960 points。 |
| FR-PDF-004 | 下载当前有效 Preview 对应 PDF Bytes。 |
| FR-PDF-005 | 使用 Native Text。 |
| FR-PDF-006 | 文字可选择、复制、搜索。 |
| FR-PDF-007 | 保留 Reference Video Links。 |
| FR-PDF-008 | 展示有效产品图及 Logo。 |
| FR-PDF-009 | 使用当前保存设计。 |
| FR-PDF-010 | 隐藏空可选 Sections。 |
| FR-PDF-011 | 导出前 Layout Readiness Validation。 |
| FR-PDF-012 | Overflow 阻止导出。 |
| FR-PDF-013 | 错误提供内容调整方向。 |
| FR-PDF-014 | 防止并发导出。 |
| FR-PDF-015 | 忽略失效导出结果。 |
| FR-PDF-016 | 导出失败不修改保存 Brief。 |

### Business Rules & Specifications

嵌入 Gelasio 和 Inter 字体；链接为 Clickable PDF Annotations；主要面向手机。PDF 与有效 Preview 一致；不得截断、删除、重写；无法清晰呈现需调整。

### Acceptance Criteria & Edge Cases

有效 PDF 可打开；单页 9:16；可选择/搜索/复制文字；链接保留；与预览一致；Overflow 不输出不完整文件。

---

## 9.13 Editable PPTX Export｜可编辑 PPTX 导出

**Status:** Implemented

### Feature Objective

允许用户在外部兼容工具继续修改交付文件。

### User Story

As a brief author, I want to export an editable PPTX so that I can further customize the creator brief in PowerPoint or Canva without recreating the entire layout.

### Functional Requirements

| ID | Requirement |
|---|---|
| FR-PPT-001 | 支持 Editable PPTX。 |
| FR-PPT-002 | 单 Slide Portrait 9:16。 |
| FR-PPT-003 | 复用 PDF 布局测量依据。 |
| FR-PPT-004 | 尽可能保持 Line Breaks 和 Palette。 |
| FR-PPT-005 | 主要文字为独立 Editable Text Boxes。 |
| FR-PPT-006 | Product Image 独立调整。 |
| FR-PPT-007 | Logo 独立调整。 |
| FR-PPT-008 | 纯色背景及相关图形为 Native Shapes。 |
| FR-PPT-009 | 渐变及部分图标为可移动 Raster Elements。 |
| FR-PPT-010 | 保留 Hyperlinks。 |
| FR-PPT-011 | 使用最新有效 Saved Content、Design。 |
| FR-PPT-012 | 导出前 Layout Readiness Validation。 |
| FR-PPT-013 | Overflow 阻止导出。 |
| FR-PPT-014 | 支持手动导入 Canva。 |
| FR-PPT-015 | 失败不修改 Brief。 |

### Business Rules & Specifications

Georgia 与 Arial（不嵌入）；PDF 为 Visual Reference。Export PPTX → Import into Canva → Further Editing。已记录手动 QA 验证独立可编辑元素；非 Direct Canva Integration；部分 Raster Elements 不可完全原生编辑；字体替换、渲染、外部修改可引起视觉差异及手动 Reflow；不保证 Pixel-perfect Consistency，链接激活受 Viewer 影响。

### Acceptance Criteria & Edge Cases

PPTX 可打开；主要文字独立编辑；图、Logo 独立移动调整；Native Shapes 可修改；链接保留；可手动导入 Canva；失败保护原 Brief。

---

## 9.14 Layout Overflow & Export Protection｜布局溢出与导出保护

**Status:** Implemented

### Feature Objective

固定布局下保护内容完整性及可读性。

### Functional Requirements

| ID | Requirement |
|---|---|
| FR-OVF-001 | 测量内容需要的空间。 |
| FR-OVF-002 | 优先调整 Spacing。 |
| FR-OVF-003 | 必要时在允许范围内调整 Body Text。 |
| FR-OVF-004 | Body Text 不低于 12.5 pt。 |
| FR-OVF-005 | 无法完整清晰呈现时识别 Overflow。 |
| FR-OVF-006 | 阻止 PDF Export。 |
| FR-OVF-007 | 阻止 PPTX Export。 |
| FR-OVF-008 | 提示需调整的内容。 |
| FR-OVF-009 | 支持返回 Editor。 |
| FR-OVF-010 | 不静默截断、删除、重写保存内容。 |
| FR-OVF-011 | 不通过重叠隐藏 Layout Failure。 |
| FR-OVF-012 | 修改后重新验证布局。 |

### Business Rules & Specifications

Content Integrity、Readability 优先，PDF/PPTX 共享保护依据；不自动扩页。Single-page Constraint、12.5 pt Floor 和 Character Limits 的实际适用性待验证。

### Acceptance Criteria & Edge Cases

正常长度可导出；过长触发保护；无静默截断；可缩减内容并再次预览和导出。

---

## 9.15 Loading, Error & Recovery｜加载、异常与恢复

**Status:** Implemented

### Feature Objective

保护用户工作，提供明确恢复路径。

### Functional Requirements

| ID | Requirement |
|---|---|
| FR-ERR-001 | Initial Generation 展示 Loading。 |
| FR-ERR-002 | Regeneration 展示请求状态。 |
| FR-ERR-003 | Preview Rendering 展示更新状态。 |
| FR-ERR-004 | Export 展示处理状态。 |
| FR-ERR-005 | 防止重复请求。 |
| FR-ERR-006 | Generation Failure 提供可执行提示。 |
| FR-ERR-007 | Regeneration Failure 保留有效内容。 |
| FR-ERR-008 | Invalid Response 不覆盖提交内容。 |
| FR-ERR-009 | Timeout 不破坏保存 Brief。 |
| FR-ERR-010 | Preview Failure 保留有效 Preview。 |
| FR-ERR-011 | Export Failure 不修改内容或设计。 |
| FR-ERR-012 | Storage Failure 提供恢复提示。 |
| FR-ERR-013 | Missing Assets 提供恢复、替换或删除。 |
| FR-ERR-014 | 冲突标签页暂停不安全写入。 |
| FR-ERR-015 | 适用场景下支持手动 Retry。 |
| FR-ERR-016 | 忽略与当前 Brief 或状态不一致的异步响应。 |
| FR-ERR-017 | 一个 Brief 失败不影响其他记录。 |

### Business Rules & Specifications

优先保护有效内容；不完整结果不进入 Saved State；异步响应与 Brief Identity 和 Workflow State 一致。暂不定义未核实的具体 Timeout / Retry Count。

### Acceptance Criteria & Edge Cases

输入修正；Generation/Regeneration Retry；无效响应拒绝；Preview Retry；Overflow 回编辑；缺图恢复/替换/移除；Quota 保留最后有效记录；多标签冲突 Reload；不支持环境避免写入；Unsupported Glyph 提示错误且不改变旧文字；Export Failure 保留工作。

---

## 9.16 Functional Module Dependencies｜功能模块依赖关系

| Module | Primary Dependencies |
|---|---|
| Product Input | Navigation、Validation |
| Initial Generation | Valid Product Input、Generation API |
| Content Editor | Valid Generated / Saved Content |
| Individual Regeneration | Product Context、Saved Content、Regeneration API |
| Shooting Tips | Product Input、Content Editor |
| My Briefs | Local Persistence、Asset Management |
| Automated Visual Design | Saved Content、Assets |
| Edit Design | Design Settings、Visual Preview |
| Visual Preview | Saved Content、Layout Engine、PDF Rendering |
| PDF Export | Valid Current PDF Preview |
| PPTX Export | Valid Saved Content、Shared Layout、Export Engine |
| Overflow Protection | Content Measurement、Layout Engine |
| Error Recovery | All Modules |

## 9.17 Functional Requirement Verification｜功能需求验证

后续使用 Codex 检查 Requirement-to-Code Mapping、实际行为、遗漏/过时需求、Acceptance Criteria、测试覆盖、Edge Cases，并区分 Mock 与 Real AI Behavior。

| Requirement ID | Implementation Reference | Test Reference | Verification Status |
|---|---|---|---|
| FR-INP-001 | TBD | TBD | Pending Verification |
| FR-GEN-001 | TBD | TBD | Pending Verification |
| FR-REG-001 | TBD | TBD | Pending Verification |
| FR-PDF-001 | TBD | TBD | Pending Verification |

---


# 10. AI Product Requirements｜AI 产品需求

## 10.1 AI Product Overview｜AI 产品概述

AI 负责从 Product Information 向 Creator-friendly Marketing Content 的转化，聚焦 Hook Generation、Structured Selling Point Generation、Talking Point Generation、Individual Regeneration；自动排版、图片、Workspace、Export 属于 System Functions。

| Capability | Status |
|---|---|
| Structured Generation Contract | Implemented |
| Initial Generation / Individual Regeneration | Implemented with Mock API |
| Response Structure Validation | Implemented |
| Human Review & Editing / Comparison | Implemented |
| Real LLM Integration / Prompt Engineering | Pending |
| Semantic Grounding Validation | Pending |
| AI Evaluation Dataset | Pending |
| AI Quality Thresholds | TBD |
| Production AI Monitoring | Pending |

## 10.2 AI Objectives & Non-Objectives｜AI 目标与非目标

| ID | Objective | Description |
|---|---|---|
| AIG-01 | Context Understanding | 理解产品信息和卖点。 |
| AIG-02 | Content Transformation | 将产品特点转化为 Creator 表达。 |
| AIG-03 | Creative Variation | 产生有差异的 Hook Angles。 |
| AIG-04 | Structured Generation | 遵循固定输出结构。 |
| AIG-05 | Actionable Guidance | 提供可理解、可执行的 Talking Points。 |
| AIG-06 | Context-aware Regeneration | 根据产品和已有内容生成替代建议。 |
| AIG-07 | Factual Consistency | 与用户提供的产品事实保持一致。 |

预期能力尚未通过真实模型测试。AI 不独立制定 Strategy、Audience、品牌要求，不核验认证或性能真伪，不生成完整视频／强制逐字脚本，不自动搜索分析参考视频、生成 Shooting Tips、Hashtags、视觉设计或产品图，不预测播放量、转化率或 GMV。

## 10.3 AI Capability Boundary｜AI 能力边界

Product Facts / Key Selling Points / Campaign Intent / Shooting Tips / URLs / Hashtags / Approval：Human；Hooks / Structured Selling Points / Talking Points：AI-assisted；Visual Layout / Export：System；最终创意执行：Creator。详见 Section 5.6。

**Brand decides WHAT matters. AI assists in communicating it. Creator decides HOW to execute.**

## 10.4 AI Input & Context Definition｜AI 输入与上下文

### 10.4.1 Initial Generation Context

| Input | Role |
|---|---|
| Product Name | 识别产品。 |
| Product Description | 产品事实及补充上下文。 |
| Key Selling Points | 主要营销内容依据。 |
| Brand Name | 可选品牌背景。 |
| Price / Color / Size | 可选事实，具体模型传递方式待确认。 |

### 10.4.2 Non-generated Input

Product Image（布局、配色）、Hashtags、Shooting Tips、Reference URLs、Brand Logo、Design Settings 由用户／系统管理。是否将 Product Image 用作 Multimodal Context 尚未确定。

### 10.4.3 Fixed Generation Context

TikTok；Short-form Video；15–30 seconds（指导而非保证）；English；3 Hooks + 3 Content Pairs；Creator-facing Product Communication。

### 10.4.4 Input Sufficiency

Product Name/Description 非空、至少一个有效 Key Selling Point；短描述 Add Details / Generate Anyway。当前 Clarification 不等于 Semantic Sufficiency Assessment。具体充分性标准、冲突信息处理、稀疏数据的质量与事实约束待定义。

## 10.5 AI Output Contract｜AI 输出协议

### 10.5.1 Initial Generation Output

恰好 3 Hooks、3 Content Pairs；每个 Pair 包含 Selling Point Title、Talking Point。系统分配稳定 IDs 并管理资产、标签、Tips 与设计。

### 10.5.2 Conceptual Output Structure

以下仅为逻辑示例，非实际 API Schema，数组项数量省略展示。实际结构、字段、metadata、运行时验证以代码核对结果为准。

```json
{
  "hooks": [{"text": "Hook suggestion"}],
  "sellingPointPairs": [{"title": "Selling point title", "talkingPoint": "Creator-facing guidance"}]
}
```

### 10.5.3 Output Constraints

| Content Type | Maximum Length |
|---|---:|
| Hook | 240 characters |
| Selling Point Title | 100 characters |
| Talking Point | 650 characters |

结构、数量及长度合规不能保证事实、营销表达、口播时间或单页适配；需同时考虑 Structural Validation、Editorial Quality、Layout Validation。

## 10.6 Hook Generation Requirements｜Hook 生成需求

| ID | Requirement |
|---|---|
| AIR-HK-001 | 每次初始生成返回三个 Hooks。 |
| AIR-HK-002 | 与当前产品及卖点相关。 |
| AIR-HK-003 | 尽可能具有不同表达角度。 |
| AIR-HK-004 | 适合短视频开头口语表达。 |
| AIR-HK-005 | 不得虚构事实或用户体验。 |
| AIR-HK-006 | 符合 Character Limit。 |
| AIR-HK-007 | 作为建议，不是必须逐字执行的脚本。 |

当前 Angles：Pain Point（实际问题）、Curiosity（问题或信息差）、Everyday Scenario（日常使用）。固定角度的适用性待真实 AI Evaluation。Expected Characteristics：Relevant、Concise、Natural、Distinct、Factually Grounded、Suitable for Short-form Video。Mock 无法证明真实创意及营销效果。

## 10.7 Selling Point & Talking Point Generation｜卖点与表达指导生成

| ID | Requirement |
|---|---|
| AIR-SP-001 | 每次返回三个 Content Pairs。 |
| AIR-SP-002 | 每 Pair 包含一个 Selling Point Title。 |
| AIR-SP-003 | 每 Pair 包含对应 Talking Point。 |
| AIR-SP-004 | Title 基于产品事实与营销重点。 |
| AIR-SP-005 | Talking Point 与 Title 一致。 |
| AIR-SP-006 | 提供自然且可执行表达指导。 |
| AIR-SP-007 | 不为固定数量虚构功能。 |
| AIR-SP-008 | 少于三个卖点时从不同角度组织已有卖点。 |
| AIR-SP-009 | 符合各字段长度限制。 |
| AIR-SP-010 | 保留 Creator 创意空间。 |

Title 识别内容重点，Talking Point 解释如何说或展示。Product Fact → Marketing Relevance → Creator-friendly Expression；不把无依据推断当作确定利益点。Open：超过三点如何排序、仅一个卖点如何避免重复、固定数量是否适合所有品类、技术型产品如何转化。

## 10.8 Context-aware Individual Regeneration｜上下文感知的单项重新生成

| ID | Requirement |
|---|---|
| AIR-RG-001 | 基于当前有效 Product Context。 |
| AIR-RG-002 | 使用目标 Saved Value。 |
| AIR-RG-003 | 考虑其他已保存内容。 |
| AIR-RG-004 | 仅返回一个目标类型替代项。 |
| AIR-RG-005 | Hook Regeneration 返回 Hook Alternative。 |
| AIR-RG-006 | Pair Regeneration 返回完整 Pair Alternative。 |
| AIR-RG-007 | 替代与事实一致。 |
| AIR-RG-008 | 尽可能提供有意义的变化。 |
| AIR-RG-009 | 不自动修改其他已确认内容。 |
| AIR-RG-010 | Response 对应正确目标 Item。 |
| AIR-RG-011 | 用户确认后才替换。 |

Context 包含产品信息、Item Type、Item ID、Current Saved Value、Saved Hooks、Saved Pairs。目标是不仅机械同义替换，而在表达角度、自然度、清晰度或实用性存在变化；Semantic Difference Threshold 待定。

## 10.9 Grounding & Factual Accuracy｜事实依据与准确性

| ID | Requirement |
|---|---|
| AIR-GRD-001 | 功能描述有用户输入依据。 |
| AIR-GRD-002 | 不得无依据修改规格与数值。 |
| AIR-GRD-003 | 不得无依据修改价格。 |
| AIR-GRD-004 | 不得虚构技术或材料。 |
| AIR-GRD-005 | 不得虚构认证、测试或性能数据。 |
| AIR-GRD-006 | 不得虚构品牌背书或第三方推荐。 |
| AIR-GRD-007 | 不得虚构个人体验或消费者评价。 |
| AIR-GRD-008 | 不得把无依据推断表述为确定利益点。 |
| AIR-GRD-009 | Regeneration 同样遵守事实约束。 |
| AIR-GRD-010 | 信息不足时不通过虚构补全。 |

Grounding 以用户提供的输入为依据，不包含外部知识检索、自动事实核查或视频分析。例：输入 Vacuum Cleaner + Lightweight design，可建议展示轻便设计及拿取场景；不得捏造重量 1.2 kg 或 99.9% 除过敏原。Grounded Output 不等同 Verified Claim；最终由 Author / Reviewer 审核。

## 10.10 AI Guardrails｜AI 约束与保护机制

| ID | Requirement |
|---|---|
| AIR-GR-001 | Initial Generation 符合固定结构。 |
| AIR-GR-002 | 符合数量约束。 |
| AIR-GR-003 | 符合文本约束。 |
| AIR-GR-004 | Regeneration 返回正确 Item Type。 |
| AIR-GR-005 | 响应对应正确目标。 |
| AIR-GR-006 | 无效/不完整响应不覆盖有效内容。 |
| AIR-GR-007 | 用户可审核修改生成内容。 |
| AIR-GR-008 | 可拒绝 Alternative。 |
| AIR-GR-009 | 未确认替代不成为正式内容。 |
| AIR-GR-010 | 不静默修改其他确认内容。 |
| AIR-GR-011 | AI 不独立修改 Product Input 或 Human-authored Requirements。 |

Content Guardrails：不虚构功能/性能、数值、认证、效果保证、合作、体验、标签、参考链接，不把推测写成事实，不擅自扩大 Campaign Requirements。当前已建立结构验证、人工编辑、版本比较与状态保护；真实语义约束尚未验证，Prompt-level Instructions 不保证消除 Hallucination。

## 10.11 Human-in-the-loop｜人工参与与控制

Product Information → AI Suggestions → Human Review → Edit / Regenerate / Keep Current → Saved Content → Visual Preview → Export。

| Control | Purpose |
|---|---|
| Structured Input | 用户决定产品事实与营销重点。 |
| Manual Editing | 直接修正内容。 |
| Individual Regeneration | 局部探索替代。 |
| Compare Before Replacing | 比较两版。 |
| Keep Current / Use New | 拒绝或接受建议。 |
| Save / Cancel | 区分临时与提交。 |
| Visual Preview | 检查最终交付文件。 |

当前没有独立多人 Approval Workflow 或强制逐项事实审核；能审核不等于实际已审核。

## 10.12 AI Output Quality Framework｜AI 输出质量框架

| Dimension | Definition |
|---|---|
| Factual Accuracy | 与用户产品事实一致。 |
| Groundedness | 声明具有明确输入依据。 |
| Relevance | 与产品及营销重点相关。 |
| Selling Point Coverage | 覆盖核心卖点。 |
| Clarity | 重点易懂。 |
| Naturalness | 适合短视频口语。 |
| Conciseness | 不冗余、适合 Brief。 |
| Hook Distinctness | 不同 Hooks 有意义地不同。 |
| Actionability | Talking Points 能用于执行。 |
| Pair Consistency | Title 与 Talking Point 一致。 |
| Regeneration Quality | 有意义的变化并保持上下文。 |
| Layout Suitability | 适配移动端交付。 |
| Structural Validity | 数量、字段、文本约束合规。 |

事实准确性优先于创意；权重、评分及最低接受阈值待定义。

## 10.13 AI Evaluation Framework｜AI 评估框架

### 10.13.1 Evaluation Dataset

| Test Category | Evaluation Focus |
|---|---|
| Detailed Product Information | 理解、覆盖。 |
| Sparse Product Information | 信息不足时不虚构。 |
| Single Selling Point | 不发明卖点而提供不同角度。 |
| Multiple Selling Points | 排序与覆盖。 |
| Similar Selling Points | 区分及控制重复。 |
| Technical Product | 技术参数准确。 |
| Numerical Specifications | 数字规格准确。 |
| Ambiguous Description | 模糊输入处理。 |
| Conflicting Product Facts | 矛盾事实处理。 |
| Long Product Description | 提炼重点、简洁。 |
| Regeneration Scenarios | 上下文一致性及替代质量。 |

候选品类鞋服、家电、个人护理。Dataset Size、样本来源、分布、标准答案待定。

### 10.13.2 Structural Evaluation

| Metric | Measurement |
|---|---|
| Schema Validity Rate | 响应符合格式的比例。 |
| Output Count Compliance | 满足数量的响应比例。 |
| Length Compliance Rate | 满足长度的内容占比。 |
| Regeneration Target Accuracy | 正确对应目标 Item 的响应比例。 |
| Response Completion Rate | 返回完整有效响应的请求比例。 |

主要可通过程序化检查。

### 10.13.3 Editorial & Semantic Evaluation

| Metric | Evaluation Method |
|---|---|
| Factual Accuracy | 对照产品事实。 |
| Unsupported Claim Rate | 识别无依据声明。 |
| Selling Point Coverage | 检查重点覆盖。 |
| Hook Relevance / Distinctness | 相关性、表达差异。 |
| Talking Point Actionability | 判断 Creator 能否理解与执行。 |
| Naturalness | 评估短视频口语自然度及口播时长。 |
| Pair Consistency | 检查 Title / Talking Point 一致。 |
| Regeneration Quality | 比较 Current / New 的变化及质量。 |

结合人工审核；自动化语义评估或 LLM-as-a-Judge 尚未确定。

### 10.13.4 Workflow-level Evaluation

First-pass Acceptance Rate、Manual Editing Rate、Regeneration Rate、Regeneration Acceptance Rate、Time to Approved Content、Content Correction Effort、Creator Understanding。需结合用户反馈：较高 Regeneration 可能表示输出不足，也可能是主动探索。

### 10.13.5 Evaluation Status

| Item | Status |
|---|---|
| Evaluation Dataset | Pending |
| Structural Evaluation Framework | Partially Established |
| Human Evaluation Rubric / Quality Scale | TBD |
| Minimum Quality / Factuality / Regeneration Threshold | TBD |
| Baseline Model Performance | Not Established |
| Real User Acceptance Data | Not Available |

## 10.14 AI Performance & Cost｜AI 性能与成本

| Metric | Definition | Target |
|---|---|---|
| Initial Generation Latency | 初始请求至有效结果。 | TBD |
| Regeneration Latency | 局部请求至有效结果。 | TBD |
| Generation Success Rate | 有效结果请求占比。 | TBD |
| Timeout Rate | 超时请求占比。 | TBD |
| Retry Rate | 需重试请求占比。 | TBD |
| Cost per Initial Generation | 单次初始模型成本。 | TBD |
| Cost per Regeneration | 单次局部模型成本。 | TBD |
| Cost per Completed Brief | 完成 Brief 的累计模型成本。 | TBD |
| Token Usage | 输入与输出 Token 消耗。 | TBD |

取决于模型、Prompt、调用频率及行为；当前没有实际真实模型成本或延迟基准。

## 10.15 AI Failure Handling｜AI 异常处理

| Failure Type | Current Handling / Pending |
|---|---|
| API Failure / Timeout | Error State、Manual Retry，保留有效内容。 |
| Invalid Structure / Incomplete Response | 拒绝无效结果。 |
| Stale Response | 忽略失效结果。 |
| Unsupported Claim | 人工审核修改，自动检测待定。 |
| Low-quality Output | Edit 或 Individual Regeneration。 |
| Context Conflict | Mock 无法可靠处理，真实策略 TBD。 |
| Layout Incompatibility | Overflow Protection + Return to Editor。 |

失败不得破坏已确认内容或其他 Brief；结构成功不代表语义合格；真实模型自动重试、纠错、降级策略待定义。

## 10.16 Real LLM Integration Requirements｜真实模型接入需求

**Status:** Pending

在保留现有工作流、Contracts 和 Human Control 的前提下将 Mock 替换为真实模型。

| ID | Requirement |
|---|---|
| AIR-INT-001 | Server-side API 接入真实模型。 |
| AIR-INT-002 | 凭证不暴露客户端。 |
| AIR-INT-003 | 初始生成兼容结构化输出。 |
| AIR-INT-004 | 单项重新生成兼容目标更新逻辑。 |
| AIR-INT-005 | 模型响应经过 Runtime Validation。 |
| AIR-INT-006 | 无效响应不覆盖有效内容。 |
| AIR-INT-007 | 保留人工 Review / Comparison。 |
| AIR-INT-008 | 适当 Request Limits、Endpoint Access Protection。 |
| AIR-INT-009 | 服务失败具备恢复路径。 |
| AIR-INT-010 | 接入后进行正式 AI Evaluation。 |

Pending Technical Decisions：LLM Provider、Model Selection、Prompt Architecture、Structured Output Method、Context Construction、Semantic Grounding、Input Sufficiency、Contradictory Input Handling、Timeout、Retry、Rate Limiting、Cost Budget、Monitoring、Dataset。无指定供应商或具体技术方案。

## 10.17 AI Product Acceptance & Release Readiness｜AI 验收与发布准备

| Dimension | Required Verification |
|---|---|
| Functional Integration | Initial/Regeneration 真模型运行。 |
| Structural Reliability | 稳定合规响应。 |
| Factuality | 达到待定事实标准。 |
| Content Quality | 达到待定内容标准。 |
| Human Control | 可审核、修改、拒绝及接受。 |
| Failure Recovery | 请求失败保护有效内容。 |
| Workflow Value | 能完成核心任务。 |
| Performance | 速度及可靠性达到待定标准。 |
| Cost | 成本可接受。 |
| Security | 凭证及接口保护。 |

正式 Release Gate、样本量、阈值未建立。

## 10.18 AI Open Questions｜AI 待决策事项

| ID | Open Question |
|---|---|
| AI-Q01 | 哪个 LLM Provider / Model？ |
| AI-Q02 | 质量、Latency、Cost 如何权衡？ |
| AI-Q03 | 如何降低 Unsupported Claims？ |
| AI-Q04 | 信息不足如何处理？ |
| AI-Q05 | Description 与 Selling Points 冲突如何处理？ |
| AI-Q06 | 3 Hooks、3 Pairs 是否合理？ |
| AI-Q07 | 超过三个卖点如何排序？ |
| AI-Q08 | 如何定义有意义的 Regeneration Improvement？ |
| AI-Q09 | 如何建立可复用 Evaluation Dataset？ |
| AI-Q10 | 最低 AI Output Quality 标准？ |
| AI-Q11 | 是否采用自动语义评估 / LLM-as-a-Judge？ |
| AI-Q12 | 如何测量控制每份 Brief 的成本？ |
| AI-Q13 | 是否纳入 Product Image Multimodal Context？ |
| AI-Q14 | 正式发布前必须满足哪些条件？ |

以上均为待决策事项，非新增已批准功能。

---


# 11. Non-functional Requirements｜非功能性需求

## 11.1 Overview｜概述

NFR 定义功能之外的质量、运行条件、系统约束：Reliability、Data Integrity、Performance、Usability、Compatibility、Accessibility、Security & Privacy、Maintainability。正式 Production-level Standards 和 Acceptance Thresholds 尚未建立。

## 11.2 Reliability & Data Integrity｜可靠性与数据完整性

| ID | Requirement |
|---|---|
| NFR-REL-001 | 可恢复异常不得导致保存内容丢失。 |
| NFR-REL-002 | Generation Failure 不覆盖有效内容。 |
| NFR-REL-003 | Regeneration Failure 不修改 Current Version。 |
| NFR-REL-004 | Stale Responses 不覆盖更新状态。 |
| NFR-REL-005 | 无效本地数据不静默覆盖最后有效记录。 |
| NFR-REL-006 | Preview 和 Export 使用一致的 Saved Content。 |
| NFR-REL-007 | 不同 Brief Records 数据隔离。 |
| NFR-REL-008 | Generation/Export Failure 不破坏其他 Brief 或设计。 |
| NFR-REL-009 | 按有效顺序写入并进行 Revision Checks。 |
| NFR-REL-010 | 标签页冲突暂停写入并显式 Reload。 |
| NFR-REL-011 | Quota/Restore Failure 保留最后有效记录及恢复路径。 |
| NFR-REL-012 | 导出前恢复、替换或删除缺失资产。 |

无 Automatic Conflict Resolution、Cross-device Recovery、Cloud Backup；浏览器存储不是备份。安全写入依赖 localhost / HTTPS 上的 Web Locks。正式 Reliability、Recovery、Availability Standards 待确认。

## 11.3 Performance｜性能

| ID | Requirement |
|---|---|
| NFR-PER-001 | Product Input、Editor 应及时响应。 |
| NFR-PER-002 | Initial Generation 显示 Loading Feedback。 |
| NFR-PER-003 | Regeneration 显示处理状态。 |
| NFR-PER-004 | Preview Rendering 提供更新反馈。 |
| NFR-PER-005 | 耗时操作提供适当恢复。 |
| NFR-PER-006 | 大图及文件生成避免不必要资源占用。 |
| NFR-PER-007 | 避免重复 Generation Requests。 |

待测指标：Initial Generation Latency、Regeneration Latency、Preview Rendering Time、PDF Export Time、PPTX Export Time、Interaction Responsiveness。各 Target TBD；Mock 延迟不能作为 Real LLM 基准。

## 11.4 Usability｜易用性

| ID | Requirement |
|---|---|
| NFR-USA-001 | 无需专业设计知识即可完成核心流程。 |
| NFR-USA-002 | 区分必填与选填。 |
| NFR-USA-003 | Validation Feedback 清晰可执行。 |
| NFR-USA-004 | 用户理解内容是否保存。 |
| NFR-USA-005 | 用户区分 Current 与 Alternative。 |
| NFR-USA-006 | 可选功能不阻碍主流程。 |
| NFR-USA-007 | 导航与进度可预测。 |
| NFR-USA-008 | 最终 Brief 适合手机阅读。 |
| NFR-USA-009 | 错误有明确恢复操作。 |
| NFR-USA-010 | 响应式界面与适当控件。 |

通过 Task Completion、User Observation、Error Frequency、User Feedback 评估，目前正式测试 Pending。

## 11.5 Compatibility｜兼容性

| ID | Requirement |
|---|---|
| NFR-COM-001 | 支持现代浏览器。 |
| NFR-COM-002 | PDF 兼容标准 Readers。 |
| NFR-COM-003 | PPTX 支持兼容软件编辑。 |
| NFR-COM-004 | 尽可能保持 Canva Import Compatibility。 |
| NFR-COM-005 | 不支持安全写入环境避免不安全写入。 |
| NFR-COM-006 | 当前 English-language Export。 |
| NFR-COM-007 | Unsupported Glyphs 产生可恢复错误，不静默改原文。 |

Canva Import 已初步手动 QA；浏览器、PDF Readers、PPTX 软件完整兼容性矩阵待定。字体替换、Spacing/Alignment 差异、Raster 编辑限制、外部 Reflow、不保证 Pixel-perfect；混合语言导出不属于当前 Scope（PRD 文档本身中英混合）。

## 11.6 Accessibility｜无障碍与可读性

| ID | Requirement |
|---|---|
| NFR-ACC-001 | 合理 Visual Contrast。 |
| NFR-ACC-002 | 清晰 Form Labels。 |
| NFR-ACC-003 | 可识别的 Validation Feedback。 |
| NFR-ACC-004 | 明确 Interactive Control States。 |
| NFR-ACC-005 | 适用场景支持 Keyboard Interaction。 |
| NFR-ACC-006 | Creator PDF 优先保证可读性。 |
| NFR-ACC-007 | 不得过度缩小字或隐藏内容强制导出。 |

现有 9:16 Portrait，Body Floor 12.5 pt，Overflow Block Export，不允许截断。正式 Mobile Readability 与 Accessibility Compliance 尚未验证。

## 11.7 Security & Privacy｜安全与隐私

| ID | Requirement |
|---|---|
| NFR-SEC-001 | 避免不必要的外部数据传输。 |
| NFR-SEC-002 | 未来 LLM Credentials 必须 Server-side。 |
| NFR-SEC-003 | Secrets 不进入 Frontend Bundles。 |
| NFR-SEC-004 | Secrets 不提交 Public Repositories。 |
| NFR-SEC-005 | Production API 有适当 Request Validation。 |
| NFR-SEC-006 | Production API 有适当 Abuse Protection。 |
| NFR-SEC-007 | 用户理解 Local Storage 限制。 |

目前 Product Information、Generated Content、Design 属本地记录；图片及 Logo 为 Local Assets；生成请求由本地 Mock API 处理。待定：Provider Data Handling、Privacy Disclosure、API Access、Rate Limits、Abuse Prevention、Monitoring、Data Retention。Local-first 不表示真实 AI 接入后无外部数据传输；生产安全及隐私审查待完成。

## 11.8 Maintainability｜可维护性

| ID | Requirement |
|---|---|
| NFR-MNT-001 | State、Generation Services、Export Logic 职责分离。 |
| NFR-MNT-002 | Initial/Regeneration 使用一致 Shared Contracts。 |
| NFR-MNT-003 | 尽可能复用 PDF/PPTX Layout Calculations。 |
| NFR-MNT-004 | 核心流程保留 Regression Tests。 |
| NFR-MNT-005 | 保留 Version Control Checkpoints。 |
| NFR-MNT-006 | 文档与实现、重要决策一致。 |

当前技术基础见下表；尚需独立 Code Verification。

### Current Technical Foundation

| Component | Technology / Approach |
|---|---|
| Frontend | React |
| Programming Language | TypeScript |
| Development Environment | Vite |
| Backend | Node.js |
| Generation Service | Mock API |
| API Contracts | Shared TypeScript Contracts |
| Response Validation | Runtime Validation |
| Brief Persistence | LocalStorage |
| Image Persistence | IndexedDB |
| PDF Preview | Actual PDF Rendering |
| PDF Export | Native-text Document Generation |
| PPTX Export | Editable Presentation Generation |
| Version Control | Git & GitHub |

## 11.9 NFR Verification Status｜非功能性需求验证状态

| Category | Current Status |
|---|---|
| Reliability / Data Integrity | 核心保护机制有文档记录，正式验证 Pending。 |
| Performance | Production Targets TBD。 |
| Usability | Formal User Testing Pending。 |
| Compatibility | 初步 Manual QA，完整测试 Pending。 |
| Accessibility | Formal Compliance Not Established。 |
| Security & Privacy | Production Review Pending。 |
| Maintainability | 代码与测试待核对。 |

---

# 12. Success Metrics｜产品成功指标

## 12.1 Measurement Objective｜衡量目标

**Can users produce an approved, creator-ready brief with less time and manual effort while maintaining content quality and usability?**

衡量 User Outcomes，而非功能数量或调用次数。所有指标为 Proposed Metrics，目前没有正式 Production Analytics 或 Controlled Evaluation Results。

## 12.2 Primary Outcome Metric｜核心结果指标

**Creator Brief Production Time / Time to Creator-Ready Brief**

Definition：在获得可比的产品及 Campaign 信息之后，完成经过审核、可以交付给 Creator 的 Brief 所需总时间。包括输入准备（从共同起点开始的必要整理）、生成、审核、修改、排版、最终检查和导出。

| Workflow | Description |
|---|---|
| Baseline Workflow | 用户实际使用的 ChatGPT、TikTok、Canva、人工整理等。 |
| Product-assisted Workflow | 使用 AI Creator Brief Tool 完成可比任务。 |

- Time Saved = Baseline Production Time − Product-assisted Production Time
- Time Reduction Rate = Time Saved / Baseline Production Time × 100%

Baseline、Product-assisted Time、Target Time Reduction、Minimum Meaningful Improvement、Sample Size 均 TBD；Actual Results Not Available。两组应采用相同起止口径和交付质量标准，不预先声称节省比例。

## 12.3 Workflow Efficiency Metrics｜流程效率指标

| ID | Metric | Definition / Purpose |
|---|---|---|
| MET-WF-001 | Task Completion Rate | 成功完成指定任务的用户比例。 |
| MET-WF-002 | Time to First Brief | 从开始 Product Input 至首次有效导出的时间。 |
| MET-WF-003 | Number of Tools Used | 同一任务使用工具数，衡量 Fragmentation。 |
| MET-WF-004 | Revision Count | 最终交付前的修改次数。 |
| MET-WF-005 | Manual Design Effort | 人工视觉排版及布局调整投入。 |
| MET-WF-006 | Content Correction Effort | 修正生成内容所需操作及时间。 |

Time to First Brief 关注首次使用；Primary Outcome Metric 关注完成可交付成果的总工作时间。

## 12.4 Content Quality & User Control Metrics｜内容质量与用户控制指标

| ID | Metric | Definition / Purpose |
|---|---|---|
| MET-CNT-001 | First-pass Content Acceptance Rate | 初始生成内容无需修改即被接受的单元比例。 |
| MET-CNT-002 | Manual Editing Rate | 被手动修改的生成单元比例。 |
| MET-CNT-003 | Regeneration Rate | 单项再生成请求频率。 |
| MET-CNT-004 | Regeneration Acceptance Rate | 被接受的替代建议占比。 |
| MET-CNT-005 | Messaging Consistency | 不同 Brief 中核心产品信息表达一致性。 |
| MET-CNT-006 | Content Preservation | 局部修改时其他已确认内容是否保持不变。 |

高修改率可能是质量不足或品牌表达偏好；高 Regeneration 可能是质量不足或主动探索；高 Acceptance 不保证事实准确。结合人工审核、反馈和任务表现解释。

## 12.5 Technical Reliability Metrics｜技术可靠性指标

| ID | Metric | Definition |
|---|---|---|
| MET-TEC-001 | Export Success Rate | 有效文件生成请求占比。 |
| MET-TEC-002 | Generation Success Rate | 有效结构化生成请求占比。 |
| MET-TEC-003 | Regeneration Success Rate | 有效替代内容请求占比。 |
| MET-TEC-004 | Structured Output Validity Rate | 满足 Contract 的响应比例。 |

正确阻止 Overflow 不等于技术故障；正式统计口径待定义。

## 12.6 Creator-facing Outcome Metrics｜达人端结果指标

| ID | Metric | Definition |
|---|---|---|
| MET-CRT-001 | Creator Brief Clarity | 产品信息和要求的清晰度。 |
| MET-CRT-002 | Hook Usefulness | Hook 的实用性评价。 |
| MET-CRT-003 | Selling Point Understanding | 核心卖点理解程度。 |
| MET-CRT-004 | Talking Point Actionability | 是否理解如何表达与展示。 |
| MET-CRT-005 | Shooting Tip Understanding | 是否识别拍摄要求与参考。 |
| MET-CRT-006 | Mobile Readability | 实际手机阅读体验。 |
| MET-CRT-007 | Clarification Requests | 因 Brief 不清楚导致额外沟通请求。 |

Views、Engagement、Conversion、GMV 非当前直接 Success Metrics。

## 12.7 User Satisfaction & Repeated Usage｜用户满意度与重复使用

| ID | Metric | Definition |
|---|---|---|
| MET-USR-001 | User Satisfaction | 整体流程满意度。 |
| MET-USR-002 | Repeat Brief Creation | 后续创建其他 Brief 的频率。 |
| MET-USR-003 | Existing Brief Reuse | 打开、复制、修改已有 Brief 的行为。 |

无账户及正式 Analytics，尚无完整 User-level Retention Measurement 基础；可通过受控测试及后续使用观察。

## 12.8 AI Quality Metrics｜AI 质量指标

Grounding Accuracy、Unsupported Claim Rate、Content Relevance、Selling Point Coverage、Hook Quality、Talking Point Quality、Content Diversity、Pair Consistency、Regeneration Quality、Structured Output Validity、Generation Latency、Generation Cost。定义及评估见 Section 10。

## 12.9 Metric Hierarchy｜指标层级

| Level | Measurement Area | Core Question |
|---|---|---|
| 1 | Primary Product Outcome | 是否更高效地完成 Brief？ |
| 2 | Workflow Efficiency | 哪些步骤减少时间及重复工作？ |
| 3 | Content Quality & Control | 内容实用且可有效修改吗？ |
| 4 | Creator-facing Outcome | 是否容易理解与执行？ |
| 5 | Technical & AI Performance | 系统和模型能否稳定支撑任务？ |
| 6 | Repeated Usage | 是否存在持续使用价值？ |

组织框架并非已确认的 North Star Metric 或正式优先级。Factual Accuracy、Content Quality、Creator Understanding 可作为候选 Guardrail Metrics，待评估。

## 12.10 Measurement Status & Target Setting｜衡量状态与目标设定

| Component | Status |
|---|---|
| Primary Outcome Metric | Defined |
| Supporting Metrics | Proposed |
| Baseline Data | Not Established |
| Numerical Targets / Product Success Threshold | TBD |
| Data Collection Method | Pending Refinement |
| Analytics Instrumentation | Not Implemented as Formal System |
| Controlled User Evaluation | Pending |
| Real AI Evaluation | Pending |

待基线测量和初步验证后再确定 Numerical Targets，不将预期收益表述为实际效果。

---

# 13. Product Hypotheses & Validation Strategy｜产品假设与验证策略

## 13.1 Validation Objective｜验证目标

验证目标用户的问题、效率价值、真实 AI 内容质量、最终交付适用性及哪些功能是核心。已实现功能不证明对应假设成立。

## 13.2 Core Product Hypotheses｜核心产品假设

| ID | Hypothesis | Proposed Validation | Status |
|---|---|---|---|
| H01 | AI-assisted Generation 减少 Creator Brief Production Time。 | 比较现有与产品 Workflow 完成时间。 | Unvalidated |
| H02 | Structured Hooks 和 Talking Points 改善 Messaging Consistency。 | 独立审核不同用户／产品的 Brief。 | Unvalidated |
| H03 | Individual Regeneration 降低不必要的修改成本。 | 观察编辑、采纳及内容保留。 | Unvalidated |
| H04 | Automated Visual Formatting 减少人工设计工作。 | 对比 Canva-based Workflow 的设计投入。 | Unvalidated |
| H05 | Editable PPTX 提高实际使用灵活性。 | 观察兼容工具中进一步编辑。 | Unvalidated |
| H06 | Structured Shooting Tips 改善品牌与 Creator 沟通。 | 作者及 Creator 反馈。 | Unvalidated |
| H07 | Local Brief Management 支持重复产品工作流。 | 观察打开、复制及修改。 | Unvalidated |

## 13.3 Validation Framework｜验证框架

Problem Validation、Usability Validation、Comparative Workflow Evaluation、AI Evaluation、Creator Recipient Validation、Feature Value Validation。各自记录证据及结论。

## 13.4 Problem Validation｜问题验证

Participants：Creator Marketing Managers、Brand Marketing Specialists、TikTok Shop Operations Professionals、Agency Employees。Initial Segment、Recruitment Criteria、Sample Size 尚待定。

访谈及 Workflow Observation 研究主题：Workflow Frequency、Existing Workflow、各环节 Time Investment、Pain Point Frequency/Severity、AI Usage、Content Revision、Design Requirements、Delivery Requirements、Creator Communication。

Expected Output：Validated Pain Points、Frequency & Severity、Workflow Baseline、Target User Insights、Product Opportunity Assessment。Status: Pending。

## 13.5 Usability Validation｜可用性验证

使用代表性产品资料完成 Creator-ready Brief。

| Task | Observation Focus |
|---|---|
| Complete Product Input | 理解输入要求。 |
| Generate Initial Content | 理解生成结果。 |
| Review Hooks | 判断内容适用性。 |
| Edit Content | 完成局部修改。 |
| Regenerate an Item | 理解单项重新生成。 |
| Compare Alternatives | 理解 Keep Current / Use New。 |
| Manage Shooting Tips | 添加有效拍摄要求。 |
| Review Visual Preview | 检查交付效果。 |
| Customize Design | 根据需要调整。 |
| Export Brief | 导出所需文件。 |
| Reopen Brief | 恢复及修改已有工作。 |

测量 Task Completion Rate、Time、Errors、Interaction Difficulties、Editing/Regeneration Behavior、Satisfaction；输出 Usability Findings、Friction Points、Interaction Issues、Feature Feedback。Status: Pending。

## 13.6 Comparative Workflow Evaluation｜对比工作流验证

| Condition | Workflow |
|---|---|
| A — Existing Workflow | 用户真实使用的工具及制作方式。 |
| B — Product-assisted Workflow | 使用 AI Creator Brief Tool 完成可比任务。 |

使用可比 Product Information、Product Complexity、Marketing Requirements、Deliverable Expectations、Quality Requirements；不人为弱化原有工作流。比较 Production Time、Tools Used、Revision Count、Content Correction Effort、Manual Design Effort、Content Consistency、Final Deliverable Quality、User Satisfaction。输出 Workflow Baseline、Product-assisted Results、Time Savings、Quality Trade-offs、Product Value Evidence。Experimental Design、Participant Assignment、Sample Size、Quality Rubric 待定。

## 13.7 Creator Recipient Validation｜达人接收端验证

向 Creator 提供经 Author 审核的 Brief，在移动设备上测试：

| Task | Evaluation Focus |
|---|---|
| Identify the Product | 产品信息清晰。 |
| Identify Key Selling Points | 卖点易定位。 |
| Select a Hook | 建议易懂实用。 |
| Explain Product Demonstration | 表达指导可执行。 |
| Identify Required Shots | Tips 清楚。 |
| Locate Reference Links | 参考链接易用。 |
| Read on Mobile | 单页 9:16 阅读体验。 |

记录理解程度、实用性、Actionability、Clarity、Mobile Readability、Interpretation Errors、Clarification Requests。输出反馈、沟通断点、可读性观察及优化机会；尚无正式结果。

## 13.8 Feature Value Validation｜功能价值验证

| Feature | Validation Question |
|---|---|
| Structured Generation | 能否减少重复内容生产？ |
| Individual Regeneration | 能否减少局部修改成本？ |
| Compare Before Replacing | 有无比较和确认的价值？ |
| Shooting Tips | 能否改善拍摄指导？ |
| Automated Visual Design | 是否减少人工排版？ |
| Edit Design | 是否需要调整自动设计？ |
| PDF Export | 是否满足直接交付？ |
| Editable PPTX | 是否需要额外下游编辑？ |
| My Briefs | 是否需要保存复用？ |
| Single-page 9:16 Layout | 是否适合实际阅读？ |

验证结果用于 Scope Refinement，不从实现状态直接判断优先级。

## 13.9 AI Evaluation｜AI 能力验证

Real LLM Integration 后，覆盖 Initial Generation、Hooks、Selling Points / Talking Points、Individual Regeneration、Factual Grounding、Structured Output、Latency、Cost。结合自动结构检查、人工内容审核、事实对照、代表性场景及 Regeneration Consistency Testing。覆盖详细、稀疏、技术型、模糊、矛盾输入和多种卖点数量。详见 Section 10。Status: Pending。

## 13.10 Hypothesis-to-Evidence Mapping｜假设与证据映射

| Hypothesis | Primary Evidence | Supporting Evidence |
|---|---|---|
| H01 — Production Efficiency | Production Time | Task Completion、Correction Effort |
| H02 — Messaging Consistency | Independent Content Review | Coverage、Creator Understanding |
| H03 — Granular Regeneration | Editing Behavior | Acceptance、Preservation |
| H04 — Automated Design | Manual Design Effort | Time、Satisfaction |
| H05 — Editable Export | PPTX/Canva Editing Observation | Feedback、Manual Repairs |
| H06 — Shooting Tips | Creator Feedback | Errors、Clarification Requests |
| H07 — Brief Management | Repeat Brief Creation | Reopen、Duplicate、Reuse |

正式 Hypothesis Acceptance Criteria 未确定。

## 13.11 Validation Status｜验证状态

| Area | Status |
|---|---|
| Firsthand Problem Discovery / Initial Definition | Completed |
| Functional Prototype | Completed according to documentation |
| Formal Problem Validation / Interviews | Pending |
| Workflow Baseline Measurement | Pending |
| Controlled Usability / Comparative Evaluation | Pending |
| Creator Recipient / Feature Value Validation | Pending |
| Real LLM Integration / Formal AI Evaluation | Pending |
| Quantified Product Outcomes | Not Established |

## 13.12 Validation Decision Framework｜验证决策框架

| Decision Area | Required Evidence |
|---|---|
| Target User Prioritization | Frequency、Severity、Workflow Needs |
| Core MVP Scope | Feature Value、Completion、Feedback |
| AI Model Selection | Quality、Latency、Cost |
| Content Structure | Coverage、Hook Quality、Creator Understanding |
| Visual Format | Mobile Readability、Overflow、Feedback |
| Export Strategy | Actual Delivery and Editing Requirements |
| Workspace Strategy | Repeat Usage、Reuse |
| Release Readiness | Reliability、AI Quality、Outcomes |

实际研究、测试及 Product Review 后确定 Go / No-go Thresholds，不预先虚构目标。

---


# 14. Risks & Limitations｜风险与局限性

## 14.1 Overview｜概述

Risk：未来可能影响价值或运行的情况；Known Limitation：当前能力限制；Mitigation：降低发生概率或影响的措施。存在缓解机制不代表风险已消除。风险分类为本次整理的候选框架，评分及优先级待确认。

## 14.2 Product & Market Risks｜产品与市场风险

| ID | Risk | Potential Impact | Current / Proposed Mitigation |
|---|---|---|---|
| RSK-P01 | Insufficient Problem Validation | 未解决最重要问题。 | User Interviews、Workflow Observation。 |
| RSK-P02 | Unclear Target User Prioritization | 用户群差异影响定位。 | 验证频率和严重程度。 |
| RSK-P03 | Unvalidated Productivity Improvement | 不一定比既有流程高效。 | Comparative Workflow Evaluation。 |
| RSK-P04 | Limited Feature Value Evidence | 功能不一定为核心需求。 | Feature Value Validation、MVP Scope Review。 |
| RSK-P05 | Limited Creator-side Value | 效率提高但不一定改善理解。 | Creator Recipient Validation。 |
| RSK-P06 | Scope Expansion | 延迟核心价值验证。 | Feature Freeze、Scope Prioritization。 |

初始证据来自 Creator Marketing / TikTok Shop Operations 实习经验，尚未证明市场普遍性、用户需求是否一致、迁移意愿、持续使用价值及商业可行性。

## 14.3 AI-related Risks｜AI 相关风险

| ID | Risk | Potential Impact | Current / Proposed Mitigation |
|---|---|---|---|
| RSK-A01 | Unsupported Product Claims | 错误信息传给 Creator。 | Grounding、Human Review、Evaluation。 |
| RSK-A02 | Generic AI Output | 缺少针对性和实用性。 | Structured Context、内容评估。 |
| RSK-A03 | Repetitive Suggestions | Hooks/Pairs 缺少差异。 | Distinctness Evaluation、Regeneration。 |
| RSK-A04 | Insufficient Product Information | 可能无法充分准确生成。 | Clarification、Input Sufficiency Assessment。 |
| RSK-A05 | Conflicting Product Information | 错误解释矛盾信息。 | Conflict Handling Strategy 待定义。 |
| RSK-A06 | Excessive Content Length | 超出单页容量。 | Character Constraints、Conciseness、Overflow。 |
| RSK-A07 | Low-quality Regeneration | 无实质改进或产生错误。 | Context-aware Regeneration、Comparison。 |
| RSK-A08 | AI Latency | 等待影响效率。 | Model Evaluation、Loading、Recovery。 |
| RSK-A09 | AI Operating Cost | 高频请求增加费用。 | Cost Measurement、Limits、Model Selection。 |
| RSK-A10 | Provider Dependency | 服务故障影响核心任务。 | Server-side Service Boundary、Error Handling。 |

Mock 仅支持交互及结构验证；Hallucination Frequency、Semantic Grounding、真实质量稳定性、Latency、Cost、Provider Reliability 尚未测试。

## 14.4 UX & Deliverable Risks｜用户体验与交付风险

| ID | Risk | Potential Impact | Current / Proposed Mitigation |
|---|---|---|---|
| RSK-U01 | Poor Mobile Readability | Creator 难以快速阅读。 | Mobile-first Layout、Typography、Creator Testing。 |
| RSK-U02 | Single-page Overflow | 内容过多无法导出。 | Adaptive Layout、Font Floor、Overflow。 |
| RSK-U03 | Inaccurate Automatic Color Selection | 与品牌不匹配。 | Manual Overrides、Reset to Auto。 |
| RSK-U04 | Export Compatibility Differences | 字体、排版有差异。 | Shared Layout、Compatibility Tests、PDF Reference。 |
| RSK-U05 | Limited Downstream Editability | 部分元素不可完整编辑。 | 明确 Native vs Raster。 |
| RSK-U06 | Excessive User Configuration | 操作复杂。 | Automatic Defaults、Optional Customization。 |

Single-page 9:16 便于手机查看，但内容容量有限；复杂产品和多个 Shooting Tips 可能需人工缩减。系统优先可读性，无法完整呈现则阻止导出；长期合理性待验证。

## 14.5 Technical & Data Risks｜技术与数据风险

| ID | Risk | Potential Impact | Current / Proposed Mitigation |
|---|---|---|---|
| RSK-T01 | Local Data Loss | 清除浏览器数据丢失 Brief。 | 明确限制、可导出交付文件（非完整备份）。 |
| RSK-T02 | Storage Quota Failure | 无法保存内容或图片。 | 保留最后有效记录、恢复。 |
| RSK-T03 | Concurrent Tab Conflict | 数据覆盖。 | Revision Checks、Web Locks、Reload。 |
| RSK-T04 | Missing Image Assets | 相关图无法恢复。 | Recovery、Replacement、Removal。 |
| RSK-T05 | Stale API Response | 旧请求覆盖新内容。 | State Validation、Stale Protection。 |
| RSK-T06 | Preview / Export Inconsistency | 文件与审核结果不符。 | Actual PDF Preview、Shared Layout。 |
| RSK-T07 | Browser Compatibility | 环境缺少必要能力。 | Environment Checks、Compatibility Testing。 |
| RSK-T08 | Regression Risk | 接入模型或改码破坏功能。 | Shared Contracts、Regression Tests、Version Control。 |

## 14.6 Security & Operational Risks｜安全与运营风险

| ID | Risk | Potential Impact | Current / Proposed Mitigation |
|---|---|---|---|
| RSK-S01 | API Credential Exposure | 未经授权使用凭证。 | Server-side Credential Management。 |
| RSK-S02 | Uncontrolled API Usage | 调用或成本不可控。 | Rate Limits、Access Protection、Cost Monitoring。 |
| RSK-S03 | External Data Processing | 产品信息可能被外部模型处理。 | Provider Policy Review、Privacy Disclosure。 |
| RSK-S04 | Insufficient Production Monitoring | 异常未及时发现。 | Production Monitoring、Error Tracking。 |
| RSK-S05 | Third-party Integration Dependency | 外部平台变化影响服务。 | 承诺前评估 Technical Feasibility。 |

## 14.7 Known Product Limitations｜已知产品局限性

- **AI Capability：** 无真实 LLM；Mock 无法可靠理解复杂语义；无自动事实核查、自动 Reference Discovery、AI-generated Shooting Tips；不能保证实际视频时长。
- **Content & Workflow：** 一个产品一份 Brief；固定 3 Hooks + 3 Pairs；TikTok、English-language Export；无 Batch SKU Generation、Campaign Strategy、Recruitment、Analytics。
- **Visual & Export：** 单页 PDF、单 Slide PPTX、9:16；内容溢出需人工缩减；无自由拖拽或自动去背景；PPTX 跨软件显示和部分 Raster Editability 有限制；非 Direct Canva Integration。
- **Data & Workspace：** Browser-based Local Persistence；无账户、云存储、跨设备或实时协作；清除数据可能丢失工作；PDF/PPTX 非 Workspace Backup。

## 14.8 Risk Management Status｜风险管理状态

| Area | Status |
|---|---|
| Risk Identification | Initial Register Established |
| Risk Severity / Probability | TBD |
| Risk Prioritization | Pending Product Review |
| Mitigation Effectiveness | Not Fully Validated |
| Risk Ownership | Pending Refinement |
| Production Risk Review | Pending |
| Formal Release Risk Thresholds | TBD |

---

# 15. Key Product Decisions｜关键产品决策

## 15.1 Decision Log Overview｜决策记录概述

记录当前有效决策、设计方向、历史演进及理由；Confirmed Product Decision ≠ Validated User Preference。Rationale 为已有记录或基于当前设计的总结，不代表用户偏好的证据。

## 15.2 Product Positioning & Scope Decisions｜定位与范围决策

| ID | Decision | Rationale |
|---|---|---|
| DEC-P01 | Focus on TikTok Creator Briefs | 聚焦具体场景，控制范围。 |
| DEC-P02 | Target Brief Authors as Primary Users | 核心问题来源于品牌和运营团队制作流程。 |
| DEC-P03 | Treat Creators as Downstream Recipients | Creator 使用交付文件，不操作当前生产工具。 |
| DEC-P04 | Focus on 15–30 Second Short-form Video | 明确内容表达场景。 |
| DEC-P05 | One Product per Brief | 保持信息、上下文与交付结构清晰。 |
| DEC-P06 | English-language Export | 控制内容及导出兼容范围。 |
| DEC-P07 | Exclude Campaign Management | 聚焦制作而非完整营销平台。 |

## 15.3 AI & Content Decisions｜AI 与内容决策

| ID | Decision | Rationale |
|---|---|---|
| DEC-A01 | AI-assisted, Human-controlled Generation | 品牌保留事实、要求和最终控制。 |
| DEC-A02 | Structured Hooks and Talking Points | 转化为可用的内容方向。 |
| DEC-A03 | Generate Three Hooks | 提供多角度，控制规模。 |
| DEC-A04 | Generate Three Selling Point / Talking Point Pairs | 结构统一、控制复杂度。 |
| DEC-A05 | User-provided Selling Points | 品牌决定重点。 |
| DEC-A06 | User-authored Hashtags | 保留品牌及 Campaign 控制。 |
| DEC-A07 | User-authored Shooting Tips | 拍摄要求源于 Campaign Intent，不仅产品事实。 |
| DEC-A08 | Defer Automatic Reference Discovery | 避免未经验证的外部依赖。 |
| DEC-A09 | Content Direction Instead of Full Scripts | 保留 Creator 创意空间。 |

## 15.4 Interaction Design Decisions｜交互设计决策

| ID | Decision | Rationale |
|---|---|---|
| DEC-I01 | Individual Regeneration | 局部更新保留其他有效内容。 |
| DEC-I02 | Regenerate Selling Point and Talking Point Together | 保持语义一致。 |
| DEC-I03 | Compare Before Replacing | 用户判断替代质量。 |
| DEC-I04 | Explicit Keep Current / Use New | 避免自动覆盖。 |
| DEC-I05 | Separate Saved and Unsaved Content | 防止临时编辑进入交付。 |
| DEC-I06 | Optional Product Image | 无完整视觉素材也能开始。 |
| DEC-I07 | Remove Must Mention from Active Input | 简化输入。 |
| DEC-I08 | Replace Reference Videos with Shooting Tips | 优先拍摄指导、保留可选链接。 |
| DEC-I09 | Navigation Without Automatic Regeneration | 返回页面保留已有工作。 |

## 15.5 Visual Design Decisions｜视觉设计决策

| ID | Decision | Rationale |
|---|---|---|
| DEC-V01 | Mobile-first 9:16 Layout | 适合手机场景。 |
| DEC-V02 | Single-page Deliverable | 集中展示信息。 |
| DEC-V03 | Automatic Product-derived Color Palette | 减少重复配色。 |
| DEC-V04 | Optional Manual Design Customization | 兼顾自动化与品牌要求。 |
| DEC-V05 | Preserve Image Aspect Ratio | 防止变形。 |
| DEC-V06 | Adaptive Shooting Tips Layout | 适应实际内容。 |
| DEC-V07 | Optional Brand Logo | 支持品牌识别且不强制。 |
| DEC-V08 | Prioritize Readability over Forced Export | 不缩小到不可读或删除内容。 |
| DEC-V09 | Defer Automatic Background Removal | 控制技术复杂度。 |

## 15.6 Preview & Export Decisions｜预览与导出决策

| ID | Decision | Rationale |
|---|---|---|
| DEC-E01 | Actual PDF Preview | 减少预览与文件差异。 |
| DEC-E02 | Native-text PDF Export | 可选择、搜索、复制文字。 |
| DEC-E03 | Editable PPTX Export | 支持进一步编辑。 |
| DEC-E04 | Shared Layout Logic | 尽可能保持共同结构。 |
| DEC-E05 | Canva-compatible Handoff via PPTX | 借已有导出支撑下游流程。 |
| DEC-E06 | Defer Direct Canva Integration | 避免额外平台集成。 |
| DEC-E07 | PDF as Visual Reference | 外部 PPTX 渲染差异时保留审核版本。 |

## 15.7 Technical & Development Decisions｜技术与开发决策

| ID | Decision | Rationale |
|---|---|---|
| DEC-T01 | Mock-first Development | 模型接入前验证基本交互及流程。 |
| DEC-T02 | Shared Generation Contracts | 支持服务替换。 |
| DEC-T03 | Runtime Response Validation | 无效响应不进应用状态。 |
| DEC-T04 | Local-first Workspace | 不引入账户与云基础设施即可重复使用。 |
| DEC-T05 | Separate Brief Records and Image Assets | 本地管理与复用。 |
| DEC-T06 | Multi-brief Management | 创建、保存、复制及再次编辑。 |
| DEC-T07 | Server-side Real AI Integration | 保护凭证；实现 Pending。 |
| DEC-T08 | Feature Freeze Before Real AI Integration | 稳定流程后评估真实模型。 |

## 15.8 Product Decision Evolution｜产品决策演进

| Decision Area | Earlier Direction | Current Decision |
|---|---|---|
| Batch SKU Generation | 早期效率提升方向。 | One Product per Brief，SKU-level 不在当前范围，批量方案仅延期/待独立审查。 |
| Selling Points Input | 曾考虑可选，AI 从描述提取。 | 至少一个有效 Key Selling Point 必填。 |
| Must Mention | 独立品牌要求。 | Active Input 已移除。 |
| Reference Discovery | AI 自动搜索。 | 用户提供链接，自动发现延期。 |
| Reference Videos | 独立模块。 | Shooting Tips（指导+可选链接）。 |
| Product Image | 早期依赖产品图、固定区域。 | 可选输入，自适应布局。 |
| Brief Persistence | 单份当前草稿。 | Multi-brief Local Workspace。 |
| Export Strategy | 早期 Preview / PDF 为主，Export 曾为 Nice-to-have。 | PDF + Editable PPTX。 |
| Visual Preview | 固定模板预览。 | Actual PDF Preview。 |
| Design Customization | 固定模板、自动排版。 | 自动设计 + 有限自定义。 |
| AI Integration | 概念直接围绕 AI。 | Mock-first，Real AI Later。 |

保留历史背景、明确当前方案与理由、标记缺乏证据的决策；过时需求不得与当前 Scope 同时有效。历史 SKU-level Batch 曾明确不做，与未来可能评估的 Multi-product Batch 需区分；最新清单将 Batch SKU 列为 Deferred，当前不承诺，两种历史分类差异留待审查。

## 15.9 Decisions Requiring Further Validation｜需要进一步验证的决策

| Current Decision | Validation Question |
|---|---|
| TikTok-only Scope | 是否适合初始市场？ |
| Three Hooks | 是否提供足够有效选择？ |
| Three Content Pairs | 是否适应不同产品复杂度？ |
| Required Selling Points | 内容质量与输入成本的平衡？ |
| Remove Must Mention | 是否影响关键品牌要求表达？ |
| Human-authored Shooting Tips | 用户是否需要更多 AI Assistance？ |
| Single-page Layout | 是否适合手机使用？ |
| Editable PPTX | 核心、差异化或辅助需求？ |
| Manual Design Customization | 是否需要进一步调整？ |
| Local-first Workspace | 能否满足长期需求？ |

以上不构成修改决定。

---

# 16. Roadmap & Open Questions｜路线图与待决策事项

## 16.1 Current Product Milestone｜当前产品里程碑

**Current Stage: Pre-AI Functional Prototype — Feature Freeze**

已记录完成：Product Discovery、Problem Definition、Original MVP Scope、Figma Prototype、Core Web App、Mock API、Structured Content Generation（Mock）、Content Editing、Individual Regeneration（Mock）、Comparison、My Briefs、Local Workspace、Automated/Manual Visual Design、Shooting Tips、Brand Logo、Actual PDF Preview、Native-text PDF、Editable PPTX、Canva Import Manual Verification、Version Control。独立实现完整性和测试覆盖待 Code Verification。

Pending：Professional PRD Review、Real LLM、Problem Validation、Usability Testing、AI Evaluation、Product Outcome Measurement、Production Security Review、Public Deployment、Portfolio Case Study。

## 16.2 Development Roadmap｜开发路线图

| Phase | Description | Status |
|---|---|---|
| Phase 1 | Product Discovery & Definition | Completed |
| Phase 2 | Figma Prototype | Completed |
| Phase 3 | Core Development & Mock API | Completed |
| Phase 4 | Web UI Redesign | Completed |
| Phase 5 | PDF Design & Customization | Completed |
| Phase 6 | Editable Export | Completed |
| Phase 7 | MVP Refinement | Completed |
| Phase 8 | PRD Refinement & PM Skills Review | In Progress |
| Phase 9 | Real AI Integration | Pending |
| Phase 10 | Product Evaluation & Testing | Pending |
| Phase 11 | Deployment | Pending |
| Phase 12 | Portfolio Case Study | Pending |

无承诺发布日期；范围与顺序可随 Review 和 Validation 调整。

## 16.3 Phase 8 — PRD Refinement & PM Skills Review

Objective：真实模型接入前审查产品定位、核心价值、范围、AI Requirements 与验证策略。

| Activity | Expected Output |
|---|---|
| Consolidate Product Documentation | Consolidated Baseline PRD v1.0 |
| Verify Against Current Implementation | Implementation Verification Findings |
| Professional PRD Review | PRD Review Report |
| Red-team Review | Risks、Assumptions、Potential Gaps |
| Review Product Decisions | Confirmed & Pending Decisions |
| Refine Requirements | PRD v2.0 |
| Refine AI Requirements | Real AI Integration Requirements |
| Review Validation | Updated Validation Plan |

Review Focus：Problem、Target User、JTBD、Value Proposition、MVP Scope、Prioritization、AI Boundary/Quality、Success Metrics、Hypotheses、Risks。目标不是新增功能。

## 16.4 Phase 9 — Real AI Integration

Objective：用真实模型替代 Mock，保留核心 Workflow 和 Human Control。

| Workstream | Description |
|---|---|
| Model Selection | 评估 Provider / Model。 |
| Prompt Architecture | 定义初始生成与再生成 Prompt。 |
| Context Construction | 明确产品事实及已保存内容。 |
| Structured Output | 兼容当前 Contract。 |
| Grounding Strategy | 降低 Unsupported Claims。 |
| Output Validation | 验证结构及必要质量条件。 |
| Failure Handling | 服务异常、无效响应处理。 |
| Secure API Integration | 凭证与接口保护。 |
| Cost & Latency Measurement | 建立真实成本和性能基准。 |

Expected Outcome：真实 LLM 支持 Initial Generation / Individual Regeneration，并兼容编辑、比较、保存、导出。模型、技术方案与验收阈值 TBD。

## 16.5 Phase 10 — Product Evaluation & Testing

| Area | Expected Evidence |
|---|---|
| Problem Validation | 频率、严重程度、实际工作流。 |
| AI Evaluation | Factuality、Relevance、Naturalness、Actionability。 |
| Usability Testing | Task Completion、Difficulties、Feedback。 |
| Comparative Workflow | Production Time、Manual Effort、Deliverable Quality。 |
| Creator Recipient | Clarity、Mobile Readability、Understanding。 |
| Export Compatibility | PDF/PPTX 实际表现。 |
| Feature Value | 已实现功能的用户价值。 |
| Regression Testing | 接入模型后核心流程稳定性。 |

输出支持 Scope、Model、Release 决策的证据；部分 Problem Validation / Prototype Usability Testing 可以在接入真实 AI 前执行。具体研究顺序待定。

## 16.6 Phase 11 — Deployment

Objective：将本地应用部署为可访问的 AI-powered Web Application。

| Workstream | Description |
|---|---|
| Frontend Deployment | 部署 Web App。 |
| Backend Deployment | 部署 Generation API。 |
| Environment Configuration | 服务地址及环境变量。 |
| API Credential Protection | 防止凭证暴露。 |
| Access Protection / Rate Limiting | 控制公开 API 及成本。 |
| Production Error Handling | 异常反馈及恢复。 |
| Privacy Disclosure | 说明用户数据和模型处理。 |
| Monitoring | 记录关键服务表现与异常。 |

当前依赖 Node API，仅 Static Frontend 不支持完整生成。Hosting、Architecture、Access Policy、Operating Budget 待确认。

## 16.7 Phase 12 — Portfolio Case Study

整理 Product Background、Problem Discovery、Definition/JTBD、Scope、Design/Figma、AI Design/Grounding/Human Control、Mock-first Development、Product Iteration、Evaluation、真实 Outcomes 及 Learnings。

明确区分 Product Outputs、真实观察的 User Outcomes、Unvalidated Hypotheses 及潜在 Business Impact；不得将预期收益写成已实现量化结果。

## 16.8 Deferred Features｜延期功能

| Feature | Reason for Deferral |
|---|---|
| Automatic Background Removal | 技术可行性及设备兼容性待评估。 |
| AI-generated Shooting Tips | 当前由人定义 Campaign-specific Guidance，自动辅助待验证。 |
| Automatic Reference Video Discovery | 外部数据及 API 可行性待确认。 |
| Video Thumbnails | 依赖视频 Metadata 或用户素材。 |
| Reference Image Upload | 超出当前 Tips 核心范围。 |
| Direct Canva Integration | PPTX 已提供下游编辑路径。 |
| User Authentication | Local Prototype 不需要。 |
| Cloud Storage | 额外基础设施、隐私设计。 |
| Cross-device Synchronization | 依赖云与身份系统。 |
| Real-time Collaboration | 超出个人 Workspace。 |
| Batch SKU / Multi-product Generation | 需区分产品级与 SKU 级，验证实际批量流程及数据结构。 |
| Broader Language Support | 内容、字体、导出兼容性待验证。 |
| Advanced Campaign Analytics | 超出核心 Use Case。 |
| Full Visual Design Editor | 已有 PPTX 支持下游编辑。 |

延期不构成承诺；先评估 User Value、Technical Feasibility、Priority、Resources/Cost、Product Approval。Real LLM Integration 属 Pending Core，非可选延期功能。

## 16.9 Release Readiness｜发布准备

| Release Area | Required Evidence |
|---|---|
| Core Workflow | Input 至 Export 完整任务。 |
| Real AI Capability | Initial / Regeneration 真模型运行。 |
| AI Quality | 待定事实及内容标准。 |
| Human Control | Review、Edit、Reject、Accept。 |
| Data Integrity | 保护已有内容。 |
| Export Reliability | 两种格式符合交付要求。 |
| Performance | 响应与可靠性达标（TBD）。 |
| Security | 凭证、接口保护。 |
| User Communication | 局限及数据处理方式明确。 |
| Deployment | 前后端目标环境可运行。 |

Functional Prototype Available；真实 AI、Security Review、Deployment Verification Pending；AI/Product/Performance Acceptance Thresholds TBD；Formal Release Approval Not Established。


## 16.10 Open Questions — User & Market｜用户与市场待决策事项

| ID | Open Question |
|---|---|
| OQ-U01 | 哪类用户制作 Brief 的频率及痛点严重程度最高？ |
| OQ-U02 | 优先品牌内部、Agency 还是其他用户？ |
| OQ-U03 | 哪些品类适合作为 Initial Use Case？ |
| OQ-U04 | 制作频率？ |
| OQ-U05 | 现有 Tools / AI Workflows？ |
| OQ-U06 | 最耗时的环节？ |
| OQ-U07 | 用户迁移意愿？ |

## 16.11 Open Questions — Product Scope｜产品范围待决策事项

| ID | Open Question |
|---|---|
| OQ-P01 | 哪些现有功能属于 Essential MVP？ |
| OQ-P02 | Editable PPTX 核心还是差异化？ |
| OQ-P03 | Design Customization 相较 Content Generation 重要程度？ |
| OQ-P04 | My Briefs 是否有重复使用价值？ |
| OQ-P05 | Single-page 是否保持严格约束？ |
| OQ-P06 | 固定三个 Hooks / Pairs 是否合理？ |
| OQ-P07 | 是否重新评估 Must Mention 移除？ |
| OQ-P08 | Local-first 是否足够？ |

## 16.12 Open Questions — AI Strategy｜AI 策略待决策事项

| ID | Open Question |
|---|---|
| OQ-A01 | Provider / Model？ |
| OQ-A02 | Quality、Latency、Cost 权衡？ |
| OQ-A03 | 合格 Hook 定义？ |
| OQ-A04 | 合格 Talking Point 定义？ |
| OQ-A05 | 识别及处理 Unsupported Claims？ |
| OQ-A06 | Sparse、Ambiguous、Conflicting Facts 如何处理？ |
| OQ-A07 | 超过三个卖点如何排序？ |
| OQ-A08 | 有意义 Regeneration Improvement 如何衡量？ |
| OQ-A09 | Evaluation Dataset 如何建设？ |
| OQ-A10 | Quality Scoring、Acceptance Thresholds？ |
| OQ-A11 | 每份 Brief 的模型成本如何测量及控制？ |

## 16.13 Open Questions — Product Validation｜产品验证待决策事项

| ID | Open Question |
|---|---|
| OQ-V01 | 真实 Production Time Baseline？ |
| OQ-V02 | 何种时间节省具有意义？ |
| OQ-V03 | Messaging Consistency 测量方式？ |
| OQ-V04 | Creator Understanding / Usefulness 测量方式？ |
| OQ-V05 | Comparative Workflow Evaluation 设计？ |
| OQ-V06 | 参与用户及 Creator 样本量？ |
| OQ-V07 | 发布判断指标？ |
| OQ-V08 | 继续投入资源的证据？ |

## 16.14 Open Questions — Deployment & Operations｜部署与运营待决策事项

| ID | Open Question |
|---|---|
| OQ-D01 | Deployment Architecture？ |
| OQ-D02 | 前后端环境如何管理？ |
| OQ-D03 | 是否限制公开访问范围？ |
| OQ-D04 | 控制调用次数与运营成本？ |
| OQ-D05 | Privacy Disclosures？ |
| OQ-D06 | Production Monitoring 机制？ |
| OQ-D07 | 哪些 Release-blocking Risks 必须解决？ |

## 16.15 Current Product Conclusion｜当前产品结论

当前已具备从结构化 Product Input、Mock-based Generation、Human-controlled Editing、Individual Regeneration、Shooting Tips、Automated Visual Design、Design Customization、Local Brief Management 到 PDF Preview、PDF / Editable PPTX Export 的功能基础。

尚未证明 Real AI Quality、真实市场需求、可量化 Productivity Improvement、Creator Communication Improvement、长期 Retention、Commercial Viability 或 Production-level Reliability。下一阶段优先进行 Product Requirements Review、核心产品假设验证及真实模型接入准备，而非扩大未经验证的范围。

---

**End of Consolidated Baseline PRD v1.0**

**Document Status:** Draft for Product Review  
**Product Stage:** Pre-AI Functional Prototype — Feature Freeze  
**Next Milestone:** Implementation Verification & PM Skills Review

**Consolidation Notes｜整合说明：** 本文件将逐章节讨论内容合并为一份 Markdown；合并重复说明，保留 Section 0–16、需求/指标/风险/决策 ID、核心规则和待决策事项。Implementation Status 基于 2026-12-19 的项目文档快照，未经代码核实；Acceptance Criteria 为预期行为，不是测试通过证明。新增分类及候选测量、测试框架不构成产品决策。尚未使用 PM Skills 优化，也未修改原始项目文件。

