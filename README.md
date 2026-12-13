# Midjourney Niji 8 风格探索

**[在线读这本书](https://niji8.book.paws.rodeo/)**　·　[离线版 HTML](https://github.com/wangjs-jacky/wk-jacky-ova-mechanics/blob/main/dist/index.html)

在上海双子山拍完「海拔 4800 厘米」的打卡照，我想试试，能不能把整座山装进一只透明背包？

<p align="center">
  <a href="https://niji8.book.paws.rodeo/"><img src="assets/hero-camera.jpg" width="32%" alt="透明单反相机与巨型镜头"></a>
  <a href="https://niji8.book.paws.rodeo/"><img src="assets/hero-summit.jpg" width="32%" alt="双子山装进了透明登顶包"></a>
  <a href="https://niji8.book.paws.rodeo/"><img src="assets/hero-coffee.jpg" width="32%" alt="透明手冲咖啡萃取装置"></a>
</p>

从背包到相机、键盘和掌机，我用 Niji 8 画了六套 90 年代 OVA 风格的插画。书里保留了原照、提示词，还有我决定重画的那几张。

## 少了哪一笔，耳机就不像耳机了？

<p align="center">
  <img src="assets/pit-hp-v1.jpg" width="40%" alt="初稿，两只透明耳罩之间缺少头梁">
  <img src="assets/hero-headphones.jpg" width="40%" alt="定稿，倒 U 形头梁把两只耳罩连起来">
</p>

左图连铜线圈都画清楚了，第一眼却像两只音箱。右图补上弧形头梁，人物从弧线里探出头来，耳机一下就认得出来了。

后来每次改造日常物件，我都先把图缩小看一眼。**只看轮廓，还认得出它吗？**

- **第 2 讲**　看一台咖啡机如何变成火箭背包，拆解透视、比例和材质。
- **第 6 讲**　拖动对比滑块，看看耳机的轮廓和人物的发型改了哪里。
- **第 7 讲**　换个道具和机位，试着为自己的日常物件拼一条提示词。

<details>
<summary>离线阅读与本地构建</summary>

在上方离线版页面点击「Download raw file」，用浏览器打开下载的 HTML。插图已内嵌，阅读无需联网。

修改 [正文](data/content.js)、[图集](assets/) 或 [书内规则](references/index.md) 后，在仓库根目录用 Node.js 重新构建。

```sh
node rebuild.mjs --target all
```

`dist/index.html` 供读者分享，根目录的 `index.html` 供作者本地写作与批注。

</details>
