# AI Creator Brief Tool · Core PRD v2.0

[Detailed Product Specification](Product_Specification_v2.0.md) · 产品决策基线 PD-01–08 · 当前为 Mock API 原型

## 1. Executive Summary

为 **Brand Strategy & Marketing Teams** 提供从单品资料到英文 TikTok 达人手卡的制作流程。核心策略是 **Efficiency-first with Quality Guardrails**。通过 Workflow Consolidation 与 Design Automation 减少搬运和返工，同时保持与 ChatGPT + Canva 相当的内容质量。效果尚待对照验证。

## 2. Product Background & Problem Statement

团队已经用 AI 写文案。卖点或拍摄要求一旦变化，作者可能还要把修改同步到设计模板、调整版面并重新检查交付文件。实习经历和直接观察提供了问题线索。尚不清楚这些操作与选片、审批相比占用多少时间。现有原型已能用于拆分测量排版成本。

## 3. Target Users & JTBD

- **Who** · 负责实际制作、修订与审核手卡的品牌策略及营销团队。仅负责达人对接的 Creator BD 可参与转交。Creator 是 Brief Recipient。
- **Why / Job** · 当我收到单品资料和跨团队拍摄要求时，我希望一次整理事实，局部修改表达，并把审核后的要点交给能在手机上看懂、据此拍摄的 Creator。

## 4. Existing Workflow vs. Proposed Workflow

| 阶段 | What before | How · MVP |
|---|---|---|
| 准备 | 整理品牌资料和卖点，向 ChatGPT 提供上下文 | 在同一份 Brief 录入已确认的英文事实和卖点 |
| 创作 | 在对话中修改文案，另行寻找视频 | 逐项编辑或比较候选，人工协作选片和编写指导照常进行 |
| 交付 | 复制到 Canva，改稿后重新排版 | 用提交内容自动排版，审核实际 PDF，必要时导出 PPTX 继续编辑 |

## 5. Value Proposition & Differentiation

**What after** · 希望作者修改一处文案后就能看到更新的交付版面，减少跨工具同步，同时保留决定权。**Alternatives** · 直接复用上一份手卡、成熟 Prompt 和 Canva 品牌模板。差异化取决于从修改到交付能省下多少操作，AI 生成本身已是现有能力。

## 6. Product Goals & Success Metrics

| 目标 | 评价方法 |
|---|---|
| 降低制作成本 | 主指标 Time to Creator-Ready Brief。从取得可比资料到审核通过并导出，包含准备、纠错、排版和返工。另记各角色实际工时、切换次数和排版时间 |
| 保持内容质量 | 对照现有流程盲评事实准确性、信息完整性及表达可用性，记录 Unsupported Claims 和 Creator 对必拍项的理解 |
| 完成可交付任务 | 记录任务完成率、导出失败和返回 Canva 返工的原因。不能通过漏做步骤或转移工时认定成功 |

Baseline-first。先测现状，再确定最低有意义改善、质量可接受差异和样本方案。当前没有实测收益。视频播放量、GMV 和活动管理不属于本版目标。

## 7. MVP Scope & Prioritization

| Priority | MVP 决策 · PD-03 |
|---|---|
| P0 | Product Input、Real AI Generation、Manual Editing、Individual Regeneration、Compare Before Replacing、手动 Reference Videos 与 Shooting Tips、Automated Layout、Preview、PDF Export、Local Persistence、Essential Error Handling |
| P1 | My Briefs、Duplicate Brief、Editable PPTX、Automatic Color Palette、Edit Design、Brand Logo |
| P2 | Advanced Design Customization（含 Background Softness Adjustment）、Advanced Preview Controls |
| Deferred | Authentication、Cloud Storage、跨设备同步、实时协作、Batch SKU、Multilingual Support、AI Reference Discovery、AI Shooting Tips、Direct Canva Integration、自动抠图、视频缩略图、参考图上传、高级分析、完整自由画布 |

优先级表达产品取舍。现有 P1/P2 实现保留，验证实验不扩大范围。

## 8. Core User Journey

新建或恢复 → 输入英文资料 → 生成 3 Hooks 和 3 组 Selling Point / Talking Point → 人工编辑或比较后替换 → 核对拍摄指导与链接 → 预览单页 9:16 PDF → 审核并导出。溢出时返回修改。PDF 为主要交付，Editable PPTX 为次要交付。本地记录按 Last Edited 排序。

## 9. AI & Human Responsibility

**English-only** 覆盖用户输入、AI 生成、内容编辑及 PDF/PPTX 导出。Brand Marketing 与 Video Production Team 共同制定拍摄方案、编写 Shooting Tips 并选取 Reference Videos。AI 不独立生成 Shooting Tips、拍摄方案或 Reference Videos。作者提供 Hashtags 并对最终事实和品牌表达负责。

AI 可改变切入角度及措辞，不得虚构产品事实。系统负责校验、保存、排版和导出。中文 Mock 输出是实现偏差。

## 10. Roadmap & Release Gates

1. **现在** · 观察现有工作流、回放历史手卡，验证排版和异常恢复。
2. **Real AI Integration** · 接入服务端模型，覆盖首次生成与单项再生成，保留人工审核。技术方案待定。
3. **Evaluation & Release** · 正式 AI MVP 必须同时满足 Real AI Integration、Basic AI Evaluation 和核心流程验收。当前未通过。公开部署另核查接口保护、数据处理和目标环境。

**拟议的 AI MVP Release Blocker** · 若确认 AI 严重虚构产品事实（如捏造认证、规格或性能数据），建议暂停发布，直至修正并复测通过。PD-05 的技术实现和验收阈值仍为 Pending Decision。

## 11. Key Risks, Assumptions & Validation Plan

先拆分选片、审批和排版时间，再用历史手卡检查溢出与回到 Canva 的频率。记录跨部门交接，确认个人工作区能否支持修订。真实模型接入后，对比现有流程、优化模板流程与本工具，单独比较手改和再生成。若质量下降、返工抵消收益或团队仍需重复录入，重新评估目标场景。详见 [验证计划](Product_Specification_v2.0.md#validation)。
