# 西湖图志 · West Lake Atlas

西湖图志是一个可以在浏览器里自由漫游的杭州西湖三维导览。从全湖地图选一处景点，镜头会带你靠近湖面、桥头或山间。你可以沿苏堤看六桥，也可以停在同一个位置，看看从清晨到夜晚，水里的倒影怎么变。

[本地运行](#quick-start) · [景点索引](#places) · [西湖十景](#ten-views) · [操作指南](#controls) · [构建与部署](#deployment) · [代码导览](#code) · [许可证](#license)

![三潭印月的项目截图。三座石塔点起烛光，月影落在湖上，右侧山间是雷峰塔](docs/images/three-pools-night.png)

**第一次游览**　打开「景点 → 十景 → 三潭印月」。镜头会停在小瀛洲南侧，自动切到秋夜。试着点一下「白天」，看看刚才透出烛光的石塔孔洞，再切回「夜晚」，观察月影和烛光怎样随波散开。

<a name="quick-start"></a>

## 本地运行

这是一个使用 **React、Three.js、React Three Fiber、Drei 和 Vite** 构建的前端项目。地形瓦片、湖岸和路网数据、断桥模型及音效都随仓库提供，无需地图 API 密钥或单独的后端服务。

本地验证环境为 Node.js 26.15.0 和 npm 11.21.3。

```sh
git clone https://github.com/XProfileHan/west-lake-atlas.git
cd west-lake-atlas
npm ci
npm run dev
```

打开终端显示的地址，通常是 `http://localhost:5173/`。三维视图需要浏览器支持 WebGL 2。若初始化失败，页面会尝试切换到二维地图，仍可平移、缩放和浏览景点介绍。

<a name="places"></a>

## 景点索引

点击左上角「景点」。首次打开时，「全部」会展开西湖十景。点击组名可收起当前组或展开另一组。想在全湖地图上找位置，可以直接点顶部分类，列表和地图标记会一起切换。

| 分类 | 数量 | 可浏览的地点 |
| --- | ---: | --- |
| 十景 | 10 | 从苏堤春晓到三潭印月，按[西湖十景](#ten-views)的顺序排列 |
| 堤岸 | 4 | 白堤、苏堤、杨公堤、赵公堤 |
| 三岛 | 3 | 小瀛洲、湖心亭、阮公墩 |
| 六桥 | 6 | 沿苏堤由南向北，依次是映波桥、锁澜桥、望山桥、压堤桥、东浦桥、跨虹桥 |
| 地标 | 9 | 断桥、孤山、光华复旦、最美转角、月波亭、集贤亭、雷峰塔、保俶塔、牡丹亭 |

![全湖地图和展开的景点索引，西湖十景按序号分两列排列](docs/images/place-index.png)

「全部」的列表收录 **32 处地点**。为减少遮挡，全湖地图默认只显示部分标记。选择带有近景的地点会自动移动镜头，其他地点会在列表里展开介绍。右下角的「回到全湖」可以随时返回总览。

在「地标」里选择「集贤亭」会切到夏季，沿青石小堤看荷花。选择「孤山」会来到孤山路南岸，沿树荫望向楼外楼和西泠印社。也可以从「光华复旦」的牌坊下看湖，在「最美转角」看悬铃木夹道，或在「月波亭」旁找树下的长椅。

<a name="ten-views"></a>

## 西湖十景

选择景名后，镜头会推向观景位置，季节和时段按下表切换。表中的「沿用」表示保留你刚才的设置。到达后仍可单独调整四季和清晨、白天、黄昏、夜晚，在同一机位比较 16 种组合。

| 序号 | 景名 | 季节 | 时段 | 看点 |
| ---: | --- | --- | --- | --- |
| 01 | 苏堤春晓 | 春 | 清晨 | 压堤桥南侧的御碑亭，晨雾中的桃花与垂柳 |
| 02 | 曲院风荷 | 夏 | 沿用 | 从岳湖荷塘看金沙堤上的玉带桥，切到秋天可见莲蓬 |
| 03 | 平湖秋月 | 秋 | 夜晚 | 孤山御书楼的灯影、临湖平台与保俶塔旁的明月 |
| 04 | 断桥残雪 | 冬 | 白天 | 向阳处露出的桥面，北侧石栏旁尚未融尽的积雪 |
| 05 | 柳浪闻莺 | 春 | 清晨 | 钱王祠附近的柳林，枝头的黄莺和鸟鸣 |
| 06 | 花港观鱼 | 春 | 白天 | 曲桥下成群的红鲤、池边的观鱼长廊和牡丹园 |
| 07 | 雷峰夕照 | 沿用 | 黄昏 | 从长桥隔湖西望，落日、雷峰塔与水面碎金 |
| 08 | 双峰插云 | 沿用 | 清晨 | 从湖上向西看，左侧南高峰、右侧北高峰在云带间显现 |
| 09 | 南屏晚钟 | 沿用 | 黄昏 | 净慈寺钟楼的悬槌、铜钟和渐渐远去的回声 |
| 10 | 三潭印月 | 秋 | 夜晚 | 三座石塔的五孔烛光与湖面月影 |

- **同一地点的两种看法**　选「十景 → 断桥残雪」会切到冬日雪景。选「地标 → 断桥」可以保留当前季节和时段，近看桥身。雷峰夕照与雷峰塔也可以这样对照。
- **听莺鸣和钟声**　进入柳浪闻莺或南屏晚钟后，点右侧扬声器暂停或恢复播放。离开该景点、回到全湖或把页面切到后台时，声音会暂停。
- **看游船**　荃桡号、玉津舫和宝石舫分别沿三条预设航线往返，驶近端点时减速、转向。

<details>
<summary>更多画面 · 压堤桥的黄昏与手机竖屏预览</summary>

选择「景点 → 六桥 → 压堤桥」，再选「春」和「黄昏」，可以看到夕阳映在桥拱下的水面上。

![春日黄昏，夕阳落在苏堤压堤桥后方，湖面映出桥拱与两岸树木](docs/images/yadi-bridge-dusk.png)

<p align="center">
  <img src="docs/images/lake-overview.png" width="31%" alt="手机竖屏下的西湖全景和景点标记">
  <img src="docs/images/leifeng-dawn.png" width="31%" alt="夏日清晨，雷峰塔与远山薄雾">
  <img src="docs/images/leifeng-night.png" width="31%" alt="同一机位下，夜晚亮灯的雷峰塔">
</p>

</details>

<a name="controls"></a>

## 操作指南

镜头移动途中，拖动或缩放就能接管视角。点击右侧的问号可查看操作提示。

| 操作 | 鼠标与键盘 | 手机与平板 |
| --- | --- | --- |
| 平移 | 按住左键拖动 | 单指拖动 |
| 水平旋转 | 按住 `Shift` 和左键左右拖动 | 双指左右滑动 |
| 调整俯仰 | 按住 `Shift` 和左键上下拖动 | 双指上下滑动 |
| 缩放 | 滚轮或右侧的 `+` / `−` | 双指捏合或张开 |
| 返回全景 | 点击「回到全湖」 | 轻触「回到全湖」 |

使用键盘时，`W` / `S` 前进和后退，`A` / `D` 左右移动，`E` 上升，`Q` 下降。按住 `Shift` 加速，按 `Esc` 收起景点索引或操作提示。

<a name="deployment"></a>

## 构建与部署

```sh
npm run build
npm run preview
```

构建产物位于 `dist/`，可以托管在静态文件服务器上。`npm run preview` 用于在本地检查构建结果。

如果站点部署在 `/west-lake-atlas/` 子路径下，使用下面的命令构建，让脚本、模型和地形瓦片都从该路径加载。

```sh
npm run build -- --base=/west-lake-atlas/
```

部署后如果能看到界面，却看不到断桥或听不到钟声，请先确认 `dist/` 中的模型、音频和 `terrain/` 目录已一并上传，再检查构建时的 `--base` 和实际访问路径是否一致。

<a name="code"></a>

## 代码导览

[app.jsx](app.jsx) 处理景点选择和季节、时段联动。[FreeCamera.jsx](FreeCamera.jsx) 负责镜头过渡，[landscape.jsx](landscape.jsx) 组装地形、湖面、建筑与植被。除断桥使用独立的 [GLB 模型](public/Duanqiao.glb) 外，石塔、亭阁、树木和游船等主要由代码生成。

| 想调整的内容 | 从这里开始 |
| --- | --- |
| 景点分类、名称、位置和介绍 | [PlaceIndex.jsx](PlaceIndex.jsx) · [data.js](data.js) · [app.jsx](app.jsx) |
| 镜头和手势 | [FreeCamera.jsx](FreeCamera.jsx) · [mapInput.js](mapInput.js) |
| 四季、时段与山雾 | [landscape.jsx](landscape.jsx) · [timeOfDay.js](timeOfDay.js) · [Atmosphere.jsx](Atmosphere.jsx) |
| 高程、岸线与水面反射 | [terrain.js](terrain.js) · [Mountains.jsx](Mountains.jsx) · [water.js](water.js) |
| 景区路网与堤桥 | [scenicRoads.js](scenicRoads.js) · [Roads.jsx](Roads.jsx) · [BaiCauseway.js](BaiCauseway.js) · [bridges.js](bridges.js) |
| 孤山路南岸、行道树和临街建筑 | [GushanRoad.js](GushanRoad.js) · [GushanFrontage.js](GushanFrontage.js) · [ShoreTrees.js](ShoreTrees.js) · [WillowGrove.js](WillowGrove.js) |
| 山林、岸边树木与灌木 | [Woodland.jsx](Woodland.jsx) · [Groves.js](Groves.js) · [SuTrees.js](SuTrees.js) |
| 集贤亭、光华复旦牌坊、最美转角和月波亭 | [ShoreBuildings.js](ShoreBuildings.js) · [ShoreTrees.js](ShoreTrees.js) · [AutumnMoon.js](AutumnMoon.js) · [ShoreViews.js](ShoreViews.js) |
| 双塔、湖中三岛与游船 | [Landmarks.jsx](Landmarks.jsx) · [Cruises.jsx](Cruises.jsx) |

<details>
<summary>按景名查找十景的模型和效果</summary>

| 场景 | 相关文件 |
| --- | --- |
| 苏堤春晓御碑亭与桃柳 | [SpringDawn.js](SpringDawn.js) |
| 曲院风荷、玉带桥与荷塘曲桥 | [LotusGarden.jsx](LotusGarden.jsx) · [Yudai.js](Yudai.js) |
| 平湖秋月水院、月色与倒影 | [AutumnMoon.js](AutumnMoon.js) · [Atmosphere.jsx](Atmosphere.jsx) · [water.js](water.js) |
| 断桥融雪、桥头亭榭与北里湖荷区 | [BrokenBridge.js](BrokenBridge.js) · [SnowPavilions.js](SnowPavilions.js) · [LotusGarden.jsx](LotusGarden.jsx) |
| 柳浪闻莺、临湖柳林与黄莺动作 | [WillowShore.js](WillowShore.js) · [WillowGrove.js](WillowGrove.js) · [Oriole.jsx](Oriole.jsx) |
| 花港观鱼、曲桥、观鱼廊与牡丹园 | [FlowerHarbor.js](FlowerHarbor.js) · [Peonies.js](Peonies.js) |
| 红鱼池、鱼群游动与水纹 | [FishPond.js](FishPond.js) · [FishWater.jsx](FishWater.jsx) · [RedCarp.js](RedCarp.js) |
| 雷峰夕照、塔身细节与湖面余晖 | [Landmarks.jsx](Landmarks.jsx) · [timeOfDay.js](timeOfDay.js) · [Atmosphere.jsx](Atmosphere.jsx) · [water.js](water.js) |
| 双峰插云、西侧山脊、北高峰山顶与云带 | [TwinPeaks.jsx](TwinPeaks.jsx) · [terrain.js](terrain.js) · [timeOfDay.js](timeOfDay.js) |
| 净慈寺、南屏晚钟与撞钟动作 | [JingciModel.js](JingciModel.js) · [Jingci.jsx](Jingci.jsx) · [app.jsx](app.jsx) |
| 三潭印月石塔、烛光与湖上月影 | [StonePagoda.js](StonePagoda.js) · [ThreePools.jsx](ThreePools.jsx) · [Atmosphere.jsx](Atmosphere.jsx) · [water.js](water.js) |

</details>

调整一处景点时，先在 [data.js](data.js) 找到对应的地点标识。例如三潭印月用 `moons`，平湖秋月用 `moon`。景点标记的位置和观景镜头的落点可以不同。修改后，建议分别从景点索引和地图标记进入，检查横竖屏取景，再切换时段并回到全湖。

## 数据来源与使用说明

本项目用于景观浏览。为便于观察，场景对地形高度、道路宽度和建筑比例做了调整。部分景点位置为示意，光照和游船均由程序模拟。请勿将其用于实地导航或查询游船班次。

- **湖面、堤岸与道路** 地图数据 © [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，通过 [OpenFreeMap](https://openfreemap.org/) 矢量瓦片提取，瓦片采用 [OpenMapTiles](https://openmaptiles.org/) 数据结构。相关地理数据遵循 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)，见 [map-geometry.js](map-geometry.js)、[roads.json](roads.json) 和 [shoreline.json](shoreline.json)。
- **地形高程** [本地瓦片](public/terrain/) 来自 [Mapzen Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/)。全球高程数据来源包括美国地质调查局（USGS）的 SRTM 和 GMTED2010。详见 [Mapzen 地形数据来源与署名说明](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。

<details>
<summary>建模参考、场景取舍与音效来源</summary>

- **孤山路南岸** 行道树和观湖空间参考[孤山路秋景实拍](https://tidenews.com.cn/tmh_news.html?id=67402430a4ef7d000197c946)。沿街以[西泠印社月洞门](https://www.thepaper.cn/newsDetail_forward_18947471)、[楼外楼](https://commons.wikimedia.org/wiki/File:Louwailou_Restaurant_in_Gushan_Road_02_2018-01.jpg)、[中山公园入口](https://maliyana.com/2015/2068.html)和[浙博孤山馆](https://www.sohu.com/a/905590562_179874)等为参照，重点表现面向湖岸的外观。建筑尺度和间距根据场景估绘，未还原完整院落和室内。
- **湖滨与孤山** [集贤亭](https://hznews.hangzhou.com.cn/wghz/content/2022-11/01/content_8388755.htm)和[光华复旦牌坊](https://www.sohu.com/a/389868582_733224)参考实景照片建模。[孤山路西泠桥一带](https://hznews.hangzhou.com.cn/wghz/content/2025-10/18/content_9105257.htm)保留临湖弯道和悬铃木。[月波亭](https://z.hangzhou.com.cn/011xhsy/content/2011-06/21/content_3773065.htm)位于平湖秋月西侧，亭旁的树形、长椅位置和铺地尺寸为估绘。
- **柳浪闻莺** 柳岸和御碑亭参考[杭州网的西湖申遗资料](https://z.hangzhou.com.cn/011xhsy/content/2011-06/21/content_3773102.htm)布置。为方便近景观察，黄莺的比例有所放大。[柳林鸟鸣](public/willow-orioles.mp3)由 OpenAI Sound 生成，经音量调整和淡入淡出处理后循环播放。
- **花港观鱼** 园内布局参考[杭州西湖博物馆的花港观鱼介绍](https://z.hangzhou.com.cn/2020/rwwhql/content/content_7733553.htm)和[杭州网的西湖十景资料](https://z.hangzhou.com.cn/2021/syjy/content/content_8149418.html)。小池岸线按园内桥位和园路估绘，鱼体比例与花朵大小为近景展示做了放大。
- **雷峰夕照** 取景参考[杭州网西湖申遗资料中的长桥视角](https://z.hangzhou.com.cn/011xhsy/content/2011-06/21/content_3773123.htm)。为让塔和落日同框，太阳的方位、高度和大小按画面设定，不随真实日期变化。
- **双峰插云** 参考[杭州网对湖上观景位置的介绍](https://hznews.hangzhou.com.cn/chengshi/content/2018-10/17/content_7082131_0.htm)取景。双峰周围的山脊从项目原有的高程图中取样，北高峰的发射塔和屋顶按[实景照片](https://www.sohu.com/a/592588183_349109)简化建模。云雾由程序模拟。
- **南屏晚钟** 寺院布局、三重飞檐和铜钟参考[杭州网西湖申遗资料](https://z.hangzhou.com.cn/011xhsy/content/2011-06/22/content_3774027.htm)、[杭州政协新闻网的钟楼介绍](https://www.hzzx.gov.cn/cshz/content/2017-01/05/content_6436827.htm)和[杭州文史网的实景照片](https://www.hangchow.org/index.php/base/news_show/cid/7738)。建筑比例和钟身铭文做了简化。[钟声音效](public/nanping-bell.mp3)由 OpenAI Sound 生成，经过降调、混响和淡出处理，敲击间隔按导览节奏设定。
- **三潭印月** 石塔形制、三塔间距与糊纸点烛的做法参考[杭州网对三潭管理人员的采访](https://hznews.hangzhou.com.cn/chengshi/content/2018-09/24/content_7072403_0.htm)和[杭州市档案馆资料](https://www.hzarchives.org.cn/info/6741)。三座石塔沿用地图上的三角形布局，塔身按导览比例放大，雕纹做了简化。月亮方位、远岸灯光和水面光斑为观景模拟。

</details>

<a name="license"></a>

## 许可证

西湖图志按内容分别授权。完整的项目署名和模型授权声明见 [NOTICE.txt](public/NOTICE.txt)，构建时会一并复制到 `dist/`。

| 内容 | 许可与署名 |
| --- | --- |
| 原创源码和配套文档文字，包括生成建筑、游船和植被的代码 | [MIT](LICENSE)，复制或分发软件及其实质性部分时请保留版权与许可声明。 |
| 独立提供的自制 3D 模型和贴图，目前为 [断桥模型](public/Duanqiao.glb) 及其内嵌贴图 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.zh-hans)，允许商用和改编。分享时请署名、提供来源和许可链接，并说明所做的修改。 |
| 第三方地图、高程数据和软件依赖 | 沿用各自的许可与署名要求。分享[项目截图](docs/images/)时请保留其中的地图数据署名。 |

引用原版断桥模型时，可使用以下署名。若修改过模型，请补充修改说明。

> [西湖图志 · 断桥模型](https://github.com/XProfileHan/west-lake-atlas/blob/main/public/Duanqiao.glb) © 2026 XProfileHan，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 许可。

## 反馈

欢迎通过 [Issues](https://github.com/XProfileHan/west-lake-atlas/issues) 反馈景点位置、建筑细节或交互问题。附上地点、季节、时段和截图，能帮助复现同一视角。
