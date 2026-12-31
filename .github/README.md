# 早八之前 · First Bell

[开始游戏](https://filelife.github.io/first-bell-columbia/) · [驾车快览](https://filelife.github.io/first-bell-columbia/drive.html) · [公园入口](https://filelife.github.io/first-bell-columbia/#spot=7&heading=354)

07:36，从南卡罗来纳州哥伦比亚市的 1600 Park Circle 出发，沿 Pickens Street 和 Greene Street 走到 Darla Moore 商学院。全程约 1,425 米。能赶上早八吗？

在支持 WebGL 2 的浏览器打开游戏，首次加载约 73 MB。选择「出发上课」参加计时挑战，也可以选择「自动漫游」或「驾车快览」自由看街景。驾车沿预设路线自动转向，最后一段换回步行。场景由浏览器实时渲染，建筑尺寸和绿化含目测估算，不能用于现实导航。

| 操作 | 按键 |
| --- | --- |
| 前进、后退、左右移动 | W / S / A / D |
| 奔跑、驾车临时加速 | Shift |
| 环顾、回正 | 鼠标拖动或 Q / E、空格 |
| 切换自动与手动 | F |
| 路线、暂停 | M、Esc |
| 驾车倍速、镜头 | R、C |

手机可通过屏幕按钮操作，拖动画面环顾。若画面卡顿，可在暂停菜单中选择流畅画质。

## 构建 3.9.0

安装 Node.js 和 Python 3，在仓库根目录运行以下命令。

```sh
npm install
npm run build
python3 build_pages.py
```

前两步生成可离线打开的 index.html 和开车版.html。最后一步从两份离线包提取并核对共用素材，生成 docs/index.html、docs/drive.html 和 docs/media/。GitHub Pages 从 main 分支的 /docs 发布。仓库已包含可部署的静态文件。无需启动后端或配置 API 密钥。

## 场景与素材

- [路线和建筑数据](../src/geo.json)与[外围数据](../src/surroundings.json)来自 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，按 ODbL 1.0 提供。数据提取脚本为 src/map.py 和 src/surroundings.py。
- [Three.js](https://github.com/mrdoob/three.js) 0.170.0、[EZ-Tree](https://github.com/dgreenheck/ez-tree)、Meshoptimizer 和 Basis Universal 的许可信息见游戏 HTML 及 src/assets。部分材质与 HDR 天空来自 [Poly Haven](https://polyhaven.com/license)。
- 车辆模型来自 [Mint](https://mint.gg/free-3d-models/collection/sedans/realistic)，人物、树木与街道设施来自 [Tevy](https://tevy.dev/models/casual-walker)。银色思域用程序建模。
- 游戏中的地图与街景按钮会打开 Google Maps。游戏画面未嵌入 Google 街景照片。
