# 时间戳转换器

`yuan-timestamp-converter` 是 Yuan Tools 的一个标准小工具项目，用于在 Unix 时间戳、日期时间字符串、本地时间、北京时间、UTC 和 ISO 8601 之间快速转换。

## 功能

- 当前秒级/毫秒级时间戳实时显示。
- 秒级和毫秒级时间戳自动识别。
- 时间字符串转时间戳。
- 本地时间、北京时间、UTC、ISO 8601 同屏展示。
- 多行批量时间戳转换。
- 复制结果和导出 TXT 报告。

## 技术栈

- Svelte + TypeScript + Vite
- Vitest
- Tauri v2 + Rust

## 目录结构

```text
src/          Web UI 和浏览器安全逻辑
src-tauri/    Windows 桌面壳
tests/        单元测试
release/html  Web 静态发布包
release/win   Windows 发布包
```

## 常用命令

```powershell
npm install
npm run test
npm run build
npm run release:web
npm run release:win
```

推荐使用 Yuan Tools 全链路脚本做严格验证：

```powershell
$env:PYTHONUTF8='1'; python D:\dev\yuan-tools\scripts\yuan_pipeline.py validate-tool --project yuan-timestamp-converter --slug timestamp-converter --name 时间戳转换器
```

## 发布说明

`README.md` 只保留在项目根目录，不复制到发布目录。`工具使用说明.md` 会复制到 Web 和 Windows 发布目录。

## 隐私说明

时间戳转换器默认完全在本地运行，不需要后端服务，不上传用户输入的时间戳或时间字符串。

## 后续优化

- 增加更多时区的对比展示。
- 增加 CSV 批量导入和导出。
- 增加常见编程语言时间格式示例。
