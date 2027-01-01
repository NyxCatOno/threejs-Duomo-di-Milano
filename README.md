<h1 align="center"><img src="public/duomo.svg" width="36" alt=""> Duomo di Milano</h1>

<p align="center">
  <strong><a href="https://milano.luckyfish.app/?lang=1">Explore in 3D</a></strong> ·
  <a href="https://milano.luckyfish.app/?lang=0">繁體中文</a> ·
  <a href="https://milano.luckyfish.app/?lang=2">Italiano</a> ·
  <a href="#controls">Controls</a> ·
  <a href="#run-locally">Run locally</a> ·
  <a href="https://www.luckyfish.app/">luckyfish.app</a>
</p>

[![The west façade and marble spires seen from Piazza del Duomo](public/piazza.jpg)](https://milano.luckyfish.app/?view=1&hour=17.21&hold=1&lang=1)

Start in Piazza del Duomo, [walk through the bronze doors](https://milano.luckyfish.app/?view=7&walk=1&lang=1) and look up at the figures carved around the columns. From the nave, follow the side aisles to the stained glass or jump to the roof for a view between the spires.

The cathedral and its surroundings form one continuous Three.js scene. Choose from **147 viewpoints**, look up a spire by number, change the light and weather, or frame a 4K or 8K still. The viewer runs in the browser with WebGPU and a WebGL 2 fallback.

## A closer look

Each image opens its viewpoint in the live scene. All seven images on this page are renders from the project.

<table>
  <tr>
    <td width="50%" align="center">
      <a href="https://milano.luckyfish.app/?view=3&amp;hour=14&amp;hold=1&amp;lang=1"><img src="docs/images/nave.webp" alt="Ribbed vaults and carved capitals along the central nave"></a>
      <br><strong>03 · Navata centrale</strong><br>Central nave
    </td>
    <td width="50%" align="center">
      <a href="https://milano.luckyfish.app/?view=4&amp;hour=9&amp;hold=1&amp;lang=1"><img src="docs/images/terraces.webp" alt="The rooftop walkway between two rows of marble pinnacles"></a>
      <br><strong>04 · Terrazza centrale</strong><br>Rooftop terrace
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <a href="https://milano.luckyfish.app/?view=140&amp;hour=15&amp;hold=1&amp;lang=1"><img src="docs/images/glass.webp" alt="Narrative panels in the window of Saint James"></a>
      <br><strong>140 · San Giacomo</strong><br>Stained glass
    </td>
    <td width="50%" align="center">
      <a href="https://milano.luckyfish.app/?view=127&amp;hour=15&amp;hold=1&amp;lang=1"><img src="docs/images/floor.webp" alt="Red, dark and pale stone in the patterned nave floor"></a>
      <br><strong>127 · Tarsie</strong><br>Marble inlay
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <a href="https://milano.luckyfish.app/?view=135&amp;hour=15&amp;hold=1&amp;lang=1"><img src="docs/images/vestry.webp" alt="Carved reliefs above the north sacristy doorway"></a>
      <br><strong>135 · Sacrestia settentrionale</strong><br>North sacristy portal
    </td>
    <td width="50%" align="center">
      <a href="https://milano.luckyfish.app/?view=143&amp;hour=15&amp;hold=1&amp;lang=1"><img src="docs/images/monument.webp" alt="The Medici monument beneath the high window of the south transept"></a>
      <br><strong>143 · Monumento al Medeghino</strong><br>South transept
    </td>
  </tr>
</table>

## Controls

| Action | Desktop |
| --- | --- |
| Look around | Drag |
| Walk | W A S D, arrow up/down or click the floor |
| Move faster / zoom | Hold Shift / hold Z |
| Follow a walking route / stop | G / Esc |
| Switch between walking and flying | F |
| Rise / descend in flight | E / Q |
| Previous / next viewpoint | ← / → |
| Browse all views and search spires | Click the place name at bottom left |
| Play or pause time / jump to another hour | P / L |
| Cycle quality presets | M |
| Hide or restore controls / show help | H / ? |
| Save a PNG at the selected resolution | C |

On a touchscreen, drag to look around, use the left thumbstick to move and pinch to zoom. Open **?** for camera tools, sharing and project links. Settings include language, resolution, shadows, reflections, walking speed and visitor density.

## Run locally

Use Node.js 24 and npm. The repository includes the textures, compressed geometry and visitor assets needed to run the scene.

```sh
git clone https://github.com/NyxCatOno/Duomo-di-Milano.git
cd Duomo-di-Milano
npm ci
npm run dev -- --port 5186 --strictPort
```

Open [localhost:5186](http://127.0.0.1:5186/). Use a browser with hardware acceleration enabled. On slower devices, try the Performance preset in Settings.

| Command | Purpose |
| --- | --- |
| `npm test` | Check geometry, navigation, material dimensions and source records |
| `npm run build` | Type-check the project and generate the static site in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run check:render` | Exercise WebGPU, WebGL 2 and mobile layouts |
| `npm run check:camera` | Check PNG exports and camera controls |
| `node scripts/verify-resize.mjs` | Inspect the first frame after resolution changes while walking and turning |

Browser checks use a local Chrome installation and the development server on port 5186. Set `URL` to test another server. The optional photograph archive, local research pages and large exports are excluded from Git. The original-image decoding test runs when the archive is present. Asset generation and offline comparison scripts require their source files.

The live site serves `dist/` through [Cloudflare Workers static assets](wrangler.jsonc). The custom domain belongs to this deployment. Change the Worker name and domain before deploying a fork.

## Sources and scope

This is an independent, photo-referenced architectural study. The model uses metres. Unseen surfaces, individual sculptures, portions of the stained glass, underground rooms and surrounding façades remain approximate. The lighting is simulated. The reconstruction is unsuitable for surveying, conservation decisions or on-site navigation.

- [Photograph catalogue](references/sources.json) and [asset credits](public/credits.txt) identify authors, source pages, adaptations and licence terms.
- Street and building data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
- The visitor system and interface draw on [Atlantis](https://github.com/NyxCatOno/Atlantis). See the [applicable licence](public/visitors/LICENSE.txt) and [third-party notices](public/licenses.txt).

## 繁體中文

[從米蘭大教堂廣場開始](https://milano.luckyfish.app/?lang=0) · [步行入堂](https://milano.luckyfish.app/?view=7&walk=1&lang=0) · [屋頂露台](https://milano.luckyfish.app/?view=4&lang=0) · [作者網站](https://www.luckyfish.app/)

拖曳環顧，使用 WASD 或手機搖桿移動。按 G 開始導覽，Esc 停止，F 切換步行與飛行。點左下角景名可搜尋 147 個觀景點及尖塔編號。右上方可調整日照、天氣、畫質與行人數量，按 H 隱藏介面，按 C 拍攝。

這是依公開照片建立的建築研究模型。缺少多角度資料的造像、窗格、地下室和周邊立面仍有推估。上方每張圖都可以直接進入對應的 3D 視角。
