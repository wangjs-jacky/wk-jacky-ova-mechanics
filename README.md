# 从打卡照到 90s OVA 机能宇宙（Web Knowledge 知识书）

这是一本独立 Git 管理的离线 HTML 知识书（`bookId`: `book.jacky-ova-mechanics`），系统记录从拆解 90 年代 OVA 喷枪机械插画张力、画师谱系调研、结合 Jacky 原有卡通 IP 与上海双子山 4800cm 真人打卡照、到最终定稿 6 套个人机能视觉系列、复盘两次真实翻车铁律及搭建交互式发散实验室的完整方法论。

## 离线阅读与本地重建

- **直接阅读**：双击打开根目录生成的单文件 `index.html`（零外部依赖、支持浅/暗双主题、全局搜索、划词批注、图上点选批注、反馈包导出与 JSON 备份）。
- **重新构建**（原生 Node ESM，不依赖外部 Skill 路径）：
  ```bash
  node rebuild.mjs
  ```

## 目录角色归属

- `book.build.json`：唯一构建清单（manifestVersion 1）
- `rebuild.mjs`：独立原子构建脚本，生成 `data/memory-snapshot.js`、`data/assets-inline.js` 与单文件 `index.html`
- `source/engine/`：本书内置固定版本底座源码（`base.css`、`runtime.js`、`records.mjs`、`snapshot.mjs`）
- `source/book.html`、`source/book.css`、`source/book.js`：本书专属源壳、视觉主题与交互模块（对比滑块、灯箱、提示词实验室）
- `data/`：本书 6 讲正文与运行注册（`content.js`、`kb-registry.js`）及派生缓存
- `references/`：书内权威规则、画师谱系与机器登记索引（`references/index.md`）
- `assets/`：本地优化后的全流程真实照片、卡通 IP 与 Niji 8 生成图集
