(function () {
  'use strict';

  var SHARED_STYLE =
    'Premium hand-drawn 2D 1990s OVA commercial illustration combined with polished airbrush fashion artwork. ' +
    'Fine crisp colored ink contours with varied line weight, lines tinted to the local object colors, never uniformly heavy black outlines. ' +
    'Rich softly painted continuous tonal gradients over precise cel-drawing structure, smooth skin shading, sculpted fabric folds, gentle reflected light; avoid large flat two-tone fills. ' +
    'Render ONLY the materials actually present in the subject description, each differently: lacquered armor has brilliant white specular cores with same-color soft halos; ' +
    'chrome and gold have sharp high-contrast reflected highlights; clear acrylic and glass have internal transparency, bright edges and visible layered interior parts; ' +
    'cloth is matte with broad soft highlights; skin has smooth subtle airbrush gradients, no pores or wax. ' +
    'Keep the specific vivid clean colors stated in the subject, with colored reflected light in the shadows. ' +
    'Nearly white neutral light-gray seamless studio-illustration background, no horizon or scenery; a clear directional gray cast shadow grounds the objects. ' +
    'Professional printed illustration with sharp drawing and an extremely subtle print finish, not photorealism, not 3D rendering or CGI, no toy photography, no rough paper, no coarse grain, no lettering, no watermark.';

  var GLOSSARY = {
    'Niji 8': 'Midjourney 面向二次元与插画审美的最新一代模型（通过后缀 --niji 8 调用），在复杂多元素提示词遵循、多格漫画叙事结构以及复古赛璐璐/喷枪材质分层上较前代有明显提升。',
    '90s OVA 喷枪': '指 1980 年代末至 1990 年代日本高预算 OVA 动画及杂志封面插画技法：在精准赛璐璐线条骨架之上叠加柔和喷枪渐变、彩色细墨线（随局部固有色着墨而非死黑描边）以及强烈的材质反光对比。',
    '5点鱼眼透视': '一种超广角曲面透视构图，画面边缘向镜头强烈弯曲变形，使前景的鞋、手或机械装置被极度放大，人物躯干退居后景，从而在静止插画中产生强烈的运镜速度感与空间压迫力。',
    'Kawakakkoii 萌酷反差': '源自日本潮流插画的概念（可爱 Kawaii + 帅气 Kakkoii），核心不是把脸画得冷酷严肃，而是保留温和、亲和甚至略带呆萌的角色表情，同时用高密度硬核装备与夸张镜头制造反差记忆点。',
    '0.5秒原型轮廓铁律': '本书实战沉淀的核心 QA 规则：当把日常物件放大 3–10 倍并改成透明机械装置时，必须保留观众在 0.5 秒内一眼认出原物的核心剪影与交互姿态（如头戴耳机的倒 U 头梁与耳垫、键盘的键帽阵列）。',
    '分材质反光': '避免画面沦为“廉价统一塑料感”的关键：亮漆给白色锐利核心＋同色柔晕，镀铬金属给高反差锐利反射，透明亚克力透出内部零件与亮边缘，布料保持宽而弱的哑光反光。',
    'Mechanical Pop': '以小山重人（《大白》《天元突破》《普罗米亚》设计师）为代表的视觉方向：打破机械必须冷灰暗沉的刻板印象，用高饱和糖果配色、圆润饱满的潮玩体量与鲜明平面构成表达工业机械。'
  };

  function figCard(opts) {
    var stageCls = 'bk-fig-stage' + (opts.variant ? ' ' + opts.variant : '');
    return (
      '<article class="bk-fig-card" data-wk-figure="' + opts.targetKey + '">' +
        '<div class="' + stageCls + '">' +
          '<img data-bk-img="' + opts.imgId + '" alt="' + opts.title + '" />' +
          '<div class="bk-fig-overlay-pins"></div>' +
          '<div class="bk-fig-actions">' +
            '<button type="button" class="bk-fig-btn" data-action="zoom">🔍 放大</button>' +
          '</div>' +
        '</div>' +
        '<div class="bk-fig-body">' +
          '<div class="bk-fig-title"><span>' + opts.title + '</span>' +
            (opts.badge ? '<span class="bk-tag' + (opts.coral ? ' coral' : '') + '">' + opts.badge + '</span>' : '') +
          '</div>' +
          '<p class="bk-fig-meta">' + opts.meta + '</p>' +
        '</div>' +
      '</article>'
    );
  }

  function sliderWidget(opts) {
    return (
      '<div class="bk-slider-wrap" data-wk-widget="' + opts.widgetId + '">' +
        '<div class="bk-slider-head">' +
          '<h4>' + opts.title + '</h4>' +
          '<span class="bk-tag">' + (opts.hint || '左右拖动滑块实时对比') + '</span>' +
        '</div>' +
        '<div class="bk-slider-stage' + (opts.cropTop ? ' crop-top' : '') + '">' +
          '<img data-bk-img="' + opts.leftImg + '" alt="' + opts.leftLabel + '" />' +
          '<div class="bk-slider-after"><img data-bk-img="' + opts.rightImg + '" alt="' + opts.rightLabel + '" /></div>' +
          '<div class="bk-slider-divider"><div class="bk-slider-knob">⇄</div></div>' +
          '<span class="bk-slider-badge left">' + opts.leftLabel + '</span>' +
          '<span class="bk-slider-badge right">' + opts.rightLabel + '</span>' +
        '</div>' +
        '<input type="range" class="bk-slider-range" min="5" max="95" value="' + (opts.initial || 50) + '" aria-label="' + opts.title + '" />' +
        '<p class="bk-slider-cap">' + opts.caption + '</p>' +
      '</div>'
    );
  }

  var PAGES = [
    {
      id: 'page.intro',
      group: '开篇',
      title: '导读：Midjourney Niji 8 风格探索全图景',
      sections: [
        {
          id: 'sec.intro.overview',
          title: '导读：从 Niji 8 能力摸底到个人 90s OVA 机能宇宙',
          searchText: '导读 Midjourney Niji 8 风格探索 个人 IP 打卡照 双子山 4800cm 90s OVA 喷枪 机能宇宙 官博实测 抖音复现'
        }
      ],
      render: function () {
        var isDev = window.WK_BUILD_TARGET === 'dev';
        var guideText = isDev
          ? '① 点击带虚线下划线的概念词（如 <span class="bk-term" data-term="Niji 8">Niji 8</span>、<span class="bk-term" data-term="90s OVA 喷枪">90s OVA 喷枪</span>）可即时展开解释；② 点击图片放大进入高清灯箱，拖动第 4 / 第 6 讲的对比滑块可实时检视前后差异；③ 当前为本地写作版（dev），可点右上角开启批注模式划词或框选局部，并导出 AI 修订反馈包；对外公开分享请使用 <code>dist/index.html</code> 纯净版。'
          : '① 遇到带虚线下划线的专业概念（例如 <span class="bk-term" data-term="Niji 8">Niji 8</span>、<span class="bk-term" data-term="90s OVA 喷枪">90s OVA 喷枪</span>、<span class="bk-term" data-term="0.5秒原型轮廓铁律">0.5秒原型轮廓铁律</span>）可直接点击查看即时解释；② 点击任意作品卡片即可进入高清灯箱细看线条与材质反光，并可自由拖动对比滑块与体验第 7 讲的提示词发散实验室；③ 右下角支持无衬线/衬线字体、字号与浅/暗主题即时切换。';
        return (
          '<section data-wk-content="sec.intro.overview">' +
            '<div class="bk-eyebrow">Preface · Midjourney Niji 8 Style Exploration</div>' +
            '<h1 class="bk-h1">Midjourney Niji 8 风格探索：从技术摸底到个人 90s OVA 机能宇宙</h1>' +
            '<p class="bk-lead">这是一份跨越 2026 年 12 月 3–4 日的完整实战复盘：<strong>从跑通 BBLABU 的 <span class="bk-term" data-term="Niji 8">Niji 8</span> 官方用例、拆解抖音高张力 90 年代 OVA 喷枪机械画风，到跳出“只抄别人题材”的困境，结合既有 Q 版个人 IP 与一张上海双子山普通打卡照，最终沉淀出 6 套 100% 原创的个人机能视觉系列与可复用公式。</strong></p>' +

            '<div class="bk-triptych">' +
              '<div class="bk-spec" data-wk-figure="fig.real-photo">' +
                '<div class="bk-spec-media"><img data-bk-img="real-photo" alt="上海双子山 4800cm 打卡原照" style="object-position:center 22%;" /><div class="bk-fig-overlay-pins"></div></div>' +
                '<div class="bk-spec-cap"><span>现实起点：双子山原照</span><span class="bk-tag coral">BEFORE</span></div>' +
              '</div>' +
              '<div class="bk-spec contain">' +
                '<div class="bk-spec-media"><img data-bk-img="ip-stand" alt="原有 Q 版个人卡通 IP" /></div>' +
                '<div class="bk-spec-cap"><span>既有萌版 IP</span><span class="bk-tag">锚点</span></div>' +
              '</div>' +
              '<div class="bk-spec" data-wk-figure="fig.hero-summit">' +
                '<div class="bk-spec-media"><img data-bk-img="hero-summit" alt="4800cm 双子山登顶探险包" /><div class="bk-fig-overlay-pins"></div></div>' +
                '<div class="bk-spec-cap"><span>最终演进：4800cm 登顶探险包</span><span class="bk-tag">AFTER · Niji 8</span></div>' +
              '</div>' +
            '</div>' +

            '<h2 class="bk-h2">全流程 7 讲路线图</h2>' +
            '<ul class="bk-list">' +
              '<li><strong>第 1 讲｜Niji 8 摸底与抖音复现：</strong>记录 12 月 3 日官博复杂提示词/三格漫画实测、BBLABU 直连调用避坑，以及抖音 9 组 OVA 机械画作的风格复现验证。</li>' +
              '<li><strong>第 2 讲｜视觉张力的 30/70 结构：</strong>看穿“30% 画风 ＋ 70% 透视与日常物件透明机械化”的底层配方，并用 4 组纯原创实验验证不抄题材也能出张力。</li>' +
              '<li><strong>第 3 讲｜画师谱系与灵感引擎：</strong>按创作痛点归类 9 位大师（鸟山明、小山重人、今石洋之、Acky Bright、村田莲尔等），解决“觉得自己想象力不够”。</li>' +
              '<li><strong>第 4 讲｜萌版 IP 与打卡原照破局：</strong>展示原有 3 张 Q 版卡通 IP 与双子山 4800cm 真人打卡照，讲清为什么不做“照片动漫滤镜”，而是抽锚点做 5.5 头身萌酷反差。</li>' +
              '<li><strong>第 5 讲｜Jacky · OVA 六套定稿解剖：</strong>逐张拆解最终选定的 6 套个人机能宇宙作品（含亲选的 v1.1 咖啡/掌机、v1.2 登顶包/相机、键盘与耳机 V2 标杆）。</li>' +
              '<li><strong>第 6 讲｜两次真实翻车与硬核铁律：</strong>带交互式拖动滑块，还原“耳机 V1 缺头梁”与“纯黑直发变油头”两次踩坑并沉淀成硬核 QA 铁律。</li>' +
              '<li><strong>第 7 讲｜发散实验室与多平台切片：</strong>内置可自定义日常物件的交互式 Niji 8 提示词配方器，以及向长文、小红书、抖音与动效切片的落地思路。</li>' +
            '</ul>' +

            '<div class="bk-callout">' +
              '<div class="bk-callout-title">阅读与交互指南</div>' +
              '<p>' + guideText + '</p>' +
            '</div>' +
          '</section>'
        );
      }
    },

    {
      id: 'page.ch1',
      group: '探索起点',
      title: '第 1 讲｜Niji 8 摸底与抖音风格复现',
      sections: [
        {
          id: 'sec.ch1.blog',
          title: '官博能力摸底：复杂语义遵循、三格漫画与调用边界',
          searchText: 'Niji 8 官博 提示词遵循 收拾行李 三格漫画 BBLABU mj2-midjourney api.bblabu.chat http1.1 524 超时'
        },
        {
          id: 'sec.ch1.douyin',
          title: '抖音 9 组 OVA 机械画作风格拆解与 7 组成功复现',
          searchText: '抖音 风格迁移 90s OVA 巨型黑胶唱机 双红靴 彩色颜料喷射器 透明伞 机械拳 透明悬浮盘 透明线圈机'
        }
      ],
      render: function () {
        return (
          '<section data-wk-content="sec.ch1.blog">' +
            '<div class="bk-eyebrow">Lesson 01 · Model Baseline & Style Reproduction</div>' +
            '<h1 class="bk-h1">第一步先摸底：Niji 8 强在哪？高张力画风能不能稳定复现？</h1>' +
            '<p class="bk-lead">2026 年 12 月 3 日，整个探索从两个最基础的问题开始：<strong>① 通过 BBLABU 的 <code>mj2-midjourney</code> 加 <code>--niji 8</code> 能否稳定跑通官网示例的复杂指令与漫画分镜？② 抖音上爆火的那组“90 年代 OVA 喷枪＋夸张透明机械”插画，能否不靠垫图、单靠结构化文本提示词复现出同级质感？</strong></p>' +

            '<h2 class="bk-h2">一、Niji 8 官方原文实测：多元素空间关系与三格叙事</h2>' +
            '<p class="bk-p">我们直接取用 Niji 8 官方发布页的两条复杂英文原文提示词做基准验证：一条检验“多物件＋颜色＋动作空间关系”（蓝眼白衬衫女孩把白裙子装进青绿行李箱、床上放粉色火烈鸟泳圈），另一条检验“严格三格漫画分镜顺序”（飞机 → 行李箱轮子 → 机场开心女孩）。两项均一次产出可用成图：</p>' +

            '<div class="bk-fig-grid">' +
              figCard({
                targetKey: 'fig.niji8-packing', imgId: 'niji8-packing', variant: 'square-full',
                title: '官博基准 01｜复杂提示词遵循', badge: '126.9s · 1:1',
                meta: '蓝眼、白衬衫、白裙、青绿行李箱与粉色火烈鸟泳圈齐全，双手拿衣架装箱动作清晰自然；实测也暴露出小边界：要求青柠绿短发时实际偏向薄荷青绿。'
              }) +
              figCard({
                targetKey: 'fig.niji8-comic', imgId: 'niji8-comic', variant: 'square-full',
                title: '官博基准 02｜三格旅行漫画', badge: '96.0s · 1:1',
                meta: '严格输出上中下三格黑白网点分镜，准确按“空中客机 → 滚动拉杆箱轮 → 机场灿烂笑脸”串联叙事，证明 Niji 8 的构图服从度大幅跃升。'
              }) +
            '</div>' +

            '<div class="bk-callout warn">' +
              '<div class="bk-callout-title">工程避坑：BBLABU 调用 Niji 8 的传输边界</div>' +
              '<p>实测单次 <code>mj2-midjourney</code> 生成普遍耗时 <strong>95–128 秒</strong>，主站入口容易触发 Cloudflare <code>524</code> 或 HTTP/2 断帧（<code>curl 16 / 52</code>）。后续全部批次统一改为：<strong>直连域 <code>api.bblabu.chat</code> ＋ <code>--http1.1</code> ＋ <code>response_format=url</code> ＋ 并发 ≤ 3</strong>；单次超时只做最多 1 次定向重试，绝不盲目轮询，也不在未核对账单前假设超时请求未计费。</p>' +
            '</div>' +
          '</section>' +

          '<section data-wk-content="sec.ch1.douyin">' +
            '<h2 class="bk-h2">二、抖音 9 组 OVA 机械画作的风格复现验证</h2>' +
            '<p class="bk-p">摸清底模后，我们对抖音参考视频里的 9 组不同画作做了密集抽帧盘点，拆出一套共享的 <strong>90s OVA 彩色细墨线＋喷枪渐变＋分材质反光＋浅灰棚拍底</strong> 风格后缀，在完全不上传底图的前提下批量测试其余 8 个题材：<strong>7 组成功出图（共 28 张，青绿涡轮机械臂两次约 128 秒断开未取回）</strong>。以下挑出 4 张最具代表性的复现成果：</p>' +

            '<div class="bk-fig-grid">' +
              figCard({
                targetKey: 'fig.douyin-turntable', imgId: 'douyin-turntable',
                title: '复现 01｜巨型黑胶唱机', badge: '俯视鱼眼',
                meta: '银色充气感机械外壳、黑胶唱片镜面反光、推子控制台与透明粉绿液罐形成极高密度工业细节，干净浅灰棚底加明确方向投影。'
              }) +
              figCard({
                targetKey: 'fig.douyin-boots', imgId: 'douyin-boots',
                title: '复现 02｜双红靴与货物背包', badge: '贴地极低仰拍',
                meta: '亮红烤漆外甲配白色锐利高光核心，半透明粉白大轮毂怼满左下/右下前景，人物躯干向远景急剧缩小。'
              }) +
              figCard({
                targetKey: 'fig.douyin-paint', imgId: 'douyin-paint',
                title: '复现 03｜彩色颜料喷射器', badge: '前景手掌怼镜', coral: true,
                meta: '青黄机械喷枪管体与夸张透视前景手掌叠加高饱和粉青绿液流，验证了动感液体＋机械金属在 Niji 8 中的清晰分离。'
              }) +
              figCard({
                targetKey: 'fig.douyin-umbrella', imgId: 'douyin-umbrella',
                title: '复现 04｜透明伞与机械轮靴', badge: '仰角近景',
                meta: '粉青折光透明伞面配金属伞骨与水珠细节，双透明外壳机械轮靴将视觉焦点稳稳锁在画面下方。'
              }) +
            '</div>' +

            '<p class="bk-p">这一步确认了<strong>画风可以稳定复现</strong>，但也立刻引出更关键的第二问：一直复现别人视频里的题材没有意义——<strong>到底是什么让这类图极具视觉冲击力？怎样把这套能力变成 100% 属于自己的原创风格？</strong></p>' +
          '</section>'
        );
      }
    },

    {
      id: 'page.ch2',
      group: '核心方法与实战',
      title: '第 2 讲｜视觉张力的 30/70 结构',
      sections: [
        {
          id: 'sec.ch2.ratio',
          title: '30% 画风 vs 70% 透视与脑洞公式',
          searchText: '视觉张力 30/70 90s OVA 喷枪 彩色细墨线 分材质反光 5点鱼眼透视 日常物件透明机械化'
        },
        {
          id: 'sec.ch2.experiments',
          title: '4 组纯原创概念发散实测',
          searchText: '浓缩咖啡火箭背包 巨型透明胶片相机 气象探测球 风速靴 扭蛋贩卖机悬浮滑板 原创实验'
        }
      ],
      render: function () {
        return (
          '<section data-wk-content="sec.ch2.ratio">' +
            '<div class="bk-eyebrow">Lesson 02 · Deconstructing Visual Tension</div>' +
            '<h1 class="bk-h1">这类图为什么极具张力？画风其实只占 30%</h1>' +
            '<p class="bk-lead">跑通抖音 7 组风格复现后，我们很快意识到一个核心真相：<strong>如果只复制画风后缀，而主体依然是平视站姿＋普通道具，画面会瞬间变得平庸。</strong>真正制造视觉冲击的，是一个可拆解、可复用的 30/70 结构。</p>' +

            '<div class="bk-ratio-box">' +
              '<div style="font-size:14px;font-weight:700;color:var(--text-1);">高张力机械商业插画的构成权重</div>' +
              '<div class="bk-ratio-bar">' +
                '<div style="width:30%;background:var(--text-3);"></div>' +
                '<div style="width:35%;background:var(--accent);"></div>' +
                '<div style="width:35%;background:var(--accent-2);"></div>' +
              '</div>' +
              '<div class="bk-ratio-cols">' +
                '<div><h4>30%｜画风基底</h4><p><span class="bk-term" data-term="90s OVA 喷枪">90s OVA 喷枪</span>＋彩色细墨线＋<span class="bk-term" data-term="分材质反光">分材质反光</span>＋近白浅灰棚拍底与方向投影。</p></div>' +
                '<div><h4>35%｜极端透视运镜</h4><p>用 <span class="bk-term" data-term="5点鱼眼透视">5点鱼眼透视</span>、贴地极低仰拍或高空斜角俯冲，让前景物件巨大化、人物退居后景。</p></div>' +
                '<div><h4>35%｜日常物件机械化</h4><p>不用凭空造机甲——直接挑普通日常物件放大 3–10 倍，改造成透明亚克力外壳并暴露内部结构。</p></div>' +
              '</div>' +
            '</div>' +

            '<div class="bk-callout">' +
              '<div class="bk-callout-title">万能脑洞公式（专治“觉得自己没想象力”）</div>' +
              '<p><code>[普通日常物件 / 动作] × [放大 3–10 倍并透明机械化] × [极端广角鱼眼镜头] × [干净浅灰棚拍底]</code><br/>一旦拆成这四个槽位，创意就不再是“靠灵感碰运气”，而是像搭积木一样做组合实验。</p>' +
            '</div>' +
          '</section>' +

          '<section data-wk-content="sec.ch2.experiments">' +
            '<h2 class="bk-h2">实测验证：脱离参考图后的 4 组纯原创发散</h2>' +
            '<p class="bk-p">为了确认这套公式在完全陌生的题材上也能稳定成立，我们用 <strong>「镜头卡 × 材质卡 × 主题库」</strong> 跑了 4 组 100% 原创概念测试。注意观察每张图里<strong>前景道具如何压迫镜头</strong>，以及<strong>透明壳内部零件的层次感</strong>：</p>' +
            '<div class="bk-fig-grid">' +
              figCard({
                targetKey: 'fig.exp-espresso', imgId: 'exp-espresso',
                title: '浓缩咖啡火箭背包咖啡师', badge: '低后方仰拍',
                meta: '亮红烤漆锅炉＋透明玻璃咖啡豆仓＋双镀铬喷口焦糖奶泡漩涡；验证液体与重金属烤漆的材质分离。'
              }) +
              figCard({
                targetKey: 'fig.exp-camera', imgId: 'exp-camera',
                title: '巨型透明胶片相机滑行者', badge: '贴地正面怼镜',
                meta: '紫绿镀膜多层玻璃大镜头占满左下前景，透出黄铜齿轮与亮黄导轨，彩虹 35mm 胶片带拉出动态弧线。'
              }) +
              figCard({
                targetKey: 'fig.exp-weather', imgId: 'exp-weather',
                title: '透明气象探测球与风速靴', badge: '贴地虫眼仰望',
                meta: '彩虹折射多面透明球壳铺满画幅上方，双透明粉青涡轮风速靴悬空于晶莹水珠与地面灰影之上。'
              }) +
              figCard({
                targetKey: 'fig.exp-vending', imgId: 'exp-vending',
                title: '透明扭蛋贩卖机悬浮滑板', badge: '大斜角俯冲', coral: true,
                meta: '把日常自动贩卖机横置成透明悬浮滑板，薄荷粉亚克力舱内塞满汽水罐与弹簧推杆，极富街头速度感。'
              }) +
            '</div>' +
          '</section>'
        );
      }
    },

    {
      id: 'page.ch3',
      group: '核心方法与实战',
      title: '第 3 讲｜画师谱系与灵感引擎',
      sections: [
        {
          id: 'sec.ch3.artists',
          title: '按创作痛点分类的 9 位参考画师地图',
          searchText: '画师 鸟山明 小山重人 Mechanical Pop 今石洋之 すしお Acky Bright Kawakakkoii 米山舞 PALOW 村田莲尔 大友克洋 空山基 Syd Mead'
        }
      ],
      render: function () {
        return (
          '<section data-wk-content="sec.ch3.artists">' +
            '<div class="bk-eyebrow">Lesson 03 · Artist Lineage & Inspiration Engine</div>' +
            '<h1 class="bk-h1">想拓展创意边界，应该去研究哪些画师？</h1>' +
            '<p class="bk-lead">研究大师的目的不是去抄某一个人的画风，而是把他们各自最强的<strong>“创意发动机”</strong>拆出来：缺萌酷平衡看谁、缺镜头张力看谁、缺透明工业质感看谁。</p>' +

            '<div class="bk-table-wrap">' +
              '<table class="bk-table">' +
                '<thead><tr><th>你想解决的创作痛点</th><th>推荐研究的画师 / 代表作</th><th>重点向他们借什么能力</th></tr></thead>' +
                '<tbody>' +
                  '<tr><td><strong>担心个人形象太萌，跟硬核机械违和</strong></td><td><strong>鸟山明</strong>（《鸟山明的世界》机械封面）<br/><strong>小山重人</strong>（《大白》《天元突破》《普罗米亚》）</td><td><strong>圆润萌感 × 硬核机械的天花板。</strong>鸟山明把普通摩托、小货车和生活道具画得圆润饱满又细节爆炸，主角很卡通但张力十足；小山重人专攻 <span class="bk-term" data-term="Mechanical Pop">Mechanical Pop</span>，让机械像高饱和潮玩一样鲜艳张扬。</td></tr>' +
                  '<tr><td><strong>画面太四平八稳，缺乏运镜和冲击力</strong></td><td><strong>今石洋之 / すしお (Sushio)</strong><br/><strong>Acky Bright</strong><br/><strong>米山舞 / PALOW.</strong></td><td>借他们的<strong>极端镜头语言</strong>：低机位仰拍、5 点鱼眼扭曲、把脚/手/道具直接怼到前景，并用极简留白背景让视觉焦点 100% 炸开。其中 Acky Bright 主打的正是 <span class="bk-term" data-term="Kawakakkoii 萌酷反差">Kawakakkoii（又萌又酷）</span>。</td></tr>' +
                  '<tr><td><strong>想要“日常穿戴＋复古机械＋喷枪质感”</strong></td><td><strong>村田莲尔 (Range Murata)</strong><br/><strong>大友克洋</strong>（《阿基拉》）<br/><strong>空山基 / Syd Mead</strong></td><td>村田莲尔最擅长厚重耳机、气动皮靴、飞行背包与少年少女的材质对比；大友克洋与 Syd Mead 奠定了透明切面与精密内部管线的工业美感；空山基是喷枪高光漆面与镜面镀铬的源头。</td></tr>' +
                '</tbody>' +
              '</table>' +
            '</div>' +

            '<div class="bk-callout">' +
              '<div class="bk-callout-title">如何把画师研究变成持续产出？</div>' +
              '<p>下次构思新系列时，不用问“我今天有什么好点子”，而是问三个具体问题：<strong>① 我今天日常接触的哪件物品最有趣？② 如果用鸟山明式的圆润饱满＋大友克洋式的透明内部管线改造它，里面会藏什么零件？③ 用今石洋之的哪一个极端机位（仰拍 / 俯冲 / 怼镜）拍它最夸张？</strong></p>' +
            '</div>' +
          '</section>'
        );
      }
    },

    {
      id: 'page.ch4',
      group: '核心方法与实战',
      title: '第 4 讲｜萌版 IP 与打卡原照破局',
      sections: [
        {
          id: 'sec.ch4.ip',
          title: '既有 Q 版个人 IP：做“平行机能皮肤”',
          searchText: '个人 IP 卡通形象 太萌 萌酷反差 5.5头身 浅衣全身 背包出发 写代码 平行皮肤'
        },
        {
          id: 'sec.ch4.photo',
          title: '双子山 4800cm 打卡原照：不当滤镜底图，当锚点与彩蛋库',
          searchText: '实拍照片 图生图 滤镜 踩坑 双子山 4800cm 上海世博文化公园 穿搭锚点 黑肩滚边夹克 挂脖耳机'
        }
      ],
      render: function () {
        return (
          '<section data-wk-content="sec.ch4.ip">' +
            '<div class="bk-eyebrow">Lesson 04 · Bridging Cute IP & Real Photo</div>' +
            '<h1 class="bk-h1">“个人形象太萌”＋“生活照太普通”，怎么融合？</h1>' +
            '<p class="bk-lead">把别人的酷炫风格变成自己的品牌资产，最大的坎有两个：一是原有的个人卡通形象偏 Q 版萌系，怕跟硬核机械格格不入；二是自己随手拍的生活照构图平淡，不知道怎么衔接。</p>' +

            '<h2 class="bk-h2">一、既有 Q 版个人 IP：保留符号，升级为 5.5 头身「平行机能皮肤」</h2>' +
            '<p class="bk-p">下面是我平时在文章配图、视频和头像里使用的原有卡通形象，风格温暖、亲和、略带呆萌。硬把 Q 版大头直接贴到写实机械上确实会违和，但我们不需要放弃它——而是<strong>提炼识别锚点，拉高到 5.5 头身少年/青年比例</strong>，作为与日常彩铅版并行的“OVA 机能特别篇皮肤”：</p>' +

            '<div class="bk-fig-grid cols-3">' +
              '<div class="bk-fig-card"><div class="bk-fig-stage square"><img data-bk-img="ip-stand" alt="Jacky 卡通自然站姿" /></div><div class="bk-fig-body"><div class="bk-fig-title"><span>自然站姿</span><span class="bk-tag">原 Q 版</span></div><p class="bk-fig-meta">识别锚点：蓬松短发、细框眼镜、米白夹克＋深咖内搭＋卡其裤、挂脖耳机。</p></div></div>' +
              '<div class="bk-fig-card"><div class="bk-fig-stage square"><img data-bk-img="ip-pack" alt="Jacky 卡通背包出发" /></div><div class="bk-fig-body"><div class="bk-fig-title"><span>背包出发</span><span class="bk-tag">演进原型</span></div><p class="bk-fig-meta">日常探索动作 → 后来与双子山打卡照结合，升维成 4800cm 巨型透明探险包。</p></div></div>' +
              '<div class="bk-fig-card"><div class="bk-fig-stage square"><img data-bk-img="ip-code" alt="Jacky 卡通写代码" /></div><div class="bk-fig-body"><div class="bk-fig-title"><span>写代码</span><span class="bk-tag">演进原型</span></div><p class="bk-fig-meta">日常工作状态 → 后来升维成高空俯冲鱼眼的「巨型透明悬浮机械键盘终端」。</p></div></div>' +
            '</div>' +
          '</section>' +

          '<section data-wk-content="sec.ch4.photo">' +
            '<h2 class="bk-h2">二、实拍照片的正确用法：别走“照片 → 转动漫 → 再喂 MJ”</h2>' +
            '<p class="bk-p">最初曾设想“把自己拍的照片先转动漫风，再喂给 Midjourney 生图”。实际推演后立刻发现这条路有<strong>两个硬伤</strong>：</p>' +
            '<ul class="bk-list">' +
              '<li><strong>坑 1：日常平视照片没有张力骨架。</strong>照着原图构图转绘，出来的只是“加了动漫滤镜的游客照”，永远出不来鱼眼俯仰的冲击感。</li>' +
              '<li><strong>坑 2：二次转绘会严重损耗细节。</strong>经过两道图生图，线条和材质反光会被洗糊，反而不如抽取特征后一步直出 Niji 8 干净。</li>' +
            '</ul>' +

            '<p class="bk-p">正确改法是<strong>把真实照片当作「身份锚点库 ＋ 真实故事彩蛋源」</strong>。对照这张上海世博文化公园「双子山 4800cm · 小心高反」的夕阳打卡照，我们精准锁定了本人的 4 个视觉特征，并直接把“登顶 48 米双子山＋竖大拇指”做进了第一张大片里：</p>' +

            sliderWidget({
              widgetId: 'widget.slider-photo-to-summit',
              title: '拖动滑块对比：双子山 4800cm 打卡原照 ⇄ OVA 登顶探险包大片',
              leftImg: 'real-photo', rightImg: 'hero-summit',
              leftLabel: '原图 · 真实打卡照', rightLabel: 'Niji 8 · OVA 机能大片',
              initial: 46,
              caption: '保留了细银框圆角方眼镜、米白黑肩滚边深咖领夹克、深炭灰三扣毛衣、深橄榄长裤、深灰挂脖耳机与竖大拇指笑脸，并将双子山做成了透明背包里的双峰绿山罗盘！'
            }) +
          '</section>'
        );
      }
    },

    {
      id: 'page.ch5',
      group: '核心方法与实战',
      title: '第 5 讲｜六套定稿作品全解剖',
      sections: [
        {
          id: 'sec.ch5.gallery',
          title: 'Jacky · OVA 机能宇宙 6 套最终定稿画廊',
          searchText: '定稿画廊 双子山登顶探险包 机械键盘终端 巨型透明头戴耳机 V2 手冲咖啡萃取装置 复古透明相机 复古掌机 AI 控制台 v1.1 v1.2'
        }
      ],
      render: function () {
        var isDev = window.WK_BUILD_TARGET === 'dev';
        var galleryTip = isDev
          ? '<strong>任意图片均可放大细看，或在开启批注模式后直接在画面局部插针/拉框留修改意见。</strong>'
          : '<strong>点击任意作品即可进入高清灯箱，近距离查看线条配色、透明折射与分材质高光细节。</strong>';
        return (
          '<section data-wk-content="sec.ch5.gallery">' +
            '<div class="bk-eyebrow">Lesson 05 · Complete 6-Piece Collection</div>' +
            '<h1 class="bk-h1">「Jacky · OVA 机能宇宙」6 套最终定稿全解剖</h1>' +
            '<p class="bk-lead">每一张都经过多轮筛选与真实视觉复核，严格保留最终挑定的版本（含系列标杆机械键盘、标准发型标杆耳机 V2、v1.2 登顶包与复古相机、以及偏爱的上一版 v1.1 手冲咖啡与复古掌机）。' + galleryTip + '</p>' +

            '<div class="bk-fig-grid">' +
              figCard({
                targetKey: 'fig.hero-summit', imgId: 'hero-summit',
                title: '01｜4800cm 双子山登顶探险包', badge: 'v1.2 · 原照彩蛋',
                meta: '<strong>镜头：</strong>极低后方三四分角仰拍 · <strong>材质：</strong>透明绿亚克力背包、双峰绿山玻璃罩、黄铜气压表、青色氧气管与双荧光弹簧徒步靴。完美承接原照竖大拇指神态。'
              }) +
              figCard({
                targetKey: 'fig.hero-keyboard', imgId: 'hero-keyboard',
                title: '02｜巨型透明悬浮机械键盘终端', badge: '系列质感标杆', coral: true,
                meta: '<strong>镜头：</strong>高空俯冲鱼眼 · <strong>材质：</strong>冰蓝透明亚克力壳体（甚至折射出后方裤腿）、糖果色机械键帽、镀铬弹簧与微绿复古 CRT。键帽阵列 0.5 秒一眼认出。'
              }) +
              figCard({
                targetKey: 'fig.hero-headphones', imgId: 'hero-headphones',
                title: '03｜巨型透明头戴耳机 V2', badge: '标准发型标杆',
                meta: '<strong>镜头：</strong>极低超广角仰拍 · <strong>材质：</strong>完整米白皮革倒 U 头梁、厚实耳垫、透明亚克力音腔内铜色音圈与电橙/青绿导管、底部螺旋音频线。全系列哑光蓬松深棕短发基准。'
              }) +
              figCard({
                targetKey: 'fig.hero-coffee', imgId: 'hero-coffee',
                title: '04｜巨型透明手冲咖啡萃取装置', badge: '亲选 v1.1 版',
                meta: '<strong>镜头：</strong>斜角俯冲近景鱼眼 · <strong>材质：</strong>波纹铜金鹅颈壶、透明棱纹 V60 滤杯、发光琥珀分享壶、樱桃红镀铬双气压表底座与飞溅咖啡豆，神态与光影质感极具戏剧张力。'
              }) +
              figCard({
                targetKey: 'fig.hero-camera', imgId: 'hero-camera',
                title: '05｜复古透明单反相机大镜头', badge: 'v1.2 定稿',
                meta: '<strong>镜头：</strong>贴地正前方鱼眼怼镜 · <strong>材质：</strong>多层紫绿镀膜透明大镜头、暴露黄铜光圈齿轮、透明亚克力单反机身、亮橙胶卷导轨与彩虹 35mm 胶片飘带。'
              }) +
              figCard({
                targetKey: 'fig.hero-console', imgId: 'hero-console',
                title: '06｜透明复古掌机 AI 控制台', badge: '亲选 v1.1 版',
                meta: '<strong>镜头：</strong>高空斜角失重俯冲 · <strong>材质：</strong>100% 无裁切冰蓝透明掌机、珊瑚红十字键、亮漆糖果圆键、微绿像素屏、暴露金色电路板与双镀铬微型磁带仓。'
              }) +
            '</div>' +
          '</section>'
        );
      }
    },

    {
      id: 'page.ch6',
      group: '核心方法与实战',
      title: '第 6 讲｜两次真实翻车与硬核铁律',
      sections: [
        {
          id: 'sec.ch6.hp',
          title: '翻车 01：耳机 V1 → V2 与 0.5 秒原型轮廓铁律',
          searchText: '翻车 耳机 V1 V2 0.5秒原型轮廓铁律 倒U头梁 耳垫 双音箱 双重耳机'
        },
        {
          id: 'sec.ch6.hair',
          title: '翻车 02：Niji 8 发型质感避坑（纯黑直发 vs 哑光蓬松深棕）',
          searchText: '翻车 发型 straight jet-black 油亮 白高光环 贴头皮 matte fluffy dark-brown 哑光蓬松深棕'
        }
      ],
      render: function () {
        return (
          '<section data-wk-content="sec.ch6.hp">' +
            '<div class="bk-eyebrow">Lesson 06 · Real Failures Turned Into Rules</div>' +
            '<h1 class="bk-h1">比盲抄提示词更值钱的两条实战铁律</h1>' +
            '<p class="bk-lead">好的方法论往往不是凭空想出来的，而是从翻车现场提炼出来的。这一讲用交互式对比滑块，完整还原我们在制作过程中踩过的两个典型大坑，以及对应的精确解法。</p>' +

            '<h2 class="bk-h2">铁律 01｜<span class="bk-term" data-term="0.5秒原型轮廓铁律">0.5秒原型轮廓铁律</span></h2>' +
            '<p class="bk-p">第一版「声学外骨骼耳机」刚出图时，铜色音圈、透明玻璃和磁带的质感其实非常惊艳，但第一眼就暴露了致命缺陷：<strong>“图很棒，但我一开始没有意识到这是耳机。”</strong></p>' +
            '<p class="bk-p">原因很简单——为了追求外骨骼感，我们把两个大耳罩放到了膝盖前面，丢掉了耳机最不可替代的<strong>「倒 U 形头梁 ＋ 软皮革耳垫 ＋ 直接戴在头上」</strong>的经典剪影。在 V2 中强制加回完整头梁与耳垫，并淘汰掉出现“头上又戴了一副小耳机”的候选图，辨识度立刻拉满：</p>' +

            sliderWidget({
              widgetId: 'widget.slider-hp-v1-v2',
              title: '翻车修正对比 01：耳机 V1（缺头梁）⇄ 耳机 V2（0.5 秒认出）',
              leftImg: 'pit-hp-v1', rightImg: 'hero-headphones',
              leftLabel: '❌ V1：缺头梁，像双音箱', rightLabel: '✅ V2：倒U头梁，一眼认出',
              initial: 50,
              caption: '左右拖动滑块观察轮廓差异：机械结构可以极度夸张，但日常原型的核心剪影绝不能丢。'
            }) +
          '</section>' +

          '<section data-wk-content="sec.ch6.hair">' +
            '<h2 class="bk-h2">铁律 02｜Niji 8 千万别直接写 “straight jet-black（纯黑直发）”</h2>' +
            '<p class="bk-p">拿到真人照片后，第一轮校准时为了贴近亚洲黑发，把提示词改成了 <code>straight jet-black short hair</code>。结果 Niji 8 立刻套用了 90 年代老派校园动漫的油亮黑直发——<strong>头顶出现一圈刺眼白高光环、发丝死板贴头皮、甚至画出偏分油头感</strong>。</p>' +
            '<p class="bk-p">对照「耳机 V2」的理想发型，我们删掉了 <code>straight</code> 和 <code>jet-black</code>，改写为 <code>fluffy tousled dark-brown short hair with full airy textured bangs (soft matte dark-brown hair volume, no glossy white shine ring)</code>，柔和的空气蓬松感立刻回归：</p>' +

            sliderWidget({
              widgetId: 'widget.slider-hair-v1-v2',
              title: '翻车修正对比 02：油亮黑直发（v1.1）⇄ 哑光蓬松深棕（v1.2）',
              leftImg: 'pit-hair-v1', rightImg: 'hero-summit',
              leftLabel: '❌ straight jet-black 油亮贴头皮', rightLabel: '✅ matte fluffy dark-brown 蓬松哑光',
              initial: 50,
              cropTop: true,
              caption: '对比头顶发丝质感与高光处理：暖深棕哑光蓬松发在 Niji 8 90s OVA 风格下远比纯黑直发自然。'
            }) +
          '</section>'
        );
      }
    },

    {
      id: 'page.ch7',
      group: '工作台与沉淀',
      title: '第 7 讲｜发散实验室与内容切片',
      sections: [
        {
          id: 'sec.ch7.lab',
          title: '交互式 Niji 8 发散提示词配方器',
          searchText: '发散实验室 提示词配方器 Prompt Builder 自定义日常物件 镜头卡 材质后缀 --ar 2:3 --niji 8'
        },
        {
          id: 'sec.ch7.distribution',
          title: '从知识书母本向多平台切片（博客 / 小红书 / 抖音 / 动效）',
          searchText: '分享 传播 博客 小红书 抖音 图生视频 内容切片 避坑对比 评论区点单'
        }
      ],
      render: function () {
        return (
          '<section data-wk-content="sec.ch7.lab">' +
            '<div class="bk-eyebrow">Lesson 07 · Interactive Prompt Lab & Distribution</div>' +
            '<h1 class="bk-h1">发散实验室：随时组合你的下一张大片</h1>' +
            '<p class="bk-lead">把整套创作公式封装成下面的交互式配方器。你可以点选预设日常物件，也可以直接在输入框里填一个身边小物（比如 <code>espresso machine</code>、<code>electric scooter</code>、<code>cat backpack</code>），实时组装完整可跑的 Niji 8 提示词。</p>' +

            '<div class="bk-lab" id="bkPromptLab" data-wk-widget="widget.prompt-lab">' +
              '<div class="bk-lab-group">' +
                '<span class="bk-lab-label">01 选择日常物件（或在下方输入任意自定义物件英文/词组）</span>' +
                '<div class="bk-chips" data-group="prop">' +
                  '<button type="button" class="bk-chip active" data-val="an unmistakable, colossal transparent ice-blue acrylic mechanical keyboard rig with exposed colorful switches, chrome coil springs, braided neon cables, and a tiny retro mint-green CRT monitor">机械键盘终端</button>' +
                  '<button type="button" class="bk-chip" data-val="an unmistakable, colossal transparent acrylic electric bike frame revealing glowing emerald battery cells, exposed chrome drive gears, neon hydraulic hoses, and oversized translucent spoked wheels">复古电动单车</button>' +
                  '<button type="button" class="bk-chip" data-val="an unmistakable, colossal transparent crystal-dome astronaut pet carrier backpack housing a cozy glowing cushion, brass ventilation dials, coiled oxygen tubes, and a curious fluffy tabby cat peeking out">透明宇航猫包</button>' +
                  '<button type="button" class="bk-chip" data-val="an unmistakable, colossal transparent electric guitar synthesizer with clear acrylic hollow body revealing gleaming copper pickups, glowing cyan soundwave tubes, brass tuning pegs, and colorful coiled patch cables">透明电吉他合成器</button>' +
                  '<button type="button" class="bk-chip" data-val="an unmistakable, colossal transparent retro desk lamp & mechanical drafting arm dome housing luminous warm tungsten filaments, floating optical glass prisms, brass counterbalance gears, and coiled pastel power cords">透明机械台灯</button>' +
                '</div>' +
                '<input type="text" id="bkCustomProp" class="bk-custom-input" placeholder="或者自己输入一个日常物件（例如：hair dryer / turntable / mechanical watch），留空则使用上方选中项…" />' +
              '</div>' +

              '<div class="bk-lab-group">' +
                '<span class="bk-lab-label">02 选择极端镜头卡（提供 35% 视觉张力）</span>' +
                '<div class="bk-chips" data-group="camera">' +
                  '<button type="button" class="bk-chip active" data-val="Captured in an extreme high-angle plunging fisheye view lunging diagonally toward the lens, the foreground mechanical details swelling dramatically in perspective">高空俯冲鱼眼</button>' +
                  '<button type="button" class="bk-chip" data-val="Captured in an extreme low-angle wide fisheye view from ground level looking steeply upward, his near chunky sneaker and the colossal transparent device towering into the foreground">极低超广角仰拍</button>' +
                  '<button type="button" class="bk-chip" data-val="Crouching dynamically in a ground-level frontal fisheye perspective aiming the oversized transparent mechanism straight toward the camera lens">贴地正面怼镜</button>' +
                  '<button type="button" class="bk-chip" data-val="Carving mid-air in a steep Dutch-angle diagonal plunge with flowing jacket fabric and dynamic foreshortening">大斜角对角线俯冲</button>' +
                '</div>' +
              '</div>' +

              '<div class="bk-lab-group">' +
                '<span class="bk-lab-label">03 选择角色模式</span>' +
                '<div class="bk-chips" data-group="char">' +
                  '<button type="button" class="bk-chip active" data-val="One young adult East Asian man in his early twenties with 5.5-head stylized anime illustration proportions (friendly slightly rounded youthful face, not chibi), fluffy tousled dark-brown short hair with full airy textured bangs (soft matte dark-brown hair volume, no glossy white shine ring), thin silver-frame rectangular glasses with softly rounded corners, matte gunmetal-gray over-ear headphones resting around his neck, and a relaxed cheerful smile. He wears an unzipped cream-white zip-up blouson jacket with dark espresso collar lining and thin black shoulder stripe piping over a dark charcoal knit henley sweater, relaxed dark olive-brown cargo trousers, and chunky cream-and-espresso sneakers.">Jacky v1.2 标准版（耳机V2蓬松深棕发＋真人穿搭）</button>' +
                  '<button type="button" class="bk-chip" data-val="One young adult creator in their twenties with 5.5-head stylized anime illustration proportions, warm relaxed smile, wearing vivid retro streetwear techwear layers and chunky sneakers (replace with your own hair, glasses, and signature jacket)">通用分享填空版（适合发给读者自行替换）</button>' +
                '</div>' +
              '</div>' +

              '<pre class="bk-code-out" id="bkPromptOutput"></pre>' +
              '<div class="bk-lab-foot">' +
                '<span style="font-size:12px;color:var(--text-3);" id="bkPromptCopyHint">已自动拼接 90s OVA 分材质后缀与 --ar 2:3 --niji 8</span>' +
                '<button type="button" class="wk-pill-btn wk-btn-solid" id="bkPromptCopyBtn">一键复制完整 Prompt</button>' +
              '</div>' +
            '</div>' +
          '</section>' +

          '<section data-wk-content="sec.ch7.distribution">' +
            '<h2 class="bk-h2">如何把这本知识书自然切片到不同平台？</h2>' +
            '<p class="bk-p">不要在空白草稿纸上硬憋社媒文案。先把完整过程、真实翻车和思维框架沉淀在这本知识书里，后续去每个平台只是按受众胃口做“视角切片”：</p>' +
            '<ul class="bk-list">' +
              '<li><strong>深度长文 / 个人主页：</strong>直接用这本离线 HTML 知识书作为完整作品集与创作复盘，体现审美判断与工程化沉淀，而不是几张孤立的 AI 图。</li>' +
              '<li><strong>小红书高收藏图文：</strong>抽取第 4 讲的双子山原照变身反差做封面、第 5 讲的 6 套图做主展示、第 6 讲的两张翻车对比做“拉收藏核心页”，最后放第 7 讲的通用填空后缀。</li>' +
              '<li><strong>抖音 30 秒进阶短片：</strong>放弃“纯图＋音乐”，改成「3 秒原照反差钩子 → 6 图高燃快切 → 10 秒翻车对比口播（耳机缺头梁 & 黑直发踩坑）→ 评论区征集下一个日常物件」的互动结构。</li>' +
              '<li><strong>下一步动态实验：</strong>从第 5 讲挑 1 张最喜欢的标杆（例如机械键盘或耳机 V2），测试 5–8 秒真实图生视频，重点检查手指敲击、透明折射与面部稳定性。</li>' +
            '</ul>' +
          '</section>'
        );
      }
    },

    {
      id: 'page.memory',
      group: '工作台与沉淀',
      title: '附录｜书内规则记忆与术语表',
      sections: [
        {
          id: 'sec.memory.rules',
          title: '书内权威规则快照（派生自 references/）',
          searchText: '规则记忆 快照 references kb-record 术语表 概念解释'
        }
      ],
      render: function () {
        var termItems = Object.keys(GLOSSARY).map(function (k) {
          return '<tr><td><strong>' + k + '</strong></td><td>' + GLOSSARY[k] + '</td></tr>';
        }).join('');
        return (
          '<section data-wk-content="sec.memory.rules">' +
            '<div class="bk-eyebrow">Appendix · Book Memory Snapshot & Glossary</div>' +
            '<h1 class="bk-h1">书内规则记忆与核心术语表</h1>' +
            '<p class="bk-lead">下方卡片直接由本书工程的 <code>references/index.md</code> 与 <code>kb-record</code> 机器区块在构建期派生（<code>window.KB_MEMORY_SNAPSHOT</code>），集中汇总本轮 Midjourney Niji 8 风格探索沉淀的 6 条可复用规则与研究档案。</p>' +

            '<h2 class="bk-h2">当前已沉淀的书内规则与调研（Shareable Snapshot）</h2>' +
            '<div id="bkMemoryHost"></div>' +

            '<h2 class="bk-h2">核心视觉与方法术语表</h2>' +
            '<div class="bk-table-wrap">' +
              '<table class="bk-table">' +
                '<thead><tr><th style="width:190px;">术语</th><th>通俗解释与本书语境</th></tr></thead>' +
                '<tbody>' + termItems + '</tbody>' +
              '</table>' +
            '</div>' +
          '</section>'
        );
      }
    }
  ];

  var FIGURES = [
    { id: 'fig.niji8-packing', targetKey: 'fig.niji8-packing', pageId: 'page.ch1', contentId: 'sec.ch1.blog', imgId: 'niji8-packing', title: '官博基准 01｜Niji 8 复杂语义遵循（收拾行李）' },
    { id: 'fig.niji8-comic', targetKey: 'fig.niji8-comic', pageId: 'page.ch1', contentId: 'sec.ch1.blog', imgId: 'niji8-comic', title: '官博基准 02｜Niji 8 三格旅行漫画' },
    { id: 'fig.douyin-turntable', targetKey: 'fig.douyin-turntable', pageId: 'page.ch1', contentId: 'sec.ch1.douyin', imgId: 'douyin-turntable', title: '抖音风格复现 01｜巨型黑胶唱机' },
    { id: 'fig.douyin-boots', targetKey: 'fig.douyin-boots', pageId: 'page.ch1', contentId: 'sec.ch1.douyin', imgId: 'douyin-boots', title: '抖音风格复现 02｜双红靴与货物背包' },
    { id: 'fig.douyin-paint', targetKey: 'fig.douyin-paint', pageId: 'page.ch1', contentId: 'sec.ch1.douyin', imgId: 'douyin-paint', title: '抖音风格复现 03｜彩色颜料喷射器' },
    { id: 'fig.douyin-umbrella', targetKey: 'fig.douyin-umbrella', pageId: 'page.ch1', contentId: 'sec.ch1.douyin', imgId: 'douyin-umbrella', title: '抖音风格复现 04｜透明伞与机械轮靴' },
    { id: 'fig.real-photo', targetKey: 'fig.real-photo', pageId: 'page.intro', contentId: 'sec.intro.overview', imgId: 'real-photo', title: '上海双子山 4800cm 真实打卡原照' },
    { id: 'fig.exp-espresso', targetKey: 'fig.exp-espresso', pageId: 'page.ch2', contentId: 'sec.ch2.experiments', imgId: 'exp-espresso', title: '原创实验 01｜浓缩咖啡火箭背包咖啡师' },
    { id: 'fig.exp-camera', targetKey: 'fig.exp-camera', pageId: 'page.ch2', contentId: 'sec.ch2.experiments', imgId: 'exp-camera', title: '原创实验 02｜巨型透明胶片相机滑行者' },
    { id: 'fig.exp-weather', targetKey: 'fig.exp-weather', pageId: 'page.ch2', contentId: 'sec.ch2.experiments', imgId: 'exp-weather', title: '原创实验 03｜透明气象探测球与风速靴' },
    { id: 'fig.exp-vending', targetKey: 'fig.exp-vending', pageId: 'page.ch2', contentId: 'sec.ch2.experiments', imgId: 'exp-vending', title: '原创实验 04｜透明扭蛋贩卖机悬浮滑板' },
    { id: 'fig.hero-summit', targetKey: 'fig.hero-summit', pageId: 'page.ch5', contentId: 'sec.ch5.gallery', imgId: 'hero-summit', title: '01｜4800cm 双子山登顶探险包（v1.2）' },
    { id: 'fig.hero-keyboard', targetKey: 'fig.hero-keyboard', pageId: 'page.ch5', contentId: 'sec.ch5.gallery', imgId: 'hero-keyboard', title: '02｜巨型透明悬浮机械键盘终端（标杆）' },
    { id: 'fig.hero-headphones', targetKey: 'fig.hero-headphones', pageId: 'page.ch5', contentId: 'sec.ch5.gallery', imgId: 'hero-headphones', title: '03｜巨型透明头戴耳机 V2（标准发型标杆）' },
    { id: 'fig.hero-coffee', targetKey: 'fig.hero-coffee', pageId: 'page.ch5', contentId: 'sec.ch5.gallery', imgId: 'hero-coffee', title: '04｜巨型透明手冲咖啡萃取装置（v1.1）' },
    { id: 'fig.hero-camera', targetKey: 'fig.hero-camera', pageId: 'page.ch5', contentId: 'sec.ch5.gallery', imgId: 'hero-camera', title: '05｜复古透明单反相机大镜头（v1.2）' },
    { id: 'fig.hero-console', targetKey: 'fig.hero-console', pageId: 'page.ch5', contentId: 'sec.ch5.gallery', imgId: 'hero-console', title: '06｜透明复古掌机 AI 控制台（v1.1）' },
    { id: 'fig.pit-hp-v1', targetKey: 'fig.pit-hp-v1', pageId: 'page.ch6', contentId: 'sec.ch6.hp', imgId: 'pit-hp-v1', title: '反例对比：耳机 V1（缺少头梁）' },
    { id: 'fig.pit-hair-v1', targetKey: 'fig.pit-hair-v1', pageId: 'page.ch6', contentId: 'sec.ch6.hair', imgId: 'pit-hair-v1', title: '反例对比：油亮黑直发（v1.1）' }
  ];

  window.BK_BOOK_DATA = {
    sharedStyle: SHARED_STYLE,
    glossary: GLOSSARY,
    pages: PAGES,
    figures: FIGURES
  };
})();
