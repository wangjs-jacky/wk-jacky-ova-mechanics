# 本书权威记忆与规则索引

本文件登记《Midjourney Niji 8 风格探索》书内可复用的方法规则与调研记录。

```kb-index
{
  "protocolVersion": 1,
  "bookId": "book.jacky-ova-mechanics",
  "title": "Midjourney Niji 8 风格探索",
  "version": "v1.1",
  "bookTypes": ["visual-creation", "personal-ip", "methodology"],
  "groups": [
    {
      "id": "group.rules",
      "parentId": null,
      "visibility": "shareable",
      "display": { "title": "创作铁律与避坑规则" }
    },
    {
      "id": "group.research",
      "parentId": null,
      "visibility": "shareable",
      "display": { "title": "画师谱系与灵感发散" }
    }
  ],
  "entries": [
    {
      "id": "rule.niji8-bblabu-transport",
      "path": "rules/niji8-bblabu-transport.md",
      "groupIds": ["group.rules"],
      "summary": "调用 mj2-midjourney + --niji 8 时优先直连域、HTTP/1.1 与 response_format=url，并发 ≤ 3，超时断开最多单次定向重试且不轮询。",
      "readWhen": ["批量调用 Niji 8 接口出现 524、HTTP/2 断帧或 curl 52 超时中断时"]
    },
    {
      "id": "rule.tension-30-70",
      "path": "rules/tension-30-70.md",
      "groupIds": ["group.rules"],
      "summary": "高张力插画的结构拆解：30% 分材质画风 + 35% 极端广角透视 + 35% 日常物件放大透明机械化。",
      "readWhen": ["构思新选题但感觉画面太平、缺乏视觉张力时"]
    },
    {
      "id": "rule.silhouette-05s",
      "path": "rules/silhouette-05s.md",
      "groupIds": ["group.rules"],
      "summary": "0.5 秒原型轮廓铁律：日常物件放大机械化时必须保留核心剪影与交互姿态，反例为缺头梁的耳机 V1。",
      "readWhen": ["设计机械道具或验收成图时怀疑观众认不出原物件"]
    },
    {
      "id": "rule.hair-matte-brown",
      "path": "rules/hair-matte-brown.md",
      "groupIds": ["group.rules"],
      "summary": "Niji 8 发型质感避坑：禁止写 straight jet-black，改用哑光蓬松深棕短发避免老派油亮白环。",
      "readWhen": ["生成东亚青年角色出现贴头皮油亮黑直发或偏分油头时"]
    },
    {
      "id": "rule.photo-to-ova",
      "path": "rules/photo-to-ova.md",
      "groupIds": ["group.rules"],
      "summary": "真人生活照与萌版 IP 融合法：不做平视图生图滤镜，改抽 3 个身份锚点与真实故事彩蛋做 5.5 头身萌酷反差。",
      "readWhen": ["希望把真实打卡照或偏 Q 版卡通形象升级成高张力系列时"]
    },
    {
      "id": "research.artist-lineage",
      "path": "research/artist-lineage.md",
      "groupIds": ["group.research"],
      "summary": "按创作痛点整理的 9 位参考画师谱系（鸟山明、小山重人、今石洋之、Acky Bright、米山舞、村田莲尔、大友克洋、空山基、Syd Mead）。",
      "readWhen": ["需要拓展镜头语言、萌酷平衡或复古机械细节灵感时"]
    }
  ],
  "migrations": []
}
```
