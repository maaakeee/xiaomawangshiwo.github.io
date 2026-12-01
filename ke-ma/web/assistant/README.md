# 学术助手

学术助手用 OpenAI Responses API 回答通用问题。涉及马可主页的提问时，它从同一份公开资料 `ke-ma/web/content/site.json` 检索证据，并附上资料链接。默认模型为 GPT‑6 Luna。

## 本地预览

启动本机助手服务需要 Node.js 22.13 或以上。主页预览在 `127.0.0.1:4182`，助手接口在 `127.0.0.1:4183`。

```sh
node ke-ma/serve-assistant.mjs --setup
ASSISTANT_ENDPOINT=http://127.0.0.1:4183/ask node ke-ma/build-fork.mjs
```

服务打印的一次性设置链接可以在本机录入项目密钥。密钥随服务会话保存，重启后可重新录入。也可在启动服务时由服务端环境提供 `OPENAI_API_KEY`。

## 部署

静态页面的构建环境设置 `ASSISTANT_ENDPOINT` 为 Worker 的 HTTPS `/ask` 地址。Worker 使用 Wrangler 配置，`SITE_BASE_URL` 是网站完整路径，`ALLOWED_ORIGINS` 是允许来访的网站来源。OpenAI 项目密钥 `OPENAI_API_KEY` 和随机限流密钥 `RATE_LIMIT_SECRET` 存在 Worker secrets 中。

运行 `node --test ke-ma/web/assistant/assistant.test.mjs` 验证资料检索、引用、限流和请求格式。
