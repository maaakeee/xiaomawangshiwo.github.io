# 学术助手

学术助手支持通用问答和连续追问。涉及马可主页的提问时，它从同一份公开资料 `ke-ma/web/content/site.json` 检索证据，并附上资料链接。

## 本地预览

启动本机助手服务需要 Node.js 22.13 或以上。主页预览在 `127.0.0.1:4182`，助手接口在 `127.0.0.1:4183`。

```sh
node ke-ma/serve-assistant.mjs --setup
ASSISTANT_ENDPOINT=http://127.0.0.1:4183/ask node ke-ma/build-fork.mjs
```

本地预览沿用 OpenAI Responses API。服务打印的一次性设置链接可以在本机录入项目密钥。密钥随服务会话保存，重启后可重新录入。也可在启动服务时由服务端环境提供 `OPENAI_API_KEY`。

## 部署

官网构建时设置 `ASSISTANT_ENDPOINT=https://maaakeee-academic-assistant.pages.dev/ask`。现有 Pages 接口将请求转给 `ke-ma-profile-assistant` Worker。

在该 Worker 的 Secrets 中配置 `SILICONFLOW_API_KEY`、`MODELSCOPE_API_KEY` 和 `RATE_LIMIT_SECRET`。线上优先调用魔搭 `Qwen/Qwen3.8-Flash-Next`，使用账户可用的魔粒。魔搭不可用时，尝试硅基流动 `Qwen/Qwen3.5-4B`。更换模型前核对免费额度和计费规则。

`wrangler.toml` 中的 `SITE_BASE_URL` 和 `ALLOWED_ORIGINS` 定义官网及允许的来源。沿用同一个 Durable Object 记录每 IP 每分钟、全站每日和每月的请求数。切换备用模型时，整次提问共占用一个网站请求额度。

在仓库根目录运行 `node --test ke-ma/web/assistant/*.test.mjs`，验证资料检索、引用、限流、模型切换和请求格式。
