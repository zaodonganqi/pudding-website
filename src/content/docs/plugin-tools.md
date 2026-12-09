---
title: 工具契约
description: 定义工具的输入输出、执行策略、分页、写入回执和无人值守条件。
referenceTables: true
---

# 工具契约

## 工具定义 {#工具定义}

MCP 服务通过 `tools/list` 返回定义。DLL 通过 `describe` 返回同样的工具字段。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `name` | 字符串 | 服务端稳定名称，例如 `asset.read`。Pudding 用 `plugin.<id>.asset.read` 注册，调用服务时使用原始名称。 |
| `title` | 字符串，可选 | 执行记录使用的显示名。MCP 也接受 `annotations.title`。 |
| `description` | 字符串 | 说明用途、输入来源和主要返回值，供工具检索。 |
| `inputSchema` | JSON Schema 对象 | 建议用对象参数，逐项声明类型、必填项、枚举、范围和额外字段限制。 |
| `outputSchema` | JSON Schema 对象，可选 | MCP 返回的 `structuredContent` 必须符合此契约。DLL 返回的 JSON 值直接按此契约校验。 |
| `execution` | 对象，可选，仅 DLL | DLL 的执行策略。外部 MCP 工具在插件清单的 `entry.toolExecution` 按原始名称声明。 |

MCP 成功响应可同时给 `structuredContent` 和 `content`。工具含输出契约时提供 `structuredContent`。图像、音频或资源内容会保留在标准响应中。执行失败用 `isError: true` 和可读的错误内容。服务端 `annotations` 与 `_meta` 不能授予执行权限。

启用时 Pudding 分页加载工具目录。修改服务的工具集合后重新启用或重载扩展。按工具名或插件用途调用 `tools.search` 可发现当前契约。发现搜索工具后才调用，普通 MCP 的应用资源也可用专门的搜索与读取工具提供。

## 执行策略 {#执行策略}

下面各字段位于单个工具的执行策略对象。省略的字段按表中默认值处理。

### 执行与调度

| 字段 | 类型 / 默认值 | 说明 |
| --- | --- | --- |
| `effect` | 枚举，`unknown` | `readOnly`、`internalState`、`localWrite`、`gameWrite`、`externalWrite`、`write`、`unknown`。以实际副作用声明，只读允许免审批。 |
| `effectIsDynamic` | 布尔，`false` | 实际效果依赖本次调用。动态效果工具不能进入无人值守。 |
| `risk` | 枚举，`standard` | `observe`、`low`、`standard`、`high`、`irreversible`。不可逆操作不能无人值守。 |
| `concurrencySafe` | 布尔，`false` | 仅明确只读工具可设为 `true`。 |
| `concurrency` | 枚举，`serial` | `serial`、`readParallel`、`resourceExclusive`、`gameExclusive`。`readParallel` 要求只读。 |
| `leaseScope` | 字符串，可省略 | 互斥范围标识。根据会争用的资源或会话设置。 |
| `idempotency` | 枚举，`neverRetry` | `safeRetry`、`originalKeyOnly`、`neverRetry`。声明可重试前，服务端须能按约定避免重复执行。 |
| `cancellation` | 枚举，`unconfirmed` | `reliable`、`cooperative`、`unconfirmed`。根据服务能确认的取消语义填写。 |
| `verification` | 枚举，`required` | `none`、`state`、`job`、`plugin`、`human`、`required`。写工具返回实际核验证据。 |
| `compensation` | 枚举，`required` | `none`、`snapshotRestore`、`plugin`、`required`。声明失败后的补偿方式。 |
| `timeoutMs` | 整数，`30000` | 单次工具的执行预算，范围 1 至 86,400,000 毫秒。 |
| `unattended` | 枚举，`forbidden` | `allowed` 或 `forbidden`。定时任务要求 `allowed`。 |
| `modelUsage` | 枚举，`unknown` | `none`、`possible`、`unknown`。能够确定工具内部无需模型时填 `none`，定时任务要求该值。 |

### 发现、分页与范围

| 字段 | 类型 / 默认值 | 说明 |
| --- | --- | --- |
| `deferred` | 布尔，`true` | 按需披露。当前版本的快捷任务保存要求所绑定工具设为 `false`。 |
| `alwaysLoad` | 布尔，`false` | 保留入口契约。设为 `true` 时须同时指定 `deferred: false`。 |
| `promptVisible` | 布尔，`false` | 工具已经符合当前轮次的开放与权限条件时，将它作为直接可见入口。 |
| `exposure` | 枚举，`always` | `always`、`afterRead`、`afterWrite`、`onDemand`。控制契约何时开放。 |
| `searchHint` | 字符串，可省略 | 帮助工具检索的关键词，长度 1 至 160 字符。 |
| `searchProvider` | 布尔，`false` | 让明确只读的检索工具参与 `search.batch`。批量检索另要求可并行。 |
| `maxResultChars` | 整数，`12000` | 模型结果预览上限，范围 256 至 1,000,000 字符。长结果保留完整产物，可按需读取。 |
| `scope` | 枚举，`unknown` | `fields`、`objects`、`delete`、`whole`、`unknown`。声明可核对的写入影响。 |
| `scopeTarget` | 字符串，可省略 | 目标所在的参数名。`objects` 模式下该参数是对象 ID 数组。 |
| `scopeReader` | 字符串，可省略 | `fields` 模式下用于回读当前内容的只读工具完整名。变更工具提供 `content`，回读工具接收 `path` 并返回 `text`。 |
| `pagination` | 对象，可省略 | 只读分页契约。填写 `hasMore`、`nextCursor`、`cursorArgument`、`initialCursor`、`identity`。除初始值外均使用 JSON Pointer，`identity` 至少包含一项。 |
| `goalObservation` | 对象，可省略 | 用结构化观测回答布尔目标。填写 `pointer`、`meaning`、`whenTrue`、`whenFalse`。 |

## 写入与后台任务 {#写入与后台任务}

- 读工具返回稳定目标及版本。写工具接收明确的目标、版本和修改参数，执行前重新校验。工具能否执行及是否需要确认，由实际策略和用户权限决定。
- 已核验完成可以在结构化结果中返回 `{"verification":{"status":"succeeded"}}`。如果本次只核验了接纳或启动，附上 `scope: "submission"` 或 `scope: "launch"`，调用方据此判断完成范围。
- 长任务可以提供提交、查询、停止三个工具。提交返回 `jobId`，查询返回当前状态和终态证据。需要等前一任务完成的快捷或定时动作，由插件在工具内等待并返回终态，或通过明确的后续观测完成核验。超时或取消时，应保留已知的任务标识便于核对，避免重新提交同一动作。
- 快捷任务使用稳定的业务 ID。`jobId`、`requestId`、`contextId`、`objectId`、`attemptId`按临时标识拒绝。多步绑定可用只读`prepare`和独立的`waitSeconds`步骤。见[绑定示例](./plugin-development.md#绑定任务)。
