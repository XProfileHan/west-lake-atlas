# 西湖图志 · West Lake Atlas

在浏览器里俯瞰杭州西湖，沿苏堤靠近六座石桥，或把视角降到水面，看游船驶过倒影。四季和时段可以独立切换，方便在同一个位置比较晨雾、夕照与夜色。

![春日黄昏，夕阳落在苏堤压堤桥后方，湖面映出桥拱与两岸树木](docs/images/yadi-bridge-dusk.png)

**试试这个视角** 打开「景点」→「地标」→「压堤桥」，选择「春」和「黄昏」。保持镜头不动，切换到「清晨」，看看山间的雾和桥下的水光有什么变化。

## 探索西湖

- **看全湖** 从地图标记或景点索引进入 27 处地点，了解西湖十景、四条堤岸、湖中三岛和沿湖地标的位置关系。
- **看近景** 点击断桥、苏堤六桥、雷峰塔或保俶塔可以切换到近景。随时点右下角的「回到全湖」恢复初始视角。
- **看十景** 打开「景点」→「十景」，点击景名或地图标记。镜头会推向观景位置，拖动或缩放可以随时接管。苏堤春晓、曲院风荷、平湖秋月、断桥残雪依次切到春、夏、秋、冬，其他六景保留当前季节。
- **看苏堤春晓** 清晨的镜头朝向压堤桥南侧的御碑亭，透过桃花与柳丝可以看到碑上的「蘓隄春晓」。你也可以手动切换季节和时段，镜头会留在原地。
- **看曲院风荷** 从岳湖荷塘向南望，荷花背后是金沙堤上的玉带桥。保持机位切到秋天，看看花瓣落尽后露出的莲蓬。往北移动还能看到穿过荷塘的木曲桥。
- **看平湖秋月** 从湖面回望孤山，御书楼的暖光映在水中，保俶塔旁是一轮秋月。绕到楼后的水院，沿石桥望向月洞门，可以透过门洞看到外西湖。
- **看晨昏与月色** 苏堤春晓切到清晨，雷峰夕照和南屏晚钟切到黄昏，平湖秋月和三潭印月切到夜晚。其余景点沿用当前时段。
- **看四季** 春天看白堤桃花，夏天看苏堤绿荫，秋天看山林变色，冬天看屋檐积雪。每个季节都能切换清晨、白天、黄昏和夜晚，共有 16 种组合。
- **看游船** 荃桡号、玉津舫和宝石舫沿三条预设航线往返，驶近端点时会减速、转向。

<details>
<summary>手机预览 · 全湖、雷峰塔的清晨与夜晚</summary>

<p align="center">
  <img src="docs/images/lake-overview.png" width="31%" alt="手机竖屏下的西湖全景和景点标记">
  <img src="docs/images/leifeng-dawn.png" width="31%" alt="夏日清晨，雷峰塔与远山薄雾">
  <img src="docs/images/leifeng-night.png" width="31%" alt="同一机位下，夜晚亮灯的雷峰塔">
</p>

</details>

## 本地运行

准备好 Node.js 和 npm。项目已在 **Node.js 26.15.0** 和 **npm 11.21.3** 上验证。地形瓦片、路网和断桥模型随仓库提供，无需配置地图 API 密钥或启动后端服务。

```sh
git clone https://github.com/XProfileHan/west-lake-atlas.git
cd west-lake-atlas
npm ci
npm run dev
```

打开终端显示的本地地址，通常是 `http://localhost:5173/`。建议使用支持 WebGL 2 的浏览器。三维场景无法初始化时，页面会尝试显示二维地图。

## 自由视角

| 操作 | 鼠标与键盘 | 手机与平板 |
| --- | --- | --- |
| 平移 | 按住左键拖动 | 单指拖动 |
| 水平旋转 | 按住 `Shift` 和左键左右拖动 | 双指左右滑动 |
| 调整俯仰 | 按住 `Shift` 和左键上下拖动 | 双指上下滑动 |
| 缩放 | 滚轮或右下角的 `+` / `−` | 双指捏合或张开 |
| 恢复全景 | 点击「回到全湖」 | 轻触「回到全湖」 |

键盘还支持 `W` / `S` 前进和后退、`A` / `D` 左右移动、`E` 上升、`Q` 下降。移动时按住 `Shift` 加速。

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

## 代码导览

项目使用 React、Three.js、React Three Fiber 和 Drei 构建场景，使用 Vite 开发和打包。

| 想调整的内容 | 从这里开始 |
| --- | --- |
| 景点名称、位置和介绍 | [data.js](data.js) · [app.jsx](app.jsx) |
| 镜头和手势 | [FreeCamera.jsx](FreeCamera.jsx) · [mapInput.js](mapInput.js) |
| 四季、时段与山雾 | [landscape.jsx](landscape.jsx) · [timeOfDay.js](timeOfDay.js) · [Atmosphere.jsx](Atmosphere.jsx) |
| 高程、岸线与水面反射 | [terrain.js](terrain.js) · [Mountains.jsx](Mountains.jsx) · [water.js](water.js) |
| 景区路网与堤桥 | [scenicRoads.js](scenicRoads.js) · [Roads.jsx](Roads.jsx) · [BaiCauseway.js](BaiCauseway.js) · [bridges.js](bridges.js) |
| 苏堤春晓御碑亭与桃柳 | [SpringDawn.js](SpringDawn.js) |
| 曲院风荷、玉带桥与荷塘曲桥 | [LotusGarden.jsx](LotusGarden.jsx) · [Yudai.js](Yudai.js) |
| 平湖秋月水院、月色与倒影 | [AutumnMoon.js](AutumnMoon.js) · [Atmosphere.jsx](Atmosphere.jsx) · [water.js](water.js) |
| 山林、岸边树木与灌木 | [Woodland.jsx](Woodland.jsx) · [Groves.js](Groves.js) · [SuTrees.js](SuTrees.js) |
| 双塔、湖中三岛与游船 | [Landmarks.jsx](Landmarks.jsx) · [Cruises.jsx](Cruises.jsx) |

## 数据来源与使用说明

本项目用于景观浏览。为便于观察，场景对地形高度、道路宽度和建筑比例做了调整。部分景点位置为示意，光照和游船均由程序模拟。请勿将其用于实地导航或查询游船班次。

- **湖面、堤岸与道路** 地图数据 © [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，通过 [OpenFreeMap](https://openfreemap.org/) 矢量瓦片提取，瓦片采用 [OpenMapTiles](https://openmaptiles.org/) 数据结构。相关地理数据遵循 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)，见 [map-geometry.js](map-geometry.js)、[roads.json](roads.json) 和 [shoreline.json](shoreline.json)。
- **地形高程** [本地瓦片](public/terrain/) 来自 [Mapzen Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/)。全球高程数据来源包括美国地质调查局（USGS）的 SRTM 和 GMTED2010。详见 [Mapzen 地形数据来源与署名说明](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。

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
