---
title: 文本统计示例
description: 使用 Rust MCP SDK 编译文本统计插件的可执行入口。
---

# 文本统计示例

插件包使用 [文本统计清单](./plugin-development.md#填写清单)。在插件目录旁创建源码目录 `text-metrics-provider`，保存以下两个文件。

## Cargo.toml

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

## src/main.rs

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

## 编译 {#编译}

在配置了 Rust 工具链的 Windows 终端中，进入 `text-metrics-provider` 并运行以下命令。

```powershell
cargo build --release
Copy-Item .\target\release\text-metrics.exe ..\text-metrics\text-metrics.exe
```

标准输出用于 UTF-8 MCP 消息，日志写入标准错误。

[导入插件并验证调用](./plugin-development.md#导入并验证)
