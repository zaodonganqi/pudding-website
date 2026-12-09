---
title: 插件开发
description: 声明 entry.run、实现 MCP 工具，导入插件并验证调用。
---

# 插件开发

## 创建插件目录 {#创建插件目录}

`entry.run` 指定 Pudding 要启动的程序、要连接的 MCP 地址或要加载的 DLL。插件可以用支持相应接口的任意语言实现。下面先用包内可执行文件接入一个字符统计工具。

```text
text-metrics/
├── .pudding-plugin/
│   └── manifest.json
└── text-metrics.exe
```

### 声明入口 {#填写清单}

将以下内容保存到 `text-metrics/.pudding-plugin/manifest.json`。

```json
{
  "schemaVersion": 2,
  "id": "text-metrics",
  "name": "文本统计",
  "version": "1.0.0",
  "description": "统计文本的 Unicode 码点数",
  "entry": {
    "run": "./text-metrics.exe",
    "toolExecution": {
      "count_chars": {
        "effect": "readOnly",
        "verification": "none",
        "modelUsage": "none",
        "unattended": "allowed",
        "deferred": false
      }
    }
  }
}
```

Pudding 启用插件时会从插件目录启动 `text-metrics.exe`，通过标准输入输出发现和调用 MCP 工具。`toolExecution` 的键 `count_chars` 对应服务声明的工具名，注册后使用 `plugin.text-metrics.count_chars`。完整字段见[插件清单参考](./plugin-manifest.md)。

### 构建示例程序 {#实现-mcp-服务}

在插件目录旁建一个 `text-metrics-provider/` 源码目录。下面用 Rust MCP SDK 实现示例，开发者编译后把 EXE 放入插件包，使用者直接导入插件目录。

```toml
# text-metrics-provider/Cargo.toml
[package]
name = "text-metrics"
version = "1.0.0"
edition = "2024"

[dependencies]
rmcp = { version = "=3.5.1", default-features = false, features = ["macros", "server", "transport-io"] }
schemars = "1"
serde = { version = "1", features = ["derive"] }
tokio = { version = "1", features = ["macros", "rt"] }
```

```rust
// text-metrics-provider/src/main.rs
use rmcp::{
    Json, ServerHandler, ServiceExt,
    handler::server::{router::tool::ToolRouter, wrapper::Parameters},
    model::{Implementation, ServerCapabilities, ServerConfig},
    tool, tool_handler, tool_router,
};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};

#[derive(Deserialize, JsonSchema)]
#[serde(deny_unknown_fields)]
struct CountInput {
    text: String,
}

#[derive(Serialize, JsonSchema)]
struct CountResult {
    characters: usize,
}

struct TextMetrics {
    tool_router: ToolRouter<Self>,
}

#[tool_router]
impl TextMetrics {
    #[tool(description = "统计给定文本的 Unicode 码点数")]
    fn count_chars(&self, Parameters(input): Parameters<CountInput>) -> Json<CountResult> {
        Json(CountResult {
            characters: input.text.chars().count(),
        })
    }
}

#[tool_handler(router = self.tool_router)]
impl ServerHandler for TextMetrics {
    fn get_info(&self) -> ServerConfig {
        ServerConfig::new(ServerCapabilities::builder().enable_tools().build())
            .with_server_info(Implementation::new("text-metrics", env!("CARGO_PKG_VERSION")))
    }
}

#[tokio::main(flavor = "current_thread")]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let service = TextMetrics { tool_router: TextMetrics::tool_router() }
        .serve(rmcp::transport::stdio())
        .await?;
    service.waiting().await?;
    Ok(())
}
```

在 `text-metrics-provider/` 中编译，并把生成的 EXE 放到清单声明的位置。

```powershell
cargo build --release
Copy-Item .\target\release\text-metrics.exe ..\text-metrics\text-metrics.exe
```

SDK 从输入和输出类型生成 JSON Schema，由 `tools/list` 提供契约，由 `tools/call` 调用处理函数。标准输出只用于 UTF-8 MCP 消息，程序日志写到标准错误。

## 导入并验证 {#导入并验证}

1. 打开 **工具与扩展 → 插件 → 导入插件**，选择外层 `text-metrics` 目录。
2. 启用「文本统计」。在对话中输入「用文本统计插件统计 你好🙂 的字符数」。
3. 在调用记录中确认工具为 `plugin.text-metrics.count_chars`，输入为 `{"text":"你好🙂"}`，输出为 `{"characters":3}`。

启用失败时，核对 `entry.run` 指向的 EXE 是否在插件目录内，以及它是否能完成 MCP 握手。修改插件后，先停用，重新导入同 `id` 的目录，再启用。

## 新增工具 {#新增工具}

1. 在服务端增加一个稳定的工具名、描述、输入 Schema 和调用处理程序。例如 `normalize_text` 接收 `text` 与 `form`，返回规范化后的文本。
2. 在示例的 `impl TextMetrics` 中添加 `#[tool]` 方法，SDK 会登记输入输出契约并分发调用。用 `required`、`enum`、长度范围等约束参数，并在服务端校验业务前置条件。
3. 在 `entry.toolExecution.normalize_text` 声明实际执行效果，更新插件版本并重新导入。用 `plugin.text-metrics.normalize_text` 验证调用。

写入能力可以拆成读取与应用两个工具。读取返回稳定的 `resourceId` 和当前版本，应用接收 `resourceId`、`expectedVersion` 和明确的修改参数。后台动作应区分提交回执、任务终态与业务核验。字段和回执格式见[工具契约](./plugin-tools.md)。

## 连接现有服务 {#连接现有服务}

已经运行的 MCP 服务使用 Streamable HTTP 地址。用以下对象替换清单中的整个 `entry`，并按该服务的原始工具名补齐执行策略。

```json
{
  "run": "http://127.0.0.1:9000/mcp",
  "timeoutMs": 30000
}
```

Pudding 启用时连接该地址。服务负责 MCP 握手、工具目录和工具调用。需要鉴权时可声明 `entry.headers`。打包好的本机程序使用 `./provider.exe`，实现 Pudding C ABI 的 Windows DLL 使用 `./provider.dll`。各入口支持的附加参数见[入口类型](./plugin-manifest.md#入口类型)。

## 绑定快捷任务与定时任务 {#绑定任务}

快捷任务绑定已注册的完整工具名和固定参数。用表单封装后点击运行即可验证。下面是本例的单动作绑定。

```json
{
  "applicationName": "文本统计",
  "targetName": "统计固定文本",
  "action": {
    "tool": "plugin.text-metrics.count_chars",
    "arguments": { "text": "你好🙂" }
  }
}
```

多动作使用 `steps`，每步可以带 `prepare` 只读检查，或使用独立的 `waitSeconds` 步骤。当前版本绑定时要求目标工具的 `deferred` 为 `false`。业务 ID 建议使用稳定的 `resourceId` 或 `itemId`。`jobId`、`requestId`、`contextId`、`objectId`、`attemptId` 会按临时标识拒绝。

定时任务引用已发布的快捷任务。工具须声明 `unattended: "allowed"`、`modelUsage: "none"` 和明确的执行效果，并使用固定参数。需要提供内置收尾动作时，配置 [`scheduleDefaults`](./plugin-manifest.md#定时收尾)。系统触发的设置步骤见[定时任务](./scheduled-tasks.md)。

插件附带操作说明时，通过 [`skills`](./plugin-manifest.md#清单字段) 指向技能目录，技能正文见[技能开发](./skill-development.md)。
