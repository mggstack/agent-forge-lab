# LLM API 一张总览图

```text
                   LLM API

               ┌──────────────┐
               │ Chat/Text    │
               ├──────────────┤
               │ JSON Output  │
               ├──────────────┤
               │ Function Call│
               ├──────────────┤
               │ Tool Calling │
               ├──────────────┤
               │ Vision       │
               ├──────────────┤
               │ Image Gen    │
               ├──────────────┤
               │ Audio(STT/TTS)│
               ├──────────────┤
               │ Embedding    │
               ├──────────────┤
               │ Rerank       │
               ├──────────────┤
               │ File API     │
               ├──────────────┤
               │ Streaming    │
               ├──────────────┤
               │ Batch        │
               ├──────────────┤
               │ MCP          │
               ├──────────────┤
               │ Agents       │
               └──────────────┘
```

## 推荐学习顺序

1. Chat / Responses API
2. Structured Output（JSON Schema）
3. Function Calling / Tool Calling
4. Streaming
5. Embedding + RAG
6. MCP（Model Context Protocol）
7. Agent（多步规划与工具编排）
