---
title: 技能开发
description: 编写、导入和调试 SKILL.md，声明技能依赖并组织引用资料。
referenceTables: true
---

# 技能开发

## 创建 SKILL.md {#创建技能}

在独立目录中创建 UTF-8 文本文件 `SKILL.md`。文件头声明技能的适用场景，正文指定操作步骤和输出规则。

```text
meeting-actions/
└── SKILL.md
```

```markdown
---
name: meeting-actions
displayName: 会议待办
description: 用户要求从会议记录提取行动项、负责人或截止时间时使用
tags: [会议记录, 行动项]
---

1. 从用户提供的记录中提取已经明确的行动项。
2. 为每项列出事项、负责人和截止时间。
3. 原文缺少的负责人或截止时间填写「待确认」。
```

## 导入并调用 {#导入并调用}

1. 打开 **工具与扩展 → 技能 → 导入技能**，选择 `meeting-actions` 目录并确认已启用。
2. 在输入框选中「会议待办」，或输入 `$会议待办` 后跟空格和会议记录。`$meeting-actions` 也能调用同一技能。
3. 用一个缺失截止时间的记录检查输出是否标注「待确认」。更新时保留 `name`，重新导入技能目录。

## 文件头字段 {#文件头字段}

每个字段占一行。列表使用 `[第一项, 第二项]` 或逗号分隔写法。

| 字段 | 默认值 | 用法 |
| --- | --- | --- |
| `name` | 目录名 | 稳定标识。技能之间须唯一。 |
| `displayName` | `name` | 界面和 `$技能名` 使用的显示名称。 |
| `description` | `name` | 写用户提出什么目标时应读取本技能。 |
| `tags` | `[]` | 补充搜索关键词。 |
| `requiresPlugins` | `[]` | 所列插件 ID 均须启用。 |
| `requiresProviders` | `[]` | 所列插件提供方均须已装载。 |
| `requiresCapabilities` | `[]` | 所列工具或能力标识都须存在。 |
| `resourceKinds` | `[]` | 所列资源类型都须存在于当前运行环境。 |
| `platforms` | `[]` | 留空时适用所有平台，填写后须命中其中一项，例如 `windows`。 |
| `allowedTools` | `[]` | 读取技能时可一并披露的只读工具完整名。插件技能只能声明本插件的工具，工具权限照常检查。 |
| `alwaysLoad` | `false` | 将短说明设为自动入口。插件的入口在该插件参与当前任务后装入。 |
| `userVisible` | `true` | 设为 `false` 时从技能列表和手动选择中隐藏，Agent 仍可按需发现。 |

`SKILL.md` 上限为 128 KB。默认最多自动加载四份技能正文。正文写执行顺序、需要核对的事实和结果格式。

## 按需引用资料 {#按需引用资料}

将详细契约、领域规范或样例放到技能目录里的 `references/`。在正文中写明什么情况下读取哪个相对路径。

```text
meeting-actions/
├── SKILL.md
└── references/
    └── output-rules.md
```

例如正文写「需要导出会议待办时，先读取 `references/output-rules.md`」。Agent 可通过 `skills.reference` 读取技能目录内的文本文件。技能导入时保留这些相对路径。

随插件分发时，在清单文件的 [`skills` 参数](./plugin-manifest.md#清单字段)填写 `["./skills"]`，并把各个技能目录放在 `skills/` 下。插件技能随插件启停。
