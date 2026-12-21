# AI Creator Brief Tool · Product Specification v2.0

[Core PRD](PRD_v2.0.md) · [v1.0 历史基线](Consolidated%20Baseline%20PRD%20v1.0.md) · 变更依据见 §10

## 1. Functional Requirements

| Priority | MVP 决策 · PD-03 |
|---|---|
| P0 | Product Input、Real AI Generation、Manual Editing、Individual Regeneration、Compare Before Replacing、手动 Reference Videos 与 Shooting Tips、Automated Layout、Preview、PDF Export、Local Persistence、Essential Error Handling |
| P1 | My Briefs、Duplicate Brief、Editable PPTX、Automatic Color Palette、Edit Design、Brand Logo |
| P2 | Advanced Design Customization（含 Background Softness Adjustment）、Advanced Preview Controls |
| Deferred | Authentication、Cloud Storage、跨设备同步、实时协作、Batch SKU、Multilingual Support、AI Reference Discovery、AI Shooting Tips、Direct Canva Integration、自动抠图、视频缩略图、参考图上传、高级分析、完整自由画布 |

每行描述目标行为。**Code** 表示静态实现证据，**Mock** 仅指模拟路径，**Partial** 有边界缺口，**Pending** 需外部证据。P2 中 Fit、Zoom 和 Pan 的具体归类为按高级预览控件所作的规格映射。所有行的 Runtime Verified 与 User Validated 均待确认，证据范围见 §6。混合功能按所属能力定优先级，例如 PDF 上的可选 Logo 属 P1，PDF 本身属 P0。

### 1.1 Landing Page & Navigation｜首页与导航

| ID | Priority | Requirement | Implementation |
| --- | --- | --- | --- |
| FR-NAV-001 | P0 | Landing Page 提供 Create New Brief 入口。 | Code |
| FR-NAV-002 | P0 | 存在有效记录时，Continue Last Brief 指向最后修改的有效 Brief。 | Code |
| FR-NAV-003 | P1 | 提供 My Briefs 入口。 | Code |
| FR-NAV-004 | P0 | 支持 Product Input、Content Editor 和 Visual Preview 之间导航。 | Code |
| FR-NAV-005 | P0 | 页面导航不得自动触发 Generation Request。 | Code |
| FR-NAV-006 | P0 | 导航时保留已保存产品信息、内容和设计。 | Code |
| FR-NAV-007 | P0 | 可能丢失未保存编辑时提供保护或确认。 | Partial |
| FR-NAV-008 | P0 | 打开已有 Brief 时恢复有效 Workflow State。 | Code |

### 1.2 Product Input｜产品信息输入

| ID | Priority | Requirement | Implementation |
| --- | --- | --- | --- |
| FR-INP-001 | P0 | 支持 Product Name。 | Code |
| FR-INP-002 | P0 | 支持 Product Description。 | Code |
| FR-INP-003 | P0 | 支持输入、添加、删除 Key Selling Points。 | Code |
| FR-INP-004 | P0 | 支持可选 Brand Name。 | Code |
| FR-INP-005 | P0 | 支持上传可选 Product Image。 | Code |
| FR-INP-006 | P0 | Product Image 支持 JPEG、PNG。 | Code |
| FR-INP-007 | P0 | 支持独立的 Price、Color、Size 字段。 | Code |
| FR-INP-008 | P0 | 支持用户提供的 Hashtags。 | Code |
| FR-INP-009 | P0 | 支持管理 Shooting Tips。 | Code |
| FR-INP-010 | P0 | 点击 Generate Brief 执行 Input Validation。 | Code |
| FR-INP-011 | P0 | Product Name 和 Description 去除首尾空白后不得为空。 | Code |
| FR-INP-012 | P0 | 至少一个有效 Key Selling Point。 | Code |
| FR-INP-013 | P0 | 空白或仅分隔符的 Selling Point 不通过验证。 | Code |
| FR-INP-014 | P0 | Description 过短展示 Clarification Prompt。 | Code |
| FR-INP-015 | P0 | Clarification 提供 Add Details 和 Generate Anyway。 | Code |
| FR-INP-016 | P0 | 返回 Product Input 恢复已有信息。 | Code |
| FR-INP-017 | P0 | 缺少 Product Image 不阻止生成。 | Code |

### 1.3 Initial Content Generation｜初始内容生成

| ID | Priority | Requirement | Implementation |
| --- | --- | --- | --- |
| FR-GEN-001 | P0 | 基于有效 Product Input 构建 Generation Context。 | Mock |
| FR-GEN-002 | P0 | 通过 Generation API 请求初始内容。 | Mock |
| FR-GEN-003 | P0 | 返回三个 Hooks。 | Mock |
| FR-GEN-004 | P0 | 返回三个 Selling Point / Talking Point Pairs。 | Mock |
| FR-GEN-005 | P0 | Hooks 应具有独立表达角度。 | Partial |
| FR-GEN-006 | P0 | Talking Point 与对应 Selling Point 保持语义关联。 | Partial |
| FR-GEN-007 | P0 | Key Selling Points 为主要生成依据。 | Mock |
| FR-GEN-008 | P0 | Product Description 为补充事实与上下文。 | Mock |
| FR-GEN-009 | P0 | 少于三个卖点时允许从不同角度组织现有卖点。 | Mock |
| FR-GEN-010 | P0 | 不得虚构功能或利益点以满足数量。 | Partial |
| FR-GEN-011 | P0 | 为生成内容分配稳定 Item IDs。 | Code |
| FR-GEN-012 | P0 | 验证数量、结构和文本约束。 | Code |
| FR-GEN-013 | P0 | 请求期间展示 Loading。 | Code |
| FR-GEN-014 | P0 | 防止重复提交。 | Code |
| FR-GEN-015 | P0 | 忽略与当前 Brief 或状态不一致的 Stale Response。 | Code |
| FR-GEN-016 | P0 | Context 不变时复用已有生成内容。 | Code |
| FR-GEN-017 | P0 | Context 改变且明确重新生成，完整结果通过验证后才替换。 | Code |
| FR-GEN-018 | P0 | Generation Failure 不覆盖有效内容。 | Code |
| FR-GEN-019 | P0 | 提供错误提示与手动 Retry。 | Code |
| FR-GEN-020 | P0 | AI 不独立生成 Shooting Tips、拍摄方案或 Reference Videos，也不自动生成 Hashtags 或 Reference URLs。 | Code |

### 1.4 Content Editor｜内容编辑器

| ID | Priority | Requirement | Implementation |
| --- | --- | --- | --- |
| FR-EDT-001 | P0 | 展示三个 Hooks。 | Code |
| FR-EDT-002 | P0 | 展示三个 Selling Point / Talking Point Pairs。 | Code |
| FR-EDT-003 | P0 | 独立编辑单个 Hook。 | Code |
| FR-EDT-004 | P0 | 编辑 Selling Point Title。 | Code |
| FR-EDT-005 | P0 | 编辑对应 Talking Point。 | Code |
| FR-EDT-006 | P0 | 提供 Save。 | Code |
| FR-EDT-007 | P0 | 提供 Cancel。 | Code |
| FR-EDT-008 | P0 | Save 提交修改。 | Code |
| FR-EDT-009 | P0 | Cancel 恢复已保存内容。 | Code |
| FR-EDT-010 | P0 | 保存内容在导航、刷新后保持有效。 | Code |
| FR-EDT-011 | P0 | 未保存内容不进入 Export。 | Code |
| FR-EDT-012 | P0 | 未保存内容不进入已确认 Regeneration Context。 | Code |
| FR-EDT-013 | P0 | 支持返回 Product Input。 | Code |
| FR-EDT-014 | P0 | 支持进入 Visual Preview。 | Code |
| FR-EDT-015 | P0 | 支持管理 Shooting Tips。 | Code |

### 1.5 Individual Regeneration｜单项重新生成

| ID | Priority | Requirement | Implementation |
| --- | --- | --- | --- |
| FR-REG-001 | P0 | 支持单个 Hook Regeneration。 | Mock |
| FR-REG-002 | P0 | 支持单个完整 Pair Regeneration。 | Mock |
| FR-REG-003 | P0 | 请求包含当前 Product Context。 | Mock |
| FR-REG-004 | P0 | 请求包含目标 Item Type 和 Item ID。 | Mock |
| FR-REG-005 | P0 | 请求包含目标当前 Saved Value。 | Mock |
| FR-REG-006 | P0 | 请求包含其他已保存 Hooks 与 Pairs。 | Mock |
| FR-REG-007 | P0 | 验证目标内容与已保存内容一致。 | Code |
| FR-REG-008 | P0 | 响应须对应同一目标 Item。 | Code |
| FR-REG-009 | P0 | 响应仅返回一个正确类型的替代单元。 | Code |
| FR-REG-010 | P0 | 展示 Current Version 与 New Version。 | Code |
| FR-REG-011 | P0 | 提供 Keep Current。 | Code |
| FR-REG-012 | P0 | 提供 Use New。 | Code |
| FR-REG-013 | P0 | Keep Current 保留原内容。 | Code |
| FR-REG-014 | P0 | Use New 仅替换选中单元。 | Code |
| FR-REG-015 | P0 | 替换后保留 Item ID。 | Code |
| FR-REG-016 | P0 | 不修改其他内容、Product Input、Shooting Tips、Design。 | Code |
| FR-REG-017 | P0 | 失败保留原内容。 | Code |
| FR-REG-018 | P0 | 支持手动 Retry。 | Code |
| FR-REG-019 | P0 | 忽略失效响应。 | Code |

### 1.6 Shooting Tips｜拍摄指导

| ID | Priority | Requirement | Implementation |
| --- | --- | --- | --- |
| FR-SHT-001 | P0 | Product Input 提供管理入口。 | Code |
| FR-SHT-002 | P0 | Content Editor 提供管理入口。 | Code |
| FR-SHT-003 | P0 | 添加 Card。 | Code |
| FR-SHT-004 | P0 | 修改 Card。 | Code |
| FR-SHT-005 | P0 | 删除 Card。 | Code |
| FR-SHT-006 | P0 | 每 Card 支持 Instruction。 | Code |
| FR-SHT-007 | P0 | 每 Card 支持 Reference Video URL。 | Code |
| FR-SHT-008 | P0 | Editor 支持 Save Shooting Tips 和 Cancel。 | Code |
| FR-SHT-009 | P0 | 允许 Instruction Only。 | Code |
| FR-SHT-010 | P0 | 允许 URL Only。 | Code |
| FR-SHT-011 | P0 | 允许 Instruction + URL。 | Code |
| FR-SHT-012 | P0 | 空 Card 不进入交付。 | Code |
| FR-SHT-013 | P0 | URL 需为有效 HTTP 或 HTTPS 格式。 | Code |
| FR-SHT-014 | P0 | 无效 URL 提示修正。 | Code |
| FR-SHT-015 | P0 | 无有效 Card 时隐藏交付的 Section。 | Code |
| FR-SHT-016 | P0 | 有效 URL 在 PDF 中为可点击链接。 | Code |
| FR-SHT-017 | P1 | 有效 URL 在 PPTX 中为 Hyperlink。 | Code |
| FR-SHT-018 | P0 | Tips 独立保存至对应 Brief。 | Code |
| FR-SHT-019 | P0 | 不自动生成缺失 Instruction/URL。 | Code |
| FR-SHT-020 | P0 | 支持旧 Reference Videos 兼容恢复。 | Code |

### 1.7 My Briefs & Local Persistence｜Brief 管理与本地存储

| ID | Priority | Requirement | Implementation |
| --- | --- | --- | --- |
| FR-WS-001 | P1 | 支持多个独立 Brief Records。 | Code |
| FR-WS-002 | P0 | 创建新 Brief。 | Code |
| FR-WS-003 | P1 | My Briefs 查看已有 Brief。 | Code |
| FR-WS-004 | P1 | 打开已有 Brief。 | Code |
| FR-WS-005 | P1 | 复制已有 Brief。 | Code |
| FR-WS-006 | P1 | 删除指定 Brief。 | Code |
| FR-WS-007 | P1 | 删除前要求明确确认。 | Code |
| FR-WS-008 | P1 | My Briefs 按 Last Edited 降序排列。仅打开或切换页面不改变排序。 | Code |
| FR-WS-009 | P0 | 未有效操作的空白新表单不创建保存记录。 | Code |
| FR-WS-010 | P1 | 新建不覆盖其他记录。 | Code |
| FR-WS-011 | P1 | 复制保留已提交产品信息及内容。 | Code |
| FR-WS-012 | P1 | 复制保留图片和设计。 | Code |
| FR-WS-013 | P1 | 副本独立修改。 | Code |
| FR-WS-014 | P1 | Workspace Copy Suffix 不修改 Product Name。 | Code |
| FR-WS-015 | P1 | 删除不移除其他记录仍用的图片。 | Code |
| FR-WS-016 | P0 | 保存有效 Product Input。 | Code |
| FR-WS-017 | P0 | 保存提交的 Hooks 和 Pairs。 | Code |
| FR-WS-018 | P0 | 保存 Shooting Tips 和 Hashtags。 | Code |
| FR-WS-019 | P0 | 保存 Product Image 和 Logo。 | Code |
| FR-WS-020 | P0 | 保存 Design Settings。 | Code |
| FR-WS-021 | P0 | 保存可恢复 Workflow State。 | Code |
| FR-WS-022 | P0 | 刷新恢复有效本地记录。 | Code |
| FR-WS-023 | P0 | 迁移旧单一 Draft。 | Code |
| FR-WS-024 | P0 | 切换 Brief 使失效 Pending Requests 无效。 | Code |

### 1.8 Automated Visual Design｜自动视觉设计

| ID | Priority | Requirement | Implementation |
| --- | --- | --- | --- |
| FR-VIS-001 | P0 | 自动组织已保存产品信息及内容。 | Code |
| FR-VIS-002 | P0 | 采用 Portrait 9:16。 | Code |
| FR-VIS-003 | P0 | 展示 Product Name、Description。 | Code |
| FR-VIS-004 | P0 | 按有效输入展示 Price、Color、Size。 | Code |
| FR-VIS-005 | P0 | 按有效输入展示 Product Image。 | Code |
| FR-VIS-006 | P0 | 展示 Hooks Section。 | Code |
| FR-VIS-007 | P0 | 展示 Selling Point / Talking Point Section。 | Code |
| FR-VIS-008 | P0 | 按有效内容展示 Shooting Tips。 | Code |
| FR-VIS-009 | P0 | 按有效内容展示 Hashtags 和 Logo。 | Code |
| FR-VIS-010 | P0 | 隐藏空可选 Sections。 | Code |
| FR-VIS-011 | P1 | 从产品图提取自动配色。 | Code |
| FR-VIS-012 | P1 | 最多三个颜色。 | Code |
| FR-VIS-013 | P1 | 缺少有效图/配色时用中性默认色。 | Code |
| FR-VIS-014 | P0 | 随图像与文字调整布局。 | Code |
| FR-VIS-015 | P0 | 保持文字对比及可读性。 | Partial |
| FR-VIS-016 | P0 | 自适应 Shooting Tips Cards。 | Code |
| FR-VIS-017 | P0 | PDF/PPTX 共用布局测量依据。 | Code |
| FR-VIS-018 | P0 | 无法完整清晰呈现则 Overflow Protection。 | Code |

### 1.9 Edit Design & Brand Customization｜设计编辑与品牌化

| ID | Priority | Requirement | Implementation |
| --- | --- | --- | --- |
| FR-DSN-001 | P1 | Visual Preview 提供 Edit Design。 | Code |
| FR-DSN-002 | P1 | 用户调整 Color Palette。 | Code |
| FR-DSN-003 | P1 | 支持一至三个手动颜色。 | Code |
| FR-DSN-004 | P1 | 支持 Color Picker。 | Code |
| FR-DSN-005 | P1 | 支持 HEX 输入。 | Code |
| FR-DSN-006 | P1 | 添加、修改、删除颜色。 | Code |
| FR-DSN-007 | P1 | 提供 Reset to Auto。 | Code |
| FR-DSN-008 | P1 | Reset 根据当前图重新自动配色。 | Code |
| FR-DSN-009 | P1 | 更换图时保留手动配色。 | Code |
| FR-DSN-010 | P2 | 支持 Background Softness Adjustment。 | Code |
| FR-DSN-011 | P1 | 设计自动保存至当前 Brief。 | Code |
| FR-DSN-012 | P1 | 设计更新 Live PDF Preview。 | Code |
| FR-DSN-013 | P1 | 支持上传 Logo。 | Code |
| FR-DSN-014 | P1 | 支持替换 Logo。 | Code |
| FR-DSN-015 | P1 | 支持删除 Logo。 | Code |
| FR-DSN-016 | P1 | Logo 支持 PNG、JPEG、WebP。 | Code |
| FR-DSN-017 | P1 | Logo 保持比例及颜色。 | Code |
| FR-DSN-018 | P1 | Logo 不参与自动配色。 | Code |
| FR-DSN-019 | P1 | Logo 在 PDF/PPTX 有效展示。 | Code |
| FR-DSN-020 | P1 | 设计设置独立保存。 | Code |

### 1.10 Product Image Handling｜产品图片处理

| ID | Priority | Requirement | Implementation |
| --- | --- | --- | --- |
| FR-IMG-001 | P0 | Product Image 可选。 | Code |
| FR-IMG-002 | P0 | 保留原始 Aspect Ratio。 | Code |
| FR-IMG-003 | P0 | 按产品文字区域与空间调整尺寸。 | Code |
| FR-IMG-004 | P0 | 保留原有透明背景。 | Code |
| FR-IMG-005 | P0 | 布局计算可裁掉透明边缘。 | Code |
| FR-IMG-006 | P0 | 不破坏原始图片。 | Code |
| FR-IMG-007 | P0 | 不影响文字时允许有限 Decorative Overlap。 | Code |
| FR-IMG-008 | P0 | 无法安全重叠则使用适合内容区域的布局。 | Code |
| FR-IMG-009 | P0 | 缺图时调整产品信息区域。 | Code |
| FR-IMG-010 | P0 | 缺失资源提供替换或删除。 | Code |

### 1.11 Visual Preview｜视觉预览

| ID | Priority | Requirement | Implementation |
| --- | --- | --- | --- |
| FR-PRV-001 | P0 | 展示实际生成 PDF。 | Code |
| FR-PRV-002 | P0 | 使用最新保存 Product Input。 | Code |
| FR-PRV-003 | P0 | 使用最新 Hooks 与 Pairs。 | Code |
| FR-PRV-004 | P0 | 使用有效 Tips 和 Hashtags。 | Code |
| FR-PRV-005 | P0 | 使用当前产品图、Logo。 | Partial |
| FR-PRV-006 | P0 | 使用最新 Design Settings。 | Code |
| FR-PRV-007 | P2 | 支持 Fit Page。 | Code |
| FR-PRV-008 | P2 | 支持 Fit Width。 | Code |
| FR-PRV-009 | P2 | 支持 Zoom。 | Code |
| FR-PRV-010 | P2 | 支持 Pan 和必要 Viewer Scrolling。 | Code |
| FR-PRV-011 | P0 | PDF Text 可选择。 | Code |
| FR-PRV-012 | P0 | 有效链接可交互。 | Code |
| FR-PRV-013 | P0 | 支持 Return to Editor。 | Code |
| FR-PRV-014 | P0 | 设计变更后重新渲染。 | Code |
| FR-PRV-015 | P0 | 更新期间保留上一次有效 PDF。 | Code |
| FR-PRV-016 | P0 | Preview Failure 提供 Retry。 | Code |
| FR-PRV-017 | P0 | 忽略失效渲染结果。 | Code |
| FR-PRV-018 | P0 | 最新内容未成功渲染时禁用下载。 | Partial |

### 1.12 PDF Export｜PDF 导出

| ID | Priority | Requirement | Implementation |
| --- | --- | --- | --- |
| FR-PDF-001 | P0 | 支持 PDF 导出。 | Code |
| FR-PDF-002 | P0 | 单页 Portrait 9:16。 | Code |
| FR-PDF-003 | P0 | 页面 540 × 960 points。 | Code |
| FR-PDF-004 | P0 | 下载当前有效 Preview 对应 PDF Bytes。 | Code |
| FR-PDF-005 | P0 | 使用 Native Text。 | Code |
| FR-PDF-006 | P0 | 文字可选择、复制、搜索。 | Code |
| FR-PDF-007 | P0 | 保留 Reference Video Links。 | Code |
| FR-PDF-008 | P0 | 展示有效产品图及 Logo。 | Partial |
| FR-PDF-009 | P0 | 使用当前保存设计。 | Code |
| FR-PDF-010 | P0 | 隐藏空可选 Sections。 | Code |
| FR-PDF-011 | P0 | 导出前 Layout Readiness Validation。 | Code |
| FR-PDF-012 | P0 | Overflow 阻止导出。 | Code |
| FR-PDF-013 | P0 | 错误提供内容调整方向。 | Code |
| FR-PDF-014 | P0 | 防止并发导出。 | Code |
| FR-PDF-015 | P0 | 忽略失效导出结果。 | Code |
| FR-PDF-016 | P0 | 导出失败不修改保存 Brief。 | Code |

### 1.13 Editable PPTX Export｜可编辑 PPTX 导出

| ID | Priority | Requirement | Implementation |
| --- | --- | --- | --- |
| FR-PPT-001 | P1 | 支持 Editable PPTX。 | Code |
| FR-PPT-002 | P1 | 单 Slide Portrait 9:16。 | Code |
| FR-PPT-003 | P1 | 复用 PDF 布局测量依据。 | Code |
| FR-PPT-004 | P1 | 尽可能保持 Line Breaks 和 Palette。 | Partial |
| FR-PPT-005 | P1 | 主要文字为独立 Editable Text Boxes。 | Code |
| FR-PPT-006 | P1 | Product Image 独立调整。 | Code |
| FR-PPT-007 | P1 | Logo 独立调整。 | Code |
| FR-PPT-008 | P1 | 纯色背景及相关图形为 Native Shapes。 | Code |
| FR-PPT-009 | P1 | 渐变及部分图标为可移动 Raster Elements。 | Code |
| FR-PPT-010 | P1 | 保留 Hyperlinks。 | Code |
| FR-PPT-011 | P1 | 使用最新有效 Saved Content、Design。 | Partial |
| FR-PPT-012 | P1 | 导出前 Layout Readiness Validation。 | Code |
| FR-PPT-013 | P1 | Overflow 阻止导出。 | Code |
| FR-PPT-014 | P1 | 支持手动导入 Canva。 | Pending |
| FR-PPT-015 | P1 | 失败不修改 Brief。 | Code |

### 1.14 Layout Overflow & Export Protection｜布局溢出与导出保护

| ID | Priority | Requirement | Implementation |
| --- | --- | --- | --- |
| FR-OVF-001 | P0 | 测量内容需要的空间。 | Code |
| FR-OVF-002 | P0 | 优先调整 Spacing。 | Code |
| FR-OVF-003 | P0 | 必要时在允许范围内调整 Body Text。 | Code |
| FR-OVF-004 | P0 | Body Text 不低于 12.5 pt。 | Code |
| FR-OVF-005 | P0 | 无法完整清晰呈现时识别 Overflow。 | Code |
| FR-OVF-006 | P0 | 阻止 PDF Export。 | Code |
| FR-OVF-007 | P1 | 阻止 PPTX Export。 | Code |
| FR-OVF-008 | P0 | 提示需调整的内容。 | Code |
| FR-OVF-009 | P0 | 支持返回 Editor。 | Code |
| FR-OVF-010 | P0 | 不静默截断、删除、重写保存内容。 | Code |
| FR-OVF-011 | P0 | 不通过重叠隐藏 Layout Failure。 | Code |
| FR-OVF-012 | P0 | 修改后重新验证布局。 | Code |

### 1.15 Loading, Error & Recovery｜加载、异常与恢复

| ID | Priority | Requirement | Implementation |
| --- | --- | --- | --- |
| FR-ERR-001 | P0 | Initial Generation 展示 Loading。 | Code |
| FR-ERR-002 | P0 | Regeneration 展示请求状态。 | Code |
| FR-ERR-003 | P0 | Preview Rendering 展示更新状态。 | Code |
| FR-ERR-004 | P0 | Export 展示处理状态。 | Code |
| FR-ERR-005 | P0 | 防止重复请求。 | Code |
| FR-ERR-006 | P0 | Generation Failure 提供可执行提示。 | Code |
| FR-ERR-007 | P0 | Regeneration Failure 保留有效内容。 | Code |
| FR-ERR-008 | P0 | Invalid Response 不覆盖提交内容。 | Code |
| FR-ERR-009 | P0 | Timeout 不破坏保存 Brief。 | Code |
| FR-ERR-010 | P0 | Preview Failure 保留有效 Preview。 | Code |
| FR-ERR-011 | P0 | Export Failure 不修改内容或设计。 | Code |
| FR-ERR-012 | P0 | Storage Failure 提供恢复提示。 | Code |
| FR-ERR-013 | P0 | Missing Assets 提供恢复、替换或删除。 | Partial |
| FR-ERR-014 | P0 | 冲突标签页暂停不安全写入。 | Code |
| FR-ERR-015 | P0 | 适用场景下支持手动 Retry。 | Code |
| FR-ERR-016 | P0 | 忽略与当前 Brief 或状态不一致的异步响应。 | Code |
| FR-ERR-017 | P0 | 一个 Brief 失败不影响其他记录。 | Partial |

## 2. Detailed User Flow & Interaction Rules

<details>
<summary>Supporting Jobs · JTBD-01–07</summary>

| ID | Author job |
| --- | --- |
| JTBD-01 | When preparing product content, I want to translate product features into creator-friendly messaging so that creators can understand and communicate product benefits. |
| JTBD-02 | When developing short-form video ideas, I want to explore different Hooks so that I can identify suitable opening angles. |
| JTBD-03 | When reviewing generated content, I want to edit or regenerate individual items so that I can improve weak content without losing useful existing work. |
| JTBD-04 | When communicating campaign requirements, I want to include specific Shooting Tips and Reference Videos so that creators understand what to demonstrate or film. |
| JTBD-05 | When preparing the final deliverable, I want the content to be automatically organized into a readable visual brief so that I can reduce manual formatting work. |
| JTBD-06 | When further customization is required, I want to export an editable file so that I can continue working in familiar design tools. |
| JTBD-07 | When revising or reusing previous work, I want to reopen and duplicate saved briefs so that I do not need to start from scratch. |

</details>

| 步骤 | 操作与状态转换 | 异常或返回 |
|---|---|---|
| 进入 | Create New 创建独立表单，首次有意义输入才建记录。Continue 按最后修改恢复有效 Stage | 无记录隐藏 Continue。My Briefs 支持打开、复制及确认删除 |
| 输入 | Name、Description 去空白，至少一个有效卖点。可选品牌、图、价格、颜色、尺寸、Hashtags、拍摄卡片。保留旧 Variants，Must Mention 退出主流程 | 当前短描述启发式为词数加汉字数的一半小于 10，仅触发 Add Details / Generate Anyway，不能作为语言或事实校验 |
| 生成 | 显式 Generate 后检查 Context。相同则复用已提交稿，改变后显式请求，完整校验通过才替换 | 返回页面不自动请求。失败保留旧稿，允许手动 Retry |
| 编辑 | Saved Content 是提交版本。Draft Edit 仅在编辑器，Save 提交，Cancel 还原。编辑中的目标需先保存或取消修改 | 离开前保护未保存修改。保存失败说明当前会话与持久化版本的差异 |
| 单项替换 | 选择 Hook 或整个 Pair，发送已保存上下文。Generated Alternative 仅供比较，Use New 保留原 ID，Keep Current 或关闭保留旧值 | 请求期间禁重复操作。切换记录或上下文变化后丢弃旧结果 |
| 人工指导 | Brand Marketing 与 Video Production Team 在工具外协商，作者在 Input 或 Editor 录入。允许仅文字、仅 URL 或两者兼有。Editor 独立 Save / Cancel | 仅检查 HTTP(S) 格式，不自动访问视频。空卡不输出。旧 Reference Videos 恢复为卡片 |
| 设计与预览 | 已提交稿生成实际 PDF。卡片按空间排一至三列。手动色随换图保留。Softness 40–90，默认 65，步长 5，Reset 保留 Softness | 旧预览可供查看，最新渲染成功前禁下载。缺失已引用资源须恢复、替换或移除 |
| 交付 | PDF 使用预览字节、Gelasio / Inter 和链接注释。PPTX 复用测量结果，Georgia / Arial 未嵌入，允许手动导入 Canva | 字体替换可能引起重排。溢出先调间距再缩正文，最低 12.5 pt。仍不适配则返回编辑，不自动扩页 |
| 恢复 | LocalStorage 保存结构化记录，IndexedDB 保存资产。旧单稿迁移保留 IDs、内容和引用。副本更改显示名，保留产品名 | Web Locks 与 Revision Checks 控制写入。冲突暂停并提示 Reload，不自动合并。清除浏览器数据可丢失记录，导出文件不能完整恢复工作区 |

## 3. Acceptance Criteria

以下为目标验收用例。执行时记录版本、环境、输入、实际结果、证据及失败原因。已知缺口也须按相同标准复测。

| Trace | Given | When | Then |
|---|---|---|---|
| FR-INP-011–015 | 必填空白或卖点仅含分隔符 | Generate | 定位错误且不请求。改为有效短描述后可补充或确认继续 |
| NFR-COM-006 / DEC-P06 | 输入、编辑或模型候选出现非英语正文 | 提交、接受或导出 | 提示修正，保留原稿，不把不合规正文作为英文交付。专名判定及实现待定 |
| FR-NAV-007 / FR-EDT-011 | Hook、Pair 或 Tips 已改未存 | Back、Preview、切换 Brief 或退出 | 保护修改或明确确认放弃，取消后仍可继续编辑，临时值不进入导出 |
| FR-GEN-015–019 | 已有有效稿 | 同 Context 返回，随后改变 Context 并生成，响应缺项或超时 | 首次复用，后次保留有效稿并允许 Retry，不提交残缺结果 |
| FR-REG-007–017 | 已选定目标且其他内容已保存 | 收到错误 ID、选择 Keep Current 或接受合法候选 | 错误响应拒绝，拒绝时原稿不动，接受时仅目标值改变且 ID 不变 |
| FR-WS-024 / FR-ERR-016 | A 正在生成或导出 | 切到 B 后 A 才完成 | 不覆盖 B 或触发过期下载 |
| FR-SHT-012–020 | 空卡、旧链接及无效 URL 共存 | 保存并修正后导出 | 错误可定位，空卡隐藏，旧链接不丢失，分别检查 PDF 注释与 PPTX Hyperlink |
| FR-WS-008 / FR-NAV-002 | A 比 B 更新 | 仅打开 B，再实质修改 B | 首次仍优先 A，修改成功后优先 B |
| FR-WS-015 | 原件与副本共用图片 | 删除原件并刷新 | 确认后仅移除原件，副本仍能加载图片 |
| FR-ERR-014 / NFR-REL-011 | 另一标签已更新，或配额耗尽 | 旧页写入或保存失败 | 不覆盖有效版本，分别提供 Reload 或释放空间后 Retry Save |
| FR-ERR-017 | 一条记录损坏，其他有效 | 恢复 Workspace | 保留损坏原始数据，其他有效记录仍可访问 |
| NFR-REL-012 / FR-PRV-018 | 已引用的产品图或 Logo 丢失 | 发起预览或下载 | 指明缺失资产，两个下载入口均不可用，恢复或主动移除后重新校验。主动无图可正常交付 |
| FR-OVF-004–012 / NFR-COM-007 | 内容过长或字形不支持 | 生成交付版 | 给出可操作错误，不截断或静默改写，修正后重新测量 |
| FR-PDF-004 / FR-PPT-005 | 最新预览成功 | 分别导出 | PDF 与预览同源且文字可复制。PPTX 单页，主要文字可编辑，图与 Logo 可单独移动 |
| AIR-INT-001 / AIR-GRD-001 | 真实服务收到仅含 lightweight 的鞋类资料 | 初次生成及单项再生成 | 可用轻量作为文案切入点，不能承诺减轻疲劳。核对真实调用证据、来源与人工选择记录 |

## 4. AI Product Requirements

场景固定为英文 TikTok、单产品、15–30 秒创意方向，不保证实际口播时长。用户提供 Name、Description、Key Selling Points 及可选品牌、价格、颜色、尺寸。卖点为主，描述补充事实。Brand Marketing 与 Video Production Team 共同制定拍摄方案、编写 Shooting Tips 并选取 Reference Videos。AI 不独立生成 Shooting Tips、拍摄方案或 Reference Videos。图片只用于设计，Hashtags、拍摄要求、链接与品牌资产不由模型补写。

首次输出 3 Hooks（每条 ≤240 characters）与 3 Pairs（Title ≤100，Talking Point ≤650）。角度可采用痛点、好奇或生活场景。单项请求带目标类型、ID、当前值和已保存集合，返回一个候选。提案不得自动生效。

**Strict Factual Grounding + Creative Flexibility** · AI 可调整 Hooks 和 Talking Points 的措辞、叙述与切入角度。产品事实必须可追溯。输入不足或矛盾时不编造确定结论。澄清、拒绝或降级策略 Pending Decision。

| ID | AI Objective | Intent |
| --- | --- | --- |
| AIG-01 | Context Understanding | 理解产品信息和卖点。 |
| AIG-02 | Content Transformation | 将产品特点转化为 Creator 表达。 |
| AIG-03 | Creative Variation | 产生有差异的 Hook Angles。 |
| AIG-04 | Structured Generation | 遵循固定输出结构。 |
| AIG-05 | Actionable Guidance | 提供可理解、可执行的 Talking Points。 |
| AIG-06 | Context-aware Regeneration | 根据产品和已有内容生成替代建议。 |
| AIG-07 | Factual Consistency | 与用户提供的产品事实保持一致。 |

### 4.1 Hooks

| ID | Requirement |
| --- | --- |
| AIR-HK-001 | 每次初始生成返回三个 Hooks。 |
| AIR-HK-002 | 与当前产品及卖点相关。 |
| AIR-HK-003 | 尽可能具有不同表达角度。 |
| AIR-HK-004 | 适合短视频开头口语表达。 |
| AIR-HK-005 | 不得虚构事实或用户体验。 |
| AIR-HK-006 | 符合 Character Limit。 |
| AIR-HK-007 | 作为建议，不是必须逐字执行的脚本。 |

### 4.2 Selling & Talking Points

| ID | Requirement |
| --- | --- |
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

### 4.3 Regeneration

| ID | Requirement |
| --- | --- |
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

### 4.4 Grounding

| ID | Requirement |
| --- | --- |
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

### 4.5 Guardrails

| ID | Requirement |
| --- | --- |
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

### 4.6 Real LLM Integration

| ID | Requirement |
| --- | --- |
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

## 5. Non-functional Requirements

适用于主流程和已启用的可选功能。生产性能、完整兼容矩阵及正式无障碍标准待定。

### 5.1 Reliability & Data Integrity

| ID | Requirement |
| --- | --- |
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

### 5.2 Performance

| ID | Requirement |
| --- | --- |
| NFR-PER-001 | Product Input、Editor 应及时响应。 |
| NFR-PER-002 | Initial Generation 显示 Loading Feedback。 |
| NFR-PER-003 | Regeneration 显示处理状态。 |
| NFR-PER-004 | Preview Rendering 提供更新反馈。 |
| NFR-PER-005 | 耗时操作提供适当恢复。 |
| NFR-PER-006 | 大图及文件生成避免不必要资源占用。 |
| NFR-PER-007 | 避免重复 Generation Requests。 |

### 5.3 Usability

| ID | Requirement |
| --- | --- |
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

### 5.4 Compatibility

| ID | Requirement |
| --- | --- |
| NFR-COM-001 | 支持现代浏览器。 |
| NFR-COM-002 | PDF 兼容标准 Readers。 |
| NFR-COM-003 | PPTX 支持兼容软件编辑。 |
| NFR-COM-004 | 尽可能保持 Canva Import Compatibility。 |
| NFR-COM-005 | 不支持安全写入环境避免不安全写入。 |
| NFR-COM-006 | English-only 覆盖用户输入、AI 生成、内容编辑、PDF 与 PPTX 导出。 |
| NFR-COM-007 | Unsupported Glyphs 产生可恢复错误，不静默改原文。 |

### 5.5 Accessibility

| ID | Requirement |
| --- | --- |
| NFR-ACC-001 | 合理 Visual Contrast。 |
| NFR-ACC-002 | 清晰 Form Labels。 |
| NFR-ACC-003 | 可识别的 Validation Feedback。 |
| NFR-ACC-004 | 明确 Interactive Control States。 |
| NFR-ACC-005 | 适用场景支持 Keyboard Interaction。 |
| NFR-ACC-006 | Creator PDF 优先保证可读性。 |
| NFR-ACC-007 | 不得过度缩小字或隐藏内容强制导出。 |

### 5.6 Security & Privacy

| ID | Requirement |
| --- | --- |
| NFR-SEC-001 | 避免不必要的外部数据传输。 |
| NFR-SEC-002 | 未来 LLM Credentials 必须 Server-side。 |
| NFR-SEC-003 | Secrets 不进入 Frontend Bundles。 |
| NFR-SEC-004 | Secrets 不提交 Public Repositories。 |
| NFR-SEC-005 | Production API 有适当 Request Validation。 |
| NFR-SEC-006 | Production API 有适当 Abuse Protection。 |
| NFR-SEC-007 | 用户理解 Local Storage 限制。 |

### 5.7 Maintainability

| ID | Requirement |
| --- | --- |
| NFR-MNT-001 | State、Generation Services、Export Logic 职责分离。 |
| NFR-MNT-002 | Initial/Regeneration 使用一致 Shared Contracts。 |
| NFR-MNT-003 | 尽可能复用 PDF/PPTX Layout Calculations。 |
| NFR-MNT-004 | 核心流程保留 Regression Tests。 |
| NFR-MNT-005 | 保留 Version Control Checkpoints。 |
| NFR-MNT-006 | 文档与实现、重要决策一致。 |

## 6. Implementation Status & Verification Status

依据上一轮静态 Implementation Verification（Git HEAD 160142b）。§1 记录各 FR 的实现范围。P0 Real AI 仍未实现，Mock 路径上的 Code 仅指客户端、接口或控制逻辑。优先级与完成度独立。

| 维度 | 当前结论 | 升级证据 |
|---|---|---|
| Code Implemented | 仅在下列源码范围内有静态证据，部分场景有缺口 | 关联实现版本、需求及例外 |
| Runtime Verified | Pending。已有 tests 和历史 QA 线索，本轮未运行 | 可复现的测试记录、产物和目标环境 |
| User Validated | Pending。无正式用户验证结果 | 目标团队真实任务与 Creator 阅读证据 |

| Trace / Area | 静态核查结论 | Code Evidence · 仓库相对路径 |
|---|---|---|
| NAV / INP / EDT / SHT | 输入校验、Save / Cancel、人工卡片与旧链接恢复有实现，内部导航保护不全 | src/screens/ProductInput.tsx、src/screens/ContentEditor.tsx、src/features/brief/EditableUnit.tsx、src/features/brief/shootingTips.ts |
| GEN / REG / AIR-HK、SP、RG、GR | HTTP POST /api/brief 和 /api/regenerate 调用确定性模板。结构、数量、长度、目标及规范化文本去重有代码。角度、语义关联和实际改进仅部分支持 | server/index.ts、server/api.ts、server/mockService.ts、shared/aiContracts.ts、src/app/App.tsx |
| AIR-GRD / AIR-INT-001–010 | 仅关键词与保守模板。001–002、010 未实现。003–006、009 有 Mock 基础。007 比较 UI 已实现。008 有 128 KB 请求体限制与格式检查，缺访问保护及限流。响应仅接受 mock | server/mockService.ts、shared/aiContracts.ts、src/features/brief/generationClient.ts、src/features/brief/ItemComparison.tsx |
| WS / ERR / NFR-REL | 复制、删除确认、迁移、保存锁、Revision、超时与手动重试有实现。异常隔离和资产保护见 §7 | src/app/WorkspaceApp.tsx、src/features/brief/workspace.ts、src/features/brief/storage.ts、src/features/brief/requestCoordinator.ts |
| VIS / IMG / DSN / OVF | 自动配色、透明边裁切、适配、手动设计、共享溢出检查有实现，移动阅读效果待测 | src/features/pdf/layout.ts、productImage.ts、DesignPanel.tsx、palette.ts（同目录） |
| PRV / PDF / PPT / NFR-COM | 实际 PDF 预览、原生文字、PPTX 独立对象与导出锁有实现。外部阅读器、字体重排及 Canva 当前版本未验证 | src/screens/VisualPreview.tsx、src/components/PdfViewer.tsx、src/features/pdf/exportBrief.ts、src/features/pptx/exportBrief.ts |
| NFR-PER / USA / ACC | 有 Loading、缓存、键盘及对话框处理。性能、易用性、可访问性效果待测 | src/features/pdf/productAppearance.ts、src/components/useDialogAccessibility.ts、src/features/pdf/usePdfNavigation.ts |
| NFR-SEC / MNT | 本地存储有告知，共享协议及回归测试存在。生产密钥管理、防滥用和部署未验收 | src/screens/MyBriefs.tsx、server/api.ts、tests/contracts.test.ts、tests/browser/ |

## 7. Known Issues

| ID / Trace | 已知实现差异与影响 | 关闭条件 |
|---|---|---|
| KI-01 · FR-NAV-007 | WorkspaceApp 检查未保存编辑，ContentEditor 内部 Back / Preview 可绕过，可能丢失修改 | 所有离开入口通过 §3 导航用例 |
| KI-02 · NFR-REL-012、FR-PRV-005/018、FR-PDF-008、FR-PPT-011、FR-ERR-013 | VisualPreview 的 failure 检查缺失 Logo，未同等检查产品图。usePdfArtifact 可继续无图渲染 | 验证主动无图与引用丢失的差异，双格式均保护 |
| KI-03 · NFR-COM-006 | server/mockService.ts 的 chinese() 可以输出中文。输入和编辑没有完整英文限制，nativeFonts.ts 按字形报错。属于 Implementation Discrepancy | 全链路 English-only 回归通过，保留原文纠正路径 |
| KI-04 · FR-ERR-017、NFR-REL-007 | workspace.ts 的 parseWorkspace 遇损坏记录可中断整体恢复，其他记录可能暂时无法访问 | 混合损坏和正常记录可隔离恢复，无静默覆盖 |

上述缺口均需修复或明确记录复测结论。FR-WS-008 已按 PD-07 对齐 Last Edited，移出缺陷清单。真实服务缺失属于待开发范围。外部兼容性属于待验证事项。

## 8. AI Evaluation Framework

**Basic AI Evaluation · 待执行**。Mock 只做结构与状态回归。真实模型需单独记录模型版本、提示版本、原始英文事实、初始与再生成结果、人工修改、评审依据和失败样例。不得用 Mock 代替 Provider 证据。

| 样本或环节 | 检查方法 | 需记录的结果 |
|---|---|---|
| 标准、多卖点、单卖点、技术产品 | 两条真实调用路径执行 Contract Tests，检查数量、长度、目标、重复和英语合规 | 合规响应数 / 总请求数，另报超时、重试和拒绝 |
| 数字、价格、技术名称、夸张或矛盾描述 | 将可核实声明逐条映射至输入，区分有依据、创意建议、无依据推断与虚构 | 无依据声明数 / 可核实声明总数，单列严重事实错误及原文 |
| Hook 与 Pair | 隐去来源，对比 ChatGPT 基线，检查相关性、角度差异、自然度和拍摄可执行性 | 逐项评语、偏好及分歧。与人工修订后的最终稿分开统计 |
| Regeneration | 盲比 Current / Alternative，检查事实、新意、其他单元未变及接受前后差异 | 改善、持平、退化及修订时间。接受率只作辅助 |
| 故障和运行成本 | 模拟无效结构、超时、错误目标，检查保存状态。真实请求记录时延、用量和成本 | 失败恢复记录、每份审核完成稿的累计消耗 |

无有效分母标记不可计算。虚构事实违反 PD-05，记录、复核、修正并复测。模型、Prompt、Grounding 技术、评审量表、样本规模、量化阈值和异常处置细则均为 Pending Decision。

**拟议的 AI MVP Release Blocker** · 若确认 AI 严重虚构产品事实（如捏造认证、规格或性能数据），建议暂停发布，直至修正并复测通过。PD-05 的技术实现和验收阈值仍为 Pending Decision。

**Release evidence** · Real AI Integration 需首次与单项真实请求证据。Basic AI Evaluation 需上述样本、结果及评审结论。核心流程验收需英文输入到审核后 PDF 的完整记录、P0 异常恢复与已知问题复测。三项均待完成。公开部署另核查服务端凭证、接口滥用、隐私、监控和目标环境。

<a id="validation"></a>

## 9. Risk Register & Validation Plan

### 9.1 Red Team · 按验证顺序

风险等级为审查判断。以下均是待验证假设，调整条件用于触发复审，不自动更改 PD-03。

| 风险 / 关联 | 低成本验证及证据 | 何时调整 |
|---|---|---|
| Critical · 瓶颈判断 RSK-P01 | 观察真实任务，拆分资料、生成、选片、搬运、排版和审批耗时 | 可消除工时上限仍低于有意义收益时重审定位 |
| Critical · 替代方案 RSK-P03 | 收集现用 Prompt、历史手卡及品牌模板，执行下方 A/B/C 对照 | 相比优化模板无净收益且迁移更费力时重审差异化 |
| High · 团队交接 RSK-P02 | 跟踪一轮跨部门审改，记录谁输入、谁批、谁重录及后续主动复用 | 文件交接持续造成版本冲突或重复录入时重审场景 |
| High · P0 净价值 RSK-P04 | 对同类改稿比较手改与再生成，计入等待和比较 | 更慢且无质量或控制收益时复审投入，保留当前 P0 |
| Critical · 事实及创意 RSK-A01 | 按 §8 运行英文稀疏及矛盾样本 | 严重产品事实虚构按 §8 拟议阻断条件处理。纠错抵消收益时复核放行依据 |
| High · 单页适配 RSK-U02 | 用历史稿回放，记录首次导出、溢出、删减必需内容及 Canva 返工 | 典型任务依赖删减或重复排版时重审布局 |
| Critical · 测量偏差 RSK-P03 | 同条件交叉测试并盲评最终质量，核对所有参与角色工时 | 质量下降、漏项或工作转移时不认定成功 |

### 9.2 Baseline-first · 对照协议

A 为真实现有流程，B 为成熟 Prompt + Canva 模板，C 为本工具。先观察 A，收集 B 和历史手卡。Mock 阶段用相同已审文案隔离测布局，真实模型接入后才开展全流程比较。控制资料完整度、产品复杂度、品牌要求和交付标准，轮换任务顺序。允许正常选片、团队审稿及外部返工。

Creator-ready 指作者审核通过、必需信息齐备、事实与来源一致，文件可打开且链接可用。Creator 在手机上复述卖点、指出必拍镜头并找到参考链接。按组记录从取得资料到合格交付的总历时、各角色主动工时、切换次数、排版时间和返工。失败任务保留在完成率分母，另报原因。分别计算 A−C、B−C 的耗时差及相对各基线的比例。先测基线，再设最低有效改善和质量容差，正式对照前固定口径。当前无收益结论。

<details>
<summary>原始假设 H01–H07 · 尚未验证</summary>

| ID | Hypothesis | Test | Status |
| --- | --- | --- | --- |
| H01 | AI-assisted Generation 减少 Creator Brief Production Time。 | 比较现有与产品 Workflow 完成时间。 | Unvalidated |
| H02 | Structured Hooks 和 Talking Points 改善 Messaging Consistency。 | 独立审核不同用户／产品的 Brief。 | Unvalidated |
| H03 | Individual Regeneration 降低不必要的修改成本。 | 观察编辑、采纳及内容保留。 | Unvalidated |
| H04 | Automated Visual Formatting 减少人工设计工作。 | 对比 Canva-based Workflow 的设计投入。 | Unvalidated |
| H05 | Editable PPTX 提高实际使用灵活性。 | 观察兼容工具中进一步编辑。 | Unvalidated |
| H06 | Structured Shooting Tips 改善品牌与 Creator 沟通。 | 作者及 Creator 反馈。 | Unvalidated |
| H07 | Local Brief Management 支持重复产品工作流。 | 观察打开、复制及修改。 | Unvalidated |

H01 以已使用 AI 的流程为对照，整体差异不能单独归因于生成能力。

</details>

### 9.3 Supporting Metrics · 沿用定义，尚无实测值

| ID | Metric | Definition |
| --- | --- | --- |
| MET-WF-001 | Task Completion Rate | 成功完成指定任务的用户比例。 |
| MET-WF-002 | Time to First Brief | 从开始 Product Input 至首次有效导出的时间。 |
| MET-WF-003 | Number of Tools Used | 同一任务使用工具数，衡量 Fragmentation。 |
| MET-WF-004 | Revision Count | 最终交付前的修改次数。 |
| MET-WF-005 | Manual Design Effort | 人工视觉排版及布局调整投入。 |
| MET-WF-006 | Content Correction Effort | 修正生成内容所需操作及时间。 |
| MET-CNT-001 | First-pass Content Acceptance Rate | 初始生成内容无需修改即被接受的单元比例。 |
| MET-CNT-002 | Manual Editing Rate | 被手动修改的生成单元比例。 |
| MET-CNT-003 | Regeneration Rate | 单项再生成请求频率。 |
| MET-CNT-004 | Regeneration Acceptance Rate | 被接受的替代建议占比。 |
| MET-CNT-005 | Messaging Consistency | 不同 Brief 中核心产品信息表达一致性。 |
| MET-CNT-006 | Content Preservation | 局部修改时其他已确认内容是否保持不变。 |
| MET-TEC-001 | Export Success Rate | 有效文件生成请求占比。 |
| MET-TEC-002 | Generation Success Rate | 有效结构化生成请求占比。 |
| MET-TEC-003 | Regeneration Success Rate | 有效替代内容请求占比。 |
| MET-TEC-004 | Structured Output Validity Rate | 满足 Contract 的响应比例。 |
| MET-CRT-001 | Creator Brief Clarity | 产品信息和要求的清晰度。 |
| MET-CRT-002 | Hook Usefulness | Hook 的实用性评价。 |
| MET-CRT-003 | Selling Point Understanding | 核心卖点理解程度。 |
| MET-CRT-004 | Talking Point Actionability | 是否理解如何表达与展示。 |
| MET-CRT-005 | Shooting Tip Understanding | 是否识别拍摄要求与参考。 |
| MET-CRT-006 | Mobile Readability | 实际手机阅读体验。 |
| MET-CRT-007 | Clarification Requests | 因 Brief 不清楚导致额外沟通请求。 |
| MET-USR-001 | User Satisfaction | 整体流程满意度。 |
| MET-USR-002 | Repeat Brief Creation | 后续创建其他 Brief 的频率。 |
| MET-USR-003 | Existing Brief Reuse | 打开、复制、修改已有 Brief 的行为。 |

### 9.4 Risk Register · 风险与应对方向

| ID | Risk | Impact | Mitigation |
| --- | --- | --- | --- |
| RSK-P01 | Insufficient Problem Validation | 未解决最重要问题。 | User Interviews、Workflow Observation。 |
| RSK-P02 | Workflow fit of selected brand teams | 团队分工可能使作者难以独立完成。 | 验证频率和严重程度。 |
| RSK-P03 | Unvalidated Productivity Improvement | 不一定比既有流程高效。 | Comparative Workflow Evaluation。 |
| RSK-P04 | Limited Feature Value Evidence | 功能不一定为核心需求。 | Feature Value Validation、MVP Scope Review。 |
| RSK-P05 | Limited Creator-side Value | 效率提高但不一定改善理解。 | Creator Recipient Validation。 |
| RSK-P06 | Scope Expansion | 延迟核心价值验证。 | Feature Freeze、Scope Prioritization。 |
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
| RSK-U01 | Poor Mobile Readability | Creator 难以快速阅读。 | Mobile-first Layout、Typography、Creator Testing。 |
| RSK-U02 | Single-page Overflow | 内容过多无法导出。 | Adaptive Layout、Font Floor、Overflow。 |
| RSK-U03 | Inaccurate Automatic Color Selection | 与品牌不匹配。 | Manual Overrides、Reset to Auto。 |
| RSK-U04 | Export Compatibility Differences | 字体、排版有差异。 | Shared Layout、Compatibility Tests、PDF Reference。 |
| RSK-U05 | Limited Downstream Editability | 部分元素不可完整编辑。 | 明确 Native vs Raster。 |
| RSK-U06 | Excessive User Configuration | 操作复杂。 | Automatic Defaults、Optional Customization。 |
| RSK-T01 | Local Data Loss | 清除浏览器数据丢失 Brief。 | 明确限制、可导出交付文件（非完整备份）。 |
| RSK-T02 | Storage Quota Failure | 无法保存内容或图片。 | 保留最后有效记录、恢复。 |
| RSK-T03 | Concurrent Tab Conflict | 数据覆盖。 | Revision Checks、Web Locks、Reload。 |
| RSK-T04 | Missing Image Assets | 相关图无法恢复。 | Recovery、Replacement、Removal。 |
| RSK-T05 | Stale API Response | 旧请求覆盖新内容。 | State Validation、Stale Protection。 |
| RSK-T06 | Preview / Export Inconsistency | 文件与审核结果不符。 | Actual PDF Preview、Shared Layout。 |
| RSK-T07 | Browser Compatibility | 环境缺少必要能力。 | Environment Checks、Compatibility Testing。 |
| RSK-T08 | Regression Risk | 接入模型或改码破坏功能。 | Shared Contracts、Regression Tests、Version Control。 |
| RSK-S01 | API Credential Exposure | 未经授权使用凭证。 | Server-side Credential Management。 |
| RSK-S02 | Uncontrolled API Usage | 调用或成本不可控。 | Rate Limits、Access Protection、Cost Monitoring。 |
| RSK-S03 | External Data Processing | 产品信息可能被外部模型处理。 | Provider Policy Review、Privacy Disclosure。 |
| RSK-S04 | Insufficient Production Monitoring | 异常未及时发现。 | Production Monitoring、Error Tracking。 |
| RSK-S05 | Third-party Integration Dependency | 外部平台变化影响服务。 | 承诺前评估 Technical Feasibility。 |

## 10. Product Decision Log

| ID | 已确认决策 | 对 v1.0 的影响与原因 |
|---|---|---|
| PD-01 | Brand Strategy & Marketing Teams 制作手卡，Creator 接收，纯对接 BD 非主用户 | 收敛 DEC-P02，按制作职责验证效率 |
| PD-02 | Efficiency-first with Quality Guardrails | 现有 ChatGPT + Canva 已含 AI，关注切换、重复排版和人工成本，保持相当内容质量 |
| PD-03 | 执行 §1 优先级表 | 分开产品优先级与当前实现。基础预览 P0，高级控制 P2。跨模块条目按对应功能标注 |
| PD-04 | Real AI Integration、Basic AI Evaluation、核心流程验收均为正式 AI MVP 必要条件 | Mock 只能验证流程，不能证明真实 AI 达标 |
| PD-05 | Strict Factual Grounding + Creative Flexibility | AIR-GRD-001–010 允许创意措辞，禁止虚构事实。严重产品事实虚构为拟议的 AI MVP Release Blocker。技术实现与验收阈值为 Pending Decision |
| PD-06 | PDF Primary，Editable PPTX Secondary | 直接交付优先，Direct Canva Integration 延期，保留后续 API 可行性研究 |
| PD-07 | Last Edited | FR-WS-008 与 FR-NAV-002 按 modifiedAt 明确最近记录，消除打开与修改歧义 |
| PD-08 | Baseline-first | 实测后再确定量化目标，避免预设收益 |
| Language · DEC-P06 | English-only 全流程，多语言延期 | NFR-COM-006 从导出扩展到输入、生成、编辑和两种导出，中文 Mock 属偏差 |
| Human · DEC-A07/08 | 人工制定拍摄方案、编写指导并选片 | Brand Marketing 与 Video Production Team 共同制定拍摄方案、编写 Shooting Tips 并选取 Reference Videos。AI 不独立生成 Shooting Tips、拍摄方案或 Reference Videos。 |
| Verification · FR-WS-007 | 删除须确认 | 静态代码已找到 Dialog，移除待核对措辞。§7 其他缺口只修正状态，不降低验收标准 |

### 10.1 Pending Decisions

- AI · Provider、模型、结构化输出方式、事实核对和矛盾输入处理、超时及费用预算。
- 语言 · 英文正文中品牌专名、型号和链接的判定及提示方式。
- 验证 · 首批产品类别、参与者与样本量、最低有效时间改善、质量容差和 AI 量化验收阈值。
- 上线 · 目标运行环境、访问保护、数据披露与监控方案。

### 10.2 Legacy Decision Trace

下表保留 v1.0 决策索引及历史理由。解释冲突以上表为准。DEC-I08 将独立视频字段纳入拍摄卡片，仍支持人工链接。DEC-E05 指手动交接目标，不代表当前 Canva 已验收。

| ID | v1.0 Decision | Historical rationale |
| --- | --- | --- |
| DEC-P01 | Focus on TikTok Creator Briefs | 聚焦具体场景，控制范围。 |
| DEC-P02 | Target Brief Authors as Primary Users | 核心问题来源于品牌和运营团队制作流程。 |
| DEC-P03 | Treat Creators as Downstream Recipients | Creator 使用交付文件，不操作当前生产工具。 |
| DEC-P04 | Focus on 15–30 Second Short-form Video | 明确内容表达场景。 |
| DEC-P05 | One Product per Brief | 保持信息、上下文与交付结构清晰。 |
| DEC-P06 | English-language Export | 控制内容及导出兼容范围。 |
| DEC-P07 | Exclude Campaign Management | 聚焦制作而非完整营销平台。 |
| DEC-A01 | AI-assisted, Human-controlled Generation | 品牌保留事实、要求和最终控制。 |
| DEC-A02 | Structured Hooks and Talking Points | 转化为可用的内容方向。 |
| DEC-A03 | Generate Three Hooks | 提供多角度，控制规模。 |
| DEC-A04 | Generate Three Selling Point / Talking Point Pairs | 结构统一、控制复杂度。 |
| DEC-A05 | User-provided Selling Points | 品牌决定重点。 |
| DEC-A06 | User-authored Hashtags | 保留品牌及 Campaign 控制。 |
| DEC-A07 | User-authored Shooting Tips | 拍摄要求源于 Campaign Intent，不仅产品事实。 |
| DEC-A08 | Defer Automatic Reference Discovery | 避免未经验证的外部依赖。 |
| DEC-A09 | Content Direction Instead of Full Scripts | 保留 Creator 创意空间。 |
| DEC-I01 | Individual Regeneration | 局部更新保留其他有效内容。 |
| DEC-I02 | Regenerate Selling Point and Talking Point Together | 保持语义一致。 |
| DEC-I03 | Compare Before Replacing | 用户判断替代质量。 |
| DEC-I04 | Explicit Keep Current / Use New | 避免自动覆盖。 |
| DEC-I05 | Separate Saved and Unsaved Content | 防止临时编辑进入交付。 |
| DEC-I06 | Optional Product Image | 无完整视觉素材也能开始。 |
| DEC-I07 | Remove Must Mention from Active Input | 简化输入。 |
| DEC-I08 | Replace Reference Videos with Shooting Tips | 优先拍摄指导、保留可选链接。 |
| DEC-I09 | Navigation Without Automatic Regeneration | 返回页面保留已有工作。 |
| DEC-V01 | Mobile-first 9:16 Layout | 适合手机场景。 |
| DEC-V02 | Single-page Deliverable | 集中展示信息。 |
| DEC-V03 | Automatic Product-derived Color Palette | 减少重复配色。 |
| DEC-V04 | Optional Manual Design Customization | 兼顾自动化与品牌要求。 |
| DEC-V05 | Preserve Image Aspect Ratio | 防止变形。 |
| DEC-V06 | Adaptive Shooting Tips Layout | 适应实际内容。 |
| DEC-V07 | Optional Brand Logo | 支持品牌识别且不强制。 |
| DEC-V08 | Prioritize Readability over Forced Export | 不缩小到不可读或删除内容。 |
| DEC-V09 | Defer Automatic Background Removal | 控制技术复杂度。 |
| DEC-E01 | Actual PDF Preview | 减少预览与文件差异。 |
| DEC-E02 | Native-text PDF Export | 可选择、搜索、复制文字。 |
| DEC-E03 | Editable PPTX Export | 支持进一步编辑。 |
| DEC-E04 | Shared Layout Logic | 尽可能保持共同结构。 |
| DEC-E05 | Canva-compatible Handoff via PPTX | 借已有导出支撑下游流程。 |
| DEC-E06 | Defer Direct Canva Integration | 避免额外平台集成。 |
| DEC-E07 | PDF as Visual Reference | 外部 PPTX 渲染差异时保留审核版本。 |
| DEC-T01 | Mock-first Development | 模型接入前验证基本交互及流程。 |
| DEC-T02 | Shared Generation Contracts | 支持服务替换。 |
| DEC-T03 | Runtime Response Validation | 无效响应不进应用状态。 |
| DEC-T04 | Local-first Workspace | 不引入账户与云基础设施即可重复使用。 |
| DEC-T05 | Separate Brief Records and Image Assets | 本地管理与复用。 |
| DEC-T06 | Multi-brief Management | 创建、保存、复制及再次编辑。 |
| DEC-T07 | Server-side Real AI Integration | 保护凭证；实现 Pending。 |
| DEC-T08 | Feature Freeze Before Real AI Integration | 稳定流程后评估真实模型。 |
