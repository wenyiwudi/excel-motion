![Excel Motion · 一张 Excel，一句话，生成数据动画。](docs/cover.svg)

**[看五款动画](#五款动画)**　 · 　[安装到 Codex](#安装到-codex)　 · 　[下载示例表](excel-motion/assets/example.xlsx?raw=true)　 · 　[表格要求](#表格要求)　 · 　[常见问题](#常见问题)　 · 　[作者与许可](#作者与许可)

## 五款动画

同一张乐迷投票表，五种讲法。点击动图看完整有声样片。

<table>
<tr><th align="center">01　排名赛跑</th><th align="center">02　百人图</th><th align="center">03　构成变化</th><th align="center">04　总量拆解</th><th align="center">05　每月新增趋势</th></tr>
<tr><td align="center"><a href="excel-motion/assets/demo-01.mp4?raw=true"><img src="docs/01.gif" width="180" alt="排名赛跑"><br>谁反超了谁？</a><br><sub>41 秒 · 2–10 类</sub></td><td align="center"><a href="excel-motion/assets/demo-02.mp4?raw=true"><img src="docs/02.gif" width="180" alt="百人图"><br>每百票怎么分？</a><br><sub>37 秒 · 5 组</sub></td><td align="center"><a href="excel-motion/assets/demo-03.mp4?raw=true"><img src="docs/03.gif" width="180" alt="构成变化"><br>谁的占比在变？</a><br><sub>44 秒 · 2–6 类</sub></td><td align="center"><a href="excel-motion/assets/demo-04.mp4?raw=true"><img src="docs/04.gif" width="180" alt="总量拆解"><br>总数由谁贡献？</a><br><sub>39.5 秒 · 3–9 类</sub></td><td align="center"><a href="excel-motion/assets/demo-05.mp4?raw=true"><img src="docs/05.gif" width="180" alt="每月新增趋势"><br>哪月新增最多？</a><br><sub>36 秒 · 2–10 类</sub></td></tr>
</table>

样片使用 2026 年模拟投票数据，共 1,000 票。动图是加速节选。完整样片为小尺寸预览，正式导出为 **1080 × 1920 · 30 fps · MP4**。

## 安装到 Codex

[下载 Excel Motion 安装包](https://github.com/wenyiwudi/excel-motion/releases/latest/download/excel-motion.zip)，把 ZIP 文件拖进 Codex，发下面这句话。也可以用仓库的 **Code → Download ZIP** 下载完整项目。

```text
请从这个压缩包安装 excel-motion 到我的 Codex，检查环境，按需补齐依赖，再用内置样表生成 2 秒测试片并告诉我结果。
```

已安装同名 Skill 时请先核对版本。首次缺组件时需要网络和本机运行权限。安装完成后，新开对话试用。

## 三步生成第一条视频

1. **选表。** 拖入一份全年分类计数表，或直接用[乐迷投票示例表](excel-motion/assets/example.xlsx?raw=true)。
2. **选讲法。** 告诉 Codex 想看排名、占比还是每月新增。拿不准时让它按表格推荐。
3. **收视频。** Codex 先核对数字，再在本地渲染。想先试效果，可以加一句「只给我看关键帧」。

试试直接复制这句，不用另外准备表格。

```text
用 $excel-motion 读取内置乐迷投票模拟表，用 03 号做构成变化，重点看电子乐的占比。
```

换成自己的表时，可以这样说。

```text
用 $excel-motion 把这张表做成竖屏视频。表里是每月新增销量，单位是件。帮我挑一个模板，说明原因后直接生成。
```

<details>
<summary>展开查看另外四款样片的提示词</summary>

- 用 $excel-motion 读取内置乐迷投票模拟表，用 01 号做排名赛跑，看看电子乐什么时候冲到第一。
- 用 $excel-motion 读取内置乐迷投票模拟表，用 02 号做百人图，把爵士和古典合并到最后一组。
- 用 $excel-motion 读取内置乐迷投票模拟表，用 04 号拆解全年总票数，比较前两名。
- 用 $excel-motion 读取内置乐迷投票模拟表，用 05 号对比每月新增票数和电子乐当月新增。

</details>

## 表格要求

使用 **.xlsx** 文件。同一年完整 12 个月，2–10 个类别，每项是非负整数。下面截取示例表的三个月，实际要提供全年。

| 月份 | 电子 | 流行 | 摇滚 | 民谣 | 爵士 | 古典 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 2026-01 | 16 | 32 | 12 | 6 | 9 | 2 |
| 2026-02 | 27 | 51 | 38 | 13 | 14 | 8 |
| 2026-03 | 41 | 62 | 67 | 23 | 29 | 12 |

- **累计还是新增？** 例如 1 月有 16 票，2 月累计 27 票，2 月新增就是 11 票。表头没写清楚时，请在对话里说明。
- **月份横着排也能用。** 支持月份在行、月份在列、月份＋类别＋数值三列明细。每月每类只填一次。自动整理在内存中进行，保留原表。
- **类别名宜短。** 建议 1–3 个汉字。02 需要五组，六类要指定合并哪两类。图标数量可能按比例取整。输入区有公式时请先核算，另存数值副本。

## 常见问题

<details>
<summary>不确定该选几号，可以直接给表吗？</summary>

可以。比如示例表中月末领先的曲风换了三次，自动推荐 01。想比较每个月多了多少票，直接点名 05 即可。没有表时说「展示五款样片」，也能先选风格。

</details>

<details>
<summary>需要安装哪些软件？支持 Windows 吗？</summary>

需要可在本机运行命令的 Codex 和可用的 Node 20+，优先使用 Codex 运行时。Apple 芯片 Mac 已实测。Intel Mac、Windows x64 有适配，尚未真机验证。暂不支持 Windows ARM 原生环境。

有现成的浏览器、读表工具和 FFmpeg 时优先复用。缺少时由 Codex 调用配置脚本，使用系统 curl 和 tar，按需下载到用户缓存。安装失败时可以说「只检查 Excel Motion 环境，告诉我卡在哪一步」。

</details>

<details>
<summary>数据会上传吗？配乐会跟着数字变化吗？</summary>

读表和视频渲染脚本在本机运行，不会把表格上传到渲染服务。给 Codex 的文件和对话受你所用客户端的数据设置约束。每套模板使用固定原配乐，数据变化不会重新作曲。

</details>

## 作者与许可

原始动画设计、模板与配乐来自 [UltraMotion](https://github.com/sunsiyuan/ultramotion/tree/c9f38da661bac86d29a720460fda20c7e82d4f5f)，作者 **Siyuan Sun (Miles)**。保留 [UltraMotion 的 MIT 许可](excel-motion/assets/UltraMotion-LICENSE.txt)。

**Excel Motion** 由 [@wenyiwudi](https://github.com/wenyiwudi) 整理适配，负责 Excel 读表、模板推荐、数据文案、环境配置、渲染校验和 Codex Skill 封装。[查看模板对应关系与使用说明](excel-motion/SKILL.md)。
