# BBLABU Niji 8 稳定调用与超时边界

```kb-record
{
  "protocolVersion": 1,
  "id": "rule.niji8-bblabu-transport",
  "kind": "engineering-rule",
  "visibility": "shareable",
  "evidence": {
    "status": "documented",
    "lastVerified": null
  },
  "display": {
    "title": "BBLABU Niji 8 稳定调用与超时边界",
    "summary": "调用 mj2-midjourney + --niji 8 时优先使用直连域、HTTP/1.1 与 response_format=url，控制并发不超过 3，超 128 秒断开只做单次定向重试且严禁盲目轮询。"
  }
}
```

## 实战总结

在 2026-12-03 至 2026-12-04 的多轮 Niji 8 实测中，单次文生图耗时普遍在 95–128 秒区间，容易触及代理边缘超时或 HTTP/2 帧层中断（如 524 / curl 16 / curl 52）。

1. **优先直连域与 HTTP/1.1**：相比主站入口与默认 HTTP/2，直连域配合 `--http1.1` 与 `response_format=url` 能明显减少长连接断流与大体积 Base64 响应超时。
2. **严控并发与重试**：每批最多 3 并发；单次断开只做最多 1 次定向重试（降低至 ≤ 2 并发），绝不编写死循环轮询脚本。
3. **诚实对待费用边界**：客户端断开不等于上游未计费或任务已取消，无法在无账单核对的情况下假定失败不扣费。
