import { advanceSun } from './dayCycle.ts';
import { capacity } from './itinerary.ts';
import { FramePacing } from './framePacing.ts';
import './style.css';
import {
  createElement,
  Sun,
  Cloud,
  CloudRain,
  Moon,
  Snowflake,
  Volume2,
  VolumeOff,
  SlidersHorizontal,
  Maximize,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  MousePointer2,
  Check,
  EyeOff,
  Pause,
  Play,
  Move3d,
  Minimize,
  Search,
  RotateCcw,
  Settings2,
  Camera,
  Link,
  CircleHelp,
  X,
  ArrowUp,
  ArrowDown,
  Footprints,
  Route,
  Square,
  Feather,
  Eye,
  type IconNode,
} from 'lucide';
import { MathUtils } from 'three/webgpu';
import { createEngine } from './engine.ts';
import { controls } from './navigation.ts';
import { views, sections } from './views.ts';
import { accents, movement, visitorsDefault, quality, profiles, preset } from './performance.ts';
import { ambience, precipitation } from './atmosphere.ts';
import { photograph } from './capture.ts';
import { mapped, spireView, type Spire } from './spires.ts';
import { registration } from './registration.ts';
import visitors from './people.ts';

const el = (id: string) => document.getElementById(id)!;
const canvas = document.querySelector('canvas')!;
const q = new URLSearchParams(location.search);
function number(name: string, defaultValue: number, min: number, max: number) {
  const v = Number(q.get(name));
  return q.has(name) && Number.isFinite(v) ? MathUtils.clamp(v, min, max) : defaultValue;
}
const initialLanguage = () => {
  let value = 0;
  try {
    value = Number(localStorage.getItem('milano.lang')) || 0;
  } catch {
    /* Optional storage */
  }
  return Math.round(number('lang', value, 0, 2));
};
const initial = initialLanguage();
const loadingStages = [
  ['準備場景', 'Preparing the scene', 'Preparazione della scena'],
  ['載入大理石與彩窗', 'Loading marble and stained glass', 'Caricamento di marmi e vetrate'],
  ['建立教堂與廣場', 'Building the cathedral and square', 'Creazione del Duomo e della piazza'],
  ['整理雕像與尖塔', 'Placing sculptures and spires', 'Posizionamento di statue e guglie'],
  ['準備光影與倒影', 'Preparing lights and reflections', 'Preparazione di luci e riflessi'],
  ['載入廣場行人', 'Loading visitors', 'Caricamento dei visitatori'],
  ['準備第一個視角', 'Preparing the first view', 'Preparazione della prima vista'],
];
function progress(stage: number) {
  document.querySelector('progress')!.value = [3, 13, 45, 64, 76, 83, 91][stage];
  el('loading-text').textContent = loadingStages[stage][initial] || loadingStages[stage][0];
}
async function start() {
  progress(0);
  const engine = await createEngine(canvas, progress);
  progress(5);
  const { renderer, camera, scene } = engine;
  const nav = controls(camera, canvas),
    sound = ambience(),
    weatherFX = precipitation(scene),
    render = quality(engine),
    people = await visitors(scene, number('elapsed', 0, 0, 3600));
  const { config } = render;
  if (q.has('mode')) config.mode = Math.round(number('mode', 2, 0, 3));
  if (q.has('population') || q.has('density')) config.pedestrians = true;
  if (q.has('population')) config.people = Math.round(number('population', 0, 0, capacity));
  if (q.has('density')) config.people = Math.round((capacity * number('density', 50, 0, 100)) / 100);
  if (q.has('pace')) config.speed = Math.round(number('pace', 100, 0, 160));
  const backend = 'isWebGPUBackend' in renderer.backend ? 'WebGPU' : 'WebGL 2';
  let reference = registration.find((s) => s.file === q.get('ref'));
  let selected = mapped.find((s) => s.id === Number(q.get('g')));
  let current = Math.round(number('view', reference?.view ?? 1, 1, views.length)) - 1;
  let date =
    /^\d{4}-\d\d-\d\d$/.test(q.get('date') || '') && Number.isFinite(Date.parse(q.get('date')!))
      ? q.get('date')!
      : (reference?.date ?? '2026-09-21');
  let hour = number('hour', reference?.hour ?? 9, 0, 23.999),
    paused = q.has('hold')
      ? q.get('hold') === '1'
      : Boolean(
          reference ||
          q.has('hour') ||
          q.has('fixed') ||
          matchMedia('(prefers-reduced-motion: reduce)').matches,
        ),
    weather = Math.round(number('weather', 0, 0, 6));
  let panel = '',
    capturing = false,
    muted = true,
    ev = 0,
    kelvin = 5500,
    focus = 25,
    stop = number('aperture', 8, 1.4, 16),
    vertical = false,
    depth = q.get('dof') === '1',
    af = true,
    size = 3840;
  let lang = initial;
  let expanded = false;
  const groupNames = [
    ['大教堂廣場', 'Piazza del Duomo'],
    ['西立面', 'West façade'],
    ['中殿', 'Central nave'],
    ['側廊', 'Side aisles'],
    ['聖所', 'Sanctuary'],
    ['翼廊', 'Transept'],
    ['露台', 'Rooftop terraces'],
    ['交叉穹頂', 'Crossing dome'],
    ['後殿', 'Apse'],
    ['米蘭街區', 'Milan'],
  ];
  const region = (id: number) => groupNames[id]?.[lang] || sections[id];
  const subtitle = (index: number) => {
    const labels: Record<number, string[]> = {
      0: ['米蘭大教堂廣場', 'Cathedral square'],
      1: ['大教堂正立面', 'Cathedral façade'],
      2: ['中央大殿', 'Central nave'],
      3: ['大教堂露台', 'Cathedral terraces'],
      4: ['金色聖母像', 'Golden Madonna'],
      6: ['中央大門', 'Main entrance'],
      114: ['廣場人物・背包', 'Portrait with backpack'],
      115: ['廣場人物・圍巾', 'Portrait with scarf'],
      142: ['梅迪奇紀念碑', 'Medici monument'],
      143: ['梅迪奇立像', 'Portrait of Gian Giacomo Medici'],
      144: ['和平寓意像', 'Allegory of Peace'],
      145: ['武備寓意像', 'Allegory of the Militia'],
      146: ['紀念碑頂飾', 'Monument crest'],
      147: ['維托里奧・埃馬努埃萊二世騎馬像', 'Equestrian monument'],
      148: ['石獅與青銅浮雕', 'Lions and bronze frieze'],
      149: ['北側拱廊', 'Northern porticoes'],
      150: ['南側拱廊', 'Southern porticoes'],
      151: ['卡爾米納蒂宮', 'Palazzo Carminati'],
      152: ['大教堂工坊大樓', 'Veneranda Fabbrica'],
      153: ['廣場石材嵌飾', 'Portaluppi’s paving'],
      154: ['艾曼紐二世迴廊入口', 'Galleria entrance'],
      155: ['V07 下層彩窗', 'V07 · Lower panels'],
      156: ['V36 下層彩窗', 'V36 · Lower panels'],
      157: ['V15 聖馬丁', 'V15 · Saint Martin'],
      158: ['聖巴多羅買像', 'Saint Bartholomew'],
      159: ['石雕的書與垂褶', 'The book and drapery'],
      160: ['聖巴多羅買側面', 'Bartholomew in profile'],
      161: ['廣場地鐵口與石嵌線', 'Metro stairs and stone inlay'],
      162: ['西側宮殿與廣場', 'Western palazzi'],
      163: ['紀念碑與雙側地鐵口', 'Monument and metro entrances'],
      164: ['投在束柱上的彩光', 'Light through stained glass'],
      165: ['束柱的多瓣石座', 'Lobed marble plinth'],
      166: ['V03 上段與窗飾', 'V03 · Upper lights'],
      167: ['V03 信望愛', 'V03 · Faith, hope and charity'],
      168: ['廣場揮手致意', 'A greeting on the square'],
      169: ['拱廊旁散步', 'A walk by the arcades'],
      170: ['抬頭望尖塔', 'Looking up at the spires'],
      171: ['指向聖母金像', 'Pointing to the Madonnina'],
      172: ['廣場側面跟拍', 'In profile on the square'],
    };
    const title = labels[index]?.[lang] || region(views[index].group);
    return title === views[index].name ? 'Milano · Italia' : title;
  };
  const t = (a: string, b: string, c: string) => [a, b, c][lang] || a;
  let toastTimer = 0;
  const timeText = () =>
    [Math.floor(hour), Math.floor(hour * 60 + 0.0001) % 60]
      .map((v) => String(v).padStart(2, '0'))
      .join(':');
  const side = document.querySelector('aside')!;
  const note = (str: string) => {
    el('toast').textContent = str;
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      el('toast').textContent = '';
    }, 1990);
  };
  const button = (id: string, icon: IconNode, title: string, callback: () => void, label = false) => {
    const btn = el(id);
    btn.replaceChildren(createElement(icon));
    if (label) btn.append(title);
    btn.title = title;
    btn.setAttribute('aria-label', title);
    btn.onclick = callback;
  };
  function sync() {
    const u = new URL(location.href);
    Object.entries({
      view: current + 1,
      date,
      hour: hour.toFixed(4),
      weather,
      hold: Number(paused),
      lang,
    }).forEach(([key, value]) => u.searchParams.set(key, String(value)));
    u.searchParams.delete('walk');
    if (!reference) u.searchParams.delete('ref');
    if (selected) u.searchParams.set('g', String(selected.id));
    else u.searchParams.delete('g');
    history.replaceState(null, '', u);
  }
  const share = async () => {
    sync();
    try {
      await navigator.clipboard.writeText(location.href);
      note(t('已複製觀景點網址', 'View link copied', 'Link copiato'));
    } catch {
      window.prompt('URL', location.href);
    }
  };
  let guided = false;
  function updateWalk() {
    guided = nav.touring;
    document.body.classList.toggle('guided', guided);
    const bar = el('walking');
    bar.hidden =
      !guided && (Boolean(selected || reference) || ![0, 1, 6, 8, 90, 92, 100].includes(current));
    button(
      'enter',
      guided ? Square : Route,
      guided
        ? t('停止步行', 'Stop walk', 'Ferma')
        : current === 100
          ? t('走向穹頂', 'Walk to dome', 'Verso la cupola')
          : t('步行入堂', 'Walk inside', 'Entra a piedi'),
      () => {
        if (capturing) return;
        if (nav.touring) nav.reset();
        else {
          open('');
          if (!nav.enter()) {
            visit(6);
            nav.enter();
          }
        }
        updateWalk();
        canvas.focus();
      },
      true,
    );
    el('hint').textContent = guided
      ? t('方向鍵或搖桿可接手', 'Steer to take over', 'Muoviti per riprendere il controllo')
      : window.matchMedia('(pointer: coarse)').matches
        ? t('搖桿移動 · 拖曳環顧', 'Joystick · Drag to look', 'Joystick · Trascina per guardare')
        : nav.walking
          ? t('WASD 移動 · 點地面前往', 'WASD · Click ground to walk', 'WASD · Clicca a terra')
          : t('WASD 移動 · Q / E 升降', 'WASD · Q / E to fly', 'WASD · Q / E per volare');
    el('move').dataset.mode = nav.walking ? 'walk' : 'fly';
  }
  function hints() {
    const container = el('hints');
    container.replaceChildren();
    const item = (keys: string[], label: string) => {
      const part = document.createElement('span');
      if (!keys.length) part.append(createElement(MousePointer2));
      for (const key of keys) {
        const k = document.createElement('kbd');
        k.textContent = key;
        part.append(k);
      }
      part.append(label);
      container.append(part);
    };
    item([], t('拖曳環顧', 'Look around', 'Guarda'));
    item(['W', 'A', 'S', 'D'], t('移動', 'Move', 'Muoviti'));
    if (nav.walking) item(['Z'], t('變焦', 'Zoom', 'Zoom'));
    else item(['Q', 'E'], t('升降', 'Down / Up', 'Scendi / Sali'));
    item(['Shift'], t('加速', 'Faster', 'Accelera'));
  }
  function caption() {
    el('count').textContent = selected
      ? 'G' + selected.id + '  /  GUGLIE'
      : String(current + 1).padStart(2, '0') + '  /  ' + views.length;
    const locationName = selected ? selected.title : views[current].name;
    el('caption').querySelector('strong')!.textContent = locationName;
    el('section').textContent = selected
      ? t('尖塔索引', 'Spire index', 'Indice delle guglie')
      : subtitle(current);
    el('caption').title = locationName;
    document.body.classList.toggle('on-foot', nav.walking);
    hints();
    button(
      'move',
      nav.walking ? Footprints : Feather,
      nav.walking
        ? t('步行 · 切換飛行', 'Walk · Switch to flight', 'A piedi · Vola')
        : t('飛行 · 切換步行', 'Flight · Switch to walk', 'Volo · Cammina'),
      () => {
        if (nav.toggle()) {
          caption();
          note(
            nav.walking ? t('步行', 'Walking', 'A piedi') : t('自由飛行', 'Free flight', 'Volo libero'),
          );
        } else note(t('請到空曠地面降落', 'Find open ground to land', 'Cerca uno spazio libero'));
      },
    );
    const modeName = document.createElement('span');
    modeName.textContent = nav.walking ? t('步行', 'Walk', 'A piedi') : t('飛行', 'Fly', 'Volo');
    el('move').append(modeName);
    el('rise').hidden = nav.walking;
    updateWalk();
  }
  function visit(i: number, update = true, spire?: Spire) {
    if (capturing) return;
    current = (i + views.length) % views.length;
    selected = spire;
    const v = spire ? spireView(spire) : views[current];
    if (update || spire) reference = undefined;
    if (reference) {
      const { y, z, mm, pitch, direction, width, height } = reference;
      const frameHeight = (36 * height) / Math.max(height, width);
      nav.go(
        { ...v, p: [0, y, z], target: [0, y + 30 * Math.tan(pitch), z - direction * 30], mm },
        frameHeight,
      );
    } else nav.go(v);
    focus = camera.position.distanceTo({ x: v.target[0], y: v.target[1], z: v.target[2] });
    const { subject } = views[current];
    if (
      !reference &&
      !spire &&
      config.pedestrians &&
      subject !== undefined &&
      config.people > subject
    ) {
      nav.portrait(subject, people.seconds);
    }
    adjust();
    caption();
    if (update) sync();
    open('');
    canvas.focus();
  }
  function hide() {
    if (panel) open('');
    el('ui').hidden = !el('ui').hidden;
    el('unhide').hidden = !el('ui').hidden;
  }
  let lastIcon: typeof Sun | undefined;
  function clock() {
    const state =
      weather === 4
        ? CloudRain
        : weather === 6
          ? Snowflake
          : weather
            ? Cloud
            : hour < 6 || hour > 19.5
              ? Moon
              : Sun;
    if (lastIcon !== state) {
      lastIcon = state;
      el('sun').replaceChildren(createElement(state));
    }
    const watch = document.querySelector('time')!;
    watch.textContent = timeText();
    watch.dateTime = date + 'T' + timeText();
    const playState = el('play-state');
    if (playState.dataset.paused !== String(paused)) {
      playState.dataset.paused = String(paused);
      playState.replaceChildren(createElement(paused ? Play : Pause));
    }
    el('clock').title = paused
      ? t('繼續日照 · P', 'Resume time · P', 'Riprendi · P')
      : t('暫停日照 · P', 'Pause time · P', 'Pausa · P');
    el('clock').setAttribute('aria-label', timeText() + ' · ' + el('clock').title);
  }
  function apply() {
    render.apply();
    for (const k of Object.keys(movement) as (keyof typeof movement)[]) nav.motion[k] = config[k];
    people.count(config.pedestrians ? config.people : 0);
    engine.invalidate();
    el('stats').hidden = !config.stats;
  }
  function adjust() {
    nav.correct = vertical || Boolean(reference?.corrected);
    engine.optics(depth, focus, stop, nav.mm, kelvin, af && !capturing);
  }
  let submissions = 0;
  function draw() {
    engine.draw(date, hour, weather, ev, capturing ? 500 : render.distance);
    if (diagnose) canvas.dataset.draws = String(++submissions);
  }
  async function photo() {
    if (capturing) return;
    capturing = true;
    nav.reset();
    adjust();
    note('PNG · 0%');
    try {
      await photograph(engine, size, draw, render.requestResize, (n) => note('PNG · ' + n + '%'));
      note('PNG · ' + size + ' × ' + (size * 9) / 16);
    } catch (err) {
      console.error(err);
      note(t('輸出失敗', 'Export failed', 'Esportazione fallita'));
    } finally {
      capturing = false;
      adjust();
    }
  }
  function open(name: string) {
    if (name && !nav.touring) nav.reset();
    panel = panel === name ? '' : name;
    side.hidden = !panel;
    side.dataset.panel = panel;
    const family = ['settings', 'visitors', 'motion', 'finishes'].includes(panel)
      ? 'settings'
      : panel === 'spires'
        ? 'views'
        : panel;
    document.body.dataset.panel = family;
    for (const id of ['views', 'caption', 'sky', 'settings', 'help', 'photo', 'brand']) {
      const active = (id === 'caption' ? 'views' : id === 'brand' ? 'info' : id) === family;
      el(id).setAttribute('aria-expanded', String(active));
      el(id).setAttribute('aria-controls', 'panel');
    }
    el('views').replaceChildren(createElement(family === 'views' ? ChevronDown : ChevronUp));
    side.classList.toggle('advanced', panel === 'settings' && expanded);
    if (!panel && side.contains(document.activeElement)) canvas.focus();
    document.body.classList.toggle('panel', !!panel);
    if (!panel) return;
    const content = el('content');
    content.replaceChildren();
    content.scrollTop = 0;
    const title = (v: string) => {
      document.querySelector('h2')!.textContent = v;
    };
    let target = content;
    const append = (tag: string, v: string, parent: HTMLElement = target) => {
      const node = document.createElement(tag);
      node.textContent = v;
      parent.append(node);
      return node;
    };
    const action = (v: string, fn: () => void) => {
      const node = append('button', v);
      node.className = 'action';
      node.onclick = fn;
      return node;
    };
    const select = (v: string, options: string[], index: number, fn: (i: number) => void) => {
      const label = append('label', v);
      const input = document.createElement('select');
      options.forEach((opt) => input.add(new Option(opt)));
      input.selectedIndex = index;
      input.onchange = () => fn(input.selectedIndex);
      label.append(input);
      return input;
    };
    const field = (v: string, type: string, val: string, fn: (s: string) => void) => {
      const label = append('label', v),
        input = document.createElement('input');
      input.type = type;
      input.value = val;
      label.append(input);
      input.oninput = () => fn(input.value);
      return input;
    };
    const range = (
      v: string,
      value: number,
      min: number,
      max: number,
      step: number,
      fn: (a: number) => void,
      format = (a: number) => String(a),
    ) => {
      const label = append('label', ''),
        labelText = append('span', v, label);
      const display = label.closest('.presets') ? append('output', '', labelText) : labelText;
      const show = (n: number) => {
        display.textContent = (display === labelText ? v + '  ' : '') + format(n);
      };
      show(value);
      const input = document.createElement('input');
      input.type = 'range';
      Object.assign(input, { min, max, step, value });
      label.append(input);
      input.oninput = () => {
        fn(+input.value);
        show(+input.value);
      };
      return input;
    };
    const check = (v: string, value: boolean, fn: (a: boolean) => void) => {
      const input = field(v, 'checkbox', '', () => fn(input.checked));
      input.checked = value;
      input.setAttribute('role', 'switch');
    };
    const refresh = () => {
      const last = panel;
      panel = '';
      open(last);
    };
    const searchable = (input: HTMLInputElement) => {
      const wrap = append('div', '');
      wrap.className = 'finder';
      input.setAttribute('aria-label', input.placeholder);
      wrap.append(createElement(Search), input);
      const list = append('div', '');
      list.className = 'menu';
      input.onkeydown = (e) => {
        if (e.key === 'Enter' && !e.isComposing) list.querySelector('button')?.click();
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          list.querySelector('button')?.focus();
        }
      };
      if (matchMedia('(pointer:fine)').matches) input.focus({ preventScroll: true });
      return list;
    };
    if (panel === 'spires') {
      title(t('尖塔索引', 'Spire index', 'Indice delle guglie'));
      action(t('返回觀景點', 'Back to views', 'Torna alle viste'), () => open('views'));
      append(
        'p',
        t(
          '依官方地圖標示 115 處。塔位、雕像姿態及背面為推估。G39 依修復紀錄保留空座。',
          '115 official entries. Positions, poses and backs are inferred. G39 shows the documented empty plinth during restoration.',
          '115 voci ufficiali. Posizioni, pose e retro sono stimati. G39 mostra il basamento vuoto durante il restauro.',
        ),
      );
      if (selected) {
        const link = document.createElement('a');
        link.textContent = 'G' + selected.id + ' · ' + selected.title + ' ↗';
        link.href = selected.source;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        content.append(link);
      }
      const input = document.createElement('input');
      input.id = 'search';
      input.type = 'search';
      input.placeholder = t(
        '輸入編號或名稱，例如 G57',
        'Number or name, e.g. G57',
        'Numero o nome, es. G57',
      );
      const list = searchable(input);
      const filter = () => {
        list.replaceChildren();
        const term = input.value.trim().toUpperCase();
        mapped.forEach((s) => {
          const code = 'G' + s.id;
          if (
            term &&
            !(/^[G]?\d+$/.test(term)
              ? s.id === Number(term.replace('G', ''))
              : s.title.toUpperCase().includes(term))
          )
            return;
          const item = append('button', '', list);
          item.className = 'place' + (selected === s ? ' selected' : '');
          append('span', code, item);
          const copy = append('div', '', item);
          append('b', s.title, copy);
          if (selected === s) {
            item.setAttribute('aria-current', 'true');
            item.append(createElement(Check));
          }
          item.onclick = () => visit(current, true, s);
        });
        if (!list.childElementCount)
          append('p', t('查無此編號或名稱', 'No matches', 'Nessun risultato'), list);
      };
      input.oninput = filter;
      filter();
    } else if (panel === 'views') {
      title(t('觀景點', 'Viewpoints', 'Punti di vista'));
      const spireIndex = action(
        t('尖塔索引', 'Spire index', 'Indice delle guglie') + '   ·   115   ↗',
        () => open('spires'),
      );
      spireIndex.id = 'spires';
      const input = document.createElement('input');
      input.id = 'search';
      input.type = 'search';
      input.placeholder = t('搜尋編號、地點或區域', 'Search number or place', 'Cerca numero o luogo');
      const list = searchable(input);
      const groups = [
        '廣場 外觀 piazza square',
        '西立面 大門 facade portal',
        '中殿 主殿 室內 nave',
        '側廊 彩窗 aisle',
        '祭壇 管風琴 地下 墓室 crypt altar',
        '翼廊 transept',
        '屋頂 階梯 露台 roof stairs',
        '金色聖母 塔尖 spire',
        '後殿 彩窗 apse glass',
        '周邊 城市 米蘭 拱廊 王宮 紀念碑 city gallery monument',
      ];
      function filter() {
        list.replaceChildren();
        views.forEach((v, i) => {
          if (
            ![
              i + 1,
              v.name,
              sections[v.group],
              subtitle(i),
              groups[v.group],
              i === 2 ? '中殿 nave' : '',
            ]
              .join(' ')
              .toLowerCase()
              .includes(input.value.trim().toLowerCase())
          )
            return;
          const item = append('button', '', list);
          item.className = 'place' + (i === current ? ' selected' : '');
          append('span', String(i + 1).padStart(2, '0'), item);
          const copy = append('div', '', item);
          append('b', v.name, copy);
          append('small', subtitle(i), copy);
          if (current === i && !selected) {
            item.setAttribute('aria-current', 'true');
            item.append(createElement(Check));
          }
          item.onclick = () => visit(i);
        });
        if (!list.childElementCount)
          append('p', t('找不到觀景點', 'No views found', 'Nessun risultato'), list);
      }
      input.oninput = filter;
      filter();
      action(t('複製目前機位網址', 'Copy view link', 'Copia link'), share);
    } else if (panel === 'sky') {
      title(t('米蘭日照', 'Milan light', 'Luce di Milano'));
      field(t('日期', 'Date', 'Data'), 'date', date, (v) => {
        if (v) {
          date = v;
          clock();
          sync();
        }
      });
      const dial = range(
        'Milano',
        Math.round(hour * 60),
        0,
        1439,
        1,
        (v) => {
          hour = v / 60;
          paused = true;
          clock();
          play.textContent = playTitle();
          sync();
        },
        timeText,
      );
      const playTitle = () =>
        paused ? t('播放日夜循環', 'Run daylight cycle', 'Avvia ciclo') : t('暫停', 'Pause', 'Pausa');
      const play = action(playTitle(), () => {
        paused = !paused;
        clock();
        play.textContent = playTitle();
        sync();
      });
      dial.id = 'dial';
      const cycles = [150, 300, 600, 1200, 86400];
      select(
        t('日夜循環', 'Day cycle', 'Ciclo giorno e notte'),
        ['2.5 min', '5 min', '10 min', '20 min', '24 h'],
        cycles.indexOf(config.cycle),
        (i) => {
          config.cycle = cycles[i];
          apply();
        },
      );
      select(
        t('天氣', 'Weather', 'Meteo'),
        [
          t('晴朗', 'Clear', 'Sereno'),
          t('多雲', 'Cloudy', 'Nuvoloso'),
          t('陰天', 'Overcast', 'Coperto'),
          t('薄霧', 'Mist', 'Nebbia'),
          t('雨天', 'Rain', 'Pioggia'),
          t('雨後', 'After rain', 'Dopo la pioggia'),
          t('下雪', 'Snow', 'Neve'),
        ],
        weather,
        (i) => {
          weather = i;
          clock();
          sync();
        },
      );
    } else if (panel === 'settings') {
      title(t('探索設定', 'Settings', 'Impostazioni'));
      const choose = (mode: number) => {
        if (config.mode === mode) return;
        config.mode = mode;
        if (mode === 3) config.auto = false;
        config.scale = 0;
        config.shadow = 0;
        config.detail = 0;
        apply();
        refresh();
      };
      const options = append('div', '');
      options.className = 'render-modes';
      const fixed = config.mode === 3 || !config.auto;
      function scaleMode(adaptive: boolean, name: string, description: string) {
        const tab = append('button', '', options);
        append('span', name, tab);
        append('small', description, tab);
        tab.dataset.adaptive = String(adaptive);
        tab.setAttribute('aria-pressed', String(fixed !== adaptive));

        tab.onclick = () => {
          if (config.auto === adaptive && config.mode !== 3) return;
          if (adaptive && config.mode === 3) config.mode = 2;
          config.auto = adaptive;
          apply();
          refresh();
        };
      }
      scaleMode(
        false,
        t('電影級', 'Cinematic', 'Cinema'),
        t('維持解析度', 'Keep resolution', 'Risoluzione fissa'),
      );
      scaleMode(
        true,
        t('效能', 'Performance', 'Prestazioni'),
        t('動態解析度 · 60 FPS', 'Adaptive · 60 FPS', 'Adattiva · 60 FPS'),
      );
      const presets = append('div', '');
      presets.className = 'presets';
      target = append('section', '', presets);
      const peopleLabel = t('廣場行人', 'Visitors', 'Visitatori');
      const visitorsControl = range(
        peopleLabel,
        Math.round((config.people * 100) / capacity),
        0,
        100,
        1,
        (value) => {
          config.people = Math.round((value * capacity) / 100);
          config.pedestrians = true;
          for (const btn of crowds.querySelectorAll('button'))
            btn.setAttribute('aria-pressed', String(Number(btn.dataset.people) === value));
          apply();
        },
        (v) => v + '% · ' + Math.round((v * capacity) / 100),
      );
      visitorsControl.id = 'density';
      const crowds = append('div', '');
      crowds.className = 'choices';
      [t('無人', 'Empty', 'Nessuno'), '50%', t('滿額', 'Full', 'Tutti')].forEach((name, i) => {
        const count = [0, 50, 100][i];
        const btn = append('button', name, crowds);
        btn.dataset.people = String(count);
        btn.setAttribute(
          'aria-pressed',
          String(count === Math.round((config.people * 100) / capacity)),
        );
        btn.onclick = () => {
          visitorsControl.value = String(count);
          visitorsControl.dispatchEvent(new Event('input'));
        };
      });
      target = append('section', '', presets);
      const qualityLabel = t('畫質預設', 'Quality preset', 'Qualità');
      const levels = [0, 4, 1, 2, 3];
      const choice = range(
        qualityLabel,
        levels.indexOf(config.mode) * 25,
        0,
        100,
        25,
        () => {},
        (v) => profiles[levels[v / 25]] + ' · ' + v + '%',
      );
      choice.id = 'quality';
      choice.onchange = () => choose(levels[+choice.value / 25]);
      const choices = append('div', '');
      choices.className = 'choices';
      [0, 1, 2, 3].forEach((i) => {
        const btn = append(
          'button',
          [
            t('省電', 'Low', 'Base'),
            t('高', 'High', 'Alta'),
            t('極高', 'Ultra', 'Ultra'),
            t('電影', 'Film', 'Film'),
          ][i],
          choices,
        );
        btn.dataset.quality = String(i);
        btn.setAttribute('aria-pressed', String(i === config.mode));
        btn.onclick = () => choose(i);
      });
      target = content;
      const shortcuts = append('div', '');
      shortcuts.className = 'shortcuts';
      for (const [id, label, icon] of [
        ['finishes', t('建築光影與材質', 'Architecture & light', 'Architettura e luce'), Sun],
        ['motion', t('步行與視角', 'Movement & camera', 'Movimento e vista'), Move3d],
        ['visitors', t('廣場動態', 'Piazza activity', 'Vita in piazza'), Footprints],
      ] as const) {
        const item = append('button', '', shortcuts);
        item.append(createElement(icon), label, createElement(ChevronRight));
        item.onclick = () => open(id);
      }
      const fold = append('div', '');
      fold.className = 'fold';
      const advanced = append('button', t('進階設定', 'Advanced', 'Avanzate'), fold);
      advanced.id = 'advanced-toggle';
      advanced.append(createElement(ChevronDown));
      advanced.setAttribute('aria-controls', 'advanced-panel');
      advanced.setAttribute('aria-expanded', String(expanded));
      const reset = append('button', t('重設', 'Reset', 'Ripristina'), fold);
      reset.prepend(createElement(RotateCcw));
      reset.onclick = () => {
        Object.assign(config, accents, movement, visitorsDefault, {
          scale: 0,
          shadow: 0,
          detail: 0,
          stats: false,
          cycle: 300,
          extended: true,
          auto: !q.has('fixed'),
        });
        apply();
        refresh();
      };
      const advancedPanel = append('div', '');
      advancedPanel.id = 'advanced-panel';
      advancedPanel.hidden = !expanded;
      advanced.onclick = () => {
        expanded = !expanded;
        side.classList.toggle('advanced', expanded);
        advancedPanel.hidden = !expanded;
        advanced.setAttribute('aria-expanded', String(expanded));
        if (expanded && matchMedia('(max-width:759px)').matches) content.scrollTop = fold.offsetTop;
        else content.scrollTop = 0;
      };
      const top = append('div', '');
      top.className = 'quick-settings';
      content.insertBefore(top, advancedPanel);
      target = top;
      select(t('語言', 'Language', 'Lingua'), ['繁體中文', 'English', 'Italiano'], lang, (i) => {
        lang = i;
        try {
          localStorage.setItem('milano.lang', String(i));
        } catch {
          /* Optional preferences */
        }
        sync();
        setup();
        refresh();
      });

      check(t('效能資訊', 'Frame statistics', 'Statistiche'), config.stats, (v) => {
        config.stats = v;
        apply();
      });

      const budget = preset[config.mode];
      target = append('section', '', advancedPanel);
      append('h3', t('渲染與光影', 'Rendering & lighting', 'Rendering e luce'));
      range(
        t('解析度', 'Scale', 'Scala'),
        config.scale || budget.scale,
        50,
        125,
        5,
        (v) => {
          config.scale = v;
          apply();
        },
        (v) => v + '%',
      );
      const shadows = [0, 1024, 1536, 2048, 3072, 4096];
      select(
        t('陰影', 'Shadows', 'Ombre'),
        shadows.map((n) => (n ? String(n) : t('自動', 'Auto', 'Auto'))),
        shadows.indexOf(config.shadow),
        (i) => {
          config.shadow = shadows[i];
          apply();
        },
      );
      range(
        t('細節距離', 'Detail', 'Dettaglio'),
        config.detail || budget.detail,
        25,
        400,
        1,
        (v) => {
          config.detail = v;
          apply();
        },
        (v) => v + ' m',
      );
      check(
        t('地坪與雨後倒影', 'Floor & rain reflections', 'Riflessi sul suolo'),
        config.mirror,
        (v) => {
          config.mirror = v;
          apply();
        },
      );
      target = append('section', '', advancedPanel);
      append('h3', t('視角與動態', 'View & movement', 'Vista e movimento'));
      check(t('顯示幀時間及超時', 'Show frame times', 'Tempi dei fotogrammi'), config.extended, (v) => {
        config.extended = v;
        apply();
      });
      range(
        t('步行速度', 'Walking speed', 'Velocità a piedi'),
        config.walking,
        25,
        200,
        5,
        (v) => {
          config.walking = v;
          apply();
        },
        (v) => v + '%',
      );
      range(
        t('動作速度', 'Visitor speed', 'Velocità visitatori'),
        config.speed,
        0,
        160,
        5,
        (v) => {
          config.speed = v;
          apply();
        },
        (v) => v + '%',
      );
      action(t('全螢幕', 'Fullscreen', 'Schermo intero'), () => el('expand').click());
      action(t('操作說明', 'Controls', 'Comandi'), () => open('help'));
      target = content;
    } else if (panel === 'motion') {
      title(t('步行與視角', 'Movement & camera', 'Movimento e vista'));
      action(t('← 探索設定', '← Settings', '← Impostazioni'), () => open('settings'));
      const entries = [
        ['walking', t('步行速度', 'Walking speed', 'Velocità a piedi')],
        ['flight', t('飛行速度', 'Flight speed', 'Velocità di volo')],
        ['sensitivity', t('拖曳靈敏度', 'Look sensitivity', 'Sensibilità')],
        ['sway', t('步伐起伏', 'Head bob', 'Oscillazione del passo')],
      ] as const;
      for (const [k, label] of entries)
        range(
          label,
          config[k],
          k === 'sway' ? 0 : 25,
          k === 'sway' ? 150 : 200,
          5,
          (v) => {
            config[k] = v;
            apply();
          },
          (v) => v + '%',
        );
      append(
        'p',
        t(
          '裝置已開啟減少動態效果時，步伐起伏會停用。',
          'Reduced motion disables head bob.',
          'Movimento ridotto disattiva l’oscillazione.',
        ),
      );
      action(t('還原此頁預設值', 'Reset this page', 'Ripristina questa pagina'), () => {
        Object.assign(config, movement);
        apply();
        refresh();
      });
    } else if (panel === 'finishes' || panel === 'visitors') {
      const plaza = panel === 'visitors';
      title(
        plaza
          ? t('廣場動態', 'Piazza activity', 'Vita in piazza')
          : t('建築光影與材質', 'Architecture & light', 'Architettura e luce'),
      );
      action(t('← 探索設定', '← Settings', '← Impostazioni'), () => open('settings'));
      if (plaza) {
        check(t('顯示行人', 'Show visitors', 'Mostra passanti'), config.pedestrians, (v) => {
          config.pedestrians = v;
          apply();
        });
        range(
          t('人物精細距離', 'Portrait detail', 'Dettaglio volti'),
          config.portraits,
          8,
          60,
          2,
          (v) => {
            config.portraits = v;
            apply();
          },
          (v) => v + ' m',
        );
        range(t('廣場行人', 'Visitors', 'Visitatori'), config.people, 0, capacity, 1, (v) => {
          config.people = v;
          apply();
        });
        range(
          t('動作速度', 'Motion speed', 'Velocità'),
          config.speed,
          0,
          160,
          5,
          (v) => {
            config.speed = v;
            apply();
          },
          (v) => v + '%',
        );
        check(t('抬頭觀賞與指向教堂', 'Look up and point', 'Sguardi e gesti'), config.look, (v) => {
          config.look = v;
          apply();
        });
        append(
          'p',
          t(
            '速度設為 0 可定格行人。暫停日照時，行人仍會走動。',
            'Set speed to 0 to freeze visitors. Solar time is independent.',
            'Imposta la velocità a 0 per fermare i passanti. La luce è indipendente.',
          ),
        );
      } else {
        const levels = [1, 2, 4, 8, 16];
        select(
          t('石材與玻璃斜角過濾', 'Anisotropic filtering', 'Filtro anisotropico'),
          levels.map((i) => i + '×'),
          levels.indexOf(config.filter),
          (i) => {
            config.filter = levels[i];
            apply();
          },
        );
        const adjustments = [
          ['haze', t('空氣霧度', 'Atmospheric haze', 'Foschia')],
          ['relief', t('石材凹凸', 'Marble relief', 'Rilievo del marmo')],
          ['glass', t('彩窗透光', 'Glass transmission', 'Luce delle vetrate')],
          ['lantern', t('柱廊補光', 'Pier lighting', 'Luce dei pilastri')],
          ['occlusion', t('接觸陰影', 'Contact shading', 'Ombre di contatto')],
          ['glow', t('高光暈染', 'Highlight bloom', 'Alone luminoso')],
          ['street', t('廣場路燈', 'Street lamps', 'Lampioni')],
          ['shop', t('櫥窗與室內燈光', 'Window lighting', 'Luci delle vetrine')],
          ['granite', t('廣場石材凹凸', 'Paving relief', 'Rilievo della piazza')],
        ] as const;
        adjustments.forEach(([key, label]) =>
          range(
            label,
            config[key],
            0,
            180,
            5,
            (v) => {
              config[key] = v;
              apply();
            },
            (v) => v + '%',
          ),
        );
        check(
          t('地坪與雨後倒影', 'Floor & rain reflections', 'Riflessi sul suolo'),
          config.mirror,
          (v) => {
            config.mirror = v;
            apply();
          },
        );
      }
      action(t('還原此頁預設值', 'Reset this page', 'Ripristina questa pagina'), () => {
        Object.assign(config, plaza ? visitorsDefault : accents);
        apply();
        refresh();
      });
    } else if (panel === 'photo') {
      title(t('建築攝影', 'Photography', 'Fotografia'));
      const focal = [14, 24, 35, 50, 85, 135];
      if (!focal.includes(nav.mm)) focal.unshift(nav.mm);
      select(
        t('焦距', 'Lens', 'Obiettivo'),
        focal.map((v) => v.toFixed(0) + ' mm'),
        focal.indexOf(nav.mm),
        (i) => {
          nav.lens = focal[i];
          adjust();
        },
      );
      check(t('垂直線校正', 'Vertical correction', 'Verticali'), vertical, (v) => {
        vertical = v;
        adjust();
      });
      range(
        t('曝光', 'Exposure', 'Esposizione'),
        ev,
        -2,
        2,
        0.1,
        (v) => {
          ev = v;
        },
        (v) => v + ' EV',
      );
      range(
        t('白平衡', 'White balance', 'Temperatura'),
        kelvin,
        3200,
        8200,
        100,
        (v) => {
          kelvin = v;
          adjust();
        },
        (v) => v + ' K',
      );
      check(t('景深', 'Depth of field', 'Profondità'), depth, (v) => {
        depth = v;
        adjust();
        refresh();
      });
      if (depth) {
        check(t('自動對焦', 'Autofocus', 'Autofocus'), af, (v) => {
          af = v;
          adjust();
          refresh();
        });
        if (!af)
          range(
            t('對焦距離', 'Focus', 'Fuoco'),
            Math.round(focus),
            0.1,
            180,
            0.1,
            (v) => {
              focus = v;
              adjust();
            },
            (v) => v + ' m',
          );
        range(
          t('光圈', 'Aperture', 'Apertura'),
          stop,
          1.4,
          16,
          0.1,
          (v) => {
            stop = v;
            adjust();
          },
          (v) => 'ƒ/' + v,
        );
      }
      select(t('輸出', 'Output', 'Formato'), ['4K · 16∶9', '8K · 16∶9'], size === 3840 ? 0 : 1, (i) => {
        size = i ? 7680 : 3840;
      });
      action(t('拍攝 PNG', 'Save PNG', 'Salva PNG'), photo);
      action(t('隱藏介面 · H', 'Hide interface · H', 'Nascondi · H'), hide);
    } else if (panel === 'help') {
      title(t('操作說明', 'Controls', 'Comandi'));
      content.append(document.querySelector('header .project-links')!.cloneNode(true));
      action(t('攝影與輸出', 'Camera & export', 'Fotocamera ed esportazione'), () => open('photo'));
      action(t('複製觀景點網址', 'Copy view link', 'Copia link'), share);
      const list = [
        ['1–0', t('前十個觀景點', 'First ten views', 'Prime dieci viste')],
        ['[ / ]', t('瀏覽尖塔', 'Browse spires', 'Sfoglia guglie')],
        ['G', t('自動步行入堂或停止', 'Walk inside or stop', 'Entra a piedi o fermati')],
        ['↑ / ↓', t('前進或後退', 'Forward or back', 'Avanti o indietro')],
        ['W A S D', t('移動', 'Move', 'Muovi')],
        ['Shift', t('加速', 'Accelerate', 'Accelera')],
        ['F', t('步行與飛行', 'Walk or fly', 'Cammina o vola')],
        ['Q / E', t('下降與上升', 'Lower or rise', 'Scendi o sali')],
        ['Z', t('按住變焦', 'Hold to zoom', 'Tieni per zoom')],
        ['P / L', t('暫停或切換時段', 'Pause or change time', 'Pausa o cambia ora')],
        ['C', t('高解析攝影', 'Capture still', 'Scatta foto')],
        ['M', t('切換畫質', 'Quality mode', 'Qualità')],
        ['H', t('隱藏或顯示介面', 'Hide or show UI', 'Mostra o nascondi')],
      ];
      append(
        'p',
        t(
          '點地面沿直線走到該處，遇障礙會停下。拖曳環顧，滾輪前進或後退。觸控可用左側搖桿移動，雙指縮放。',
          'Click the ground to walk in a straight line. Drag to look. Scroll to move. On touch, steer with the left pad and pinch to zoom.',
          'Tocca il suolo per camminare in linea retta. Trascina per guardarti intorno. Scorri per avanzare. Usa il joystick e due dita per lo zoom.',
        ),
      );
      list.forEach(([key, desc]) => {
        const row = append('div', desc);
        row.className = 'row';
        append('kbd', key, row);
      });
      action(t('關於重建', 'About this study', 'Ricostruzione'), () => open('info'));
    } else {
      title('Duomo di Milano');
      append(
        'p',
        t(
          '米蘭大教堂始建於 1386 年，從東側後殿向西推進。工匠用坎多利亞大理石塑造了帶灰色紋理的淡粉色石牆。',
          'Construction began in 1386 at the apse. The cathedral takes its pale pink colour from Candoglia marble.',
          'Il cantiere iniziò nel 1386 dall’abside. Il marmo di Candoglia dona al Duomo le sue tonalità rosate.',
        ),
      );
      append('h3', 'La Madonnina');
      append(
        'p',
        t(
          '1774 年，4.16 公尺高的鍍金銅板聖母像安放在主尖塔頂端，全高達 108.5 公尺。',
          'The 4.16 m gilded copper Madonna was installed in 1774, bringing the cathedral to 108.5 m.',
          'La Madonnina in rame dorato, alta 4,16 m, fu collocata nel 1774. Il Duomo raggiunse così 108,5 m.',
        ),
      );
      append(
        'p',
        t(
          '此為公尺尺度的研究模型。雕塑、窗畫、地下動線和周邊建築仍為推估，尚未經點雲比對。',
          'A metric study. Sculpture, glazing, underground routes and surroundings are provisional. No point-cloud registration yet.',
          'Studio metrico. Statue, vetrate, percorsi sotterranei ed edifici vicini sono ipotesi da verificare.',
        ),
      );
      action('La Madonnina  ↗', () => visit(4));
      action('Navata centrale  ↗', () => visit(2));
      append('h3', 'Le vetrate');
      append(
        'p',
        t(
          '後殿的 V19 和 V21 分別描繪新約和舊約。模型只納入能核對的局部畫面，其他窗格仍為暫定設計。',
          'Apse windows V19 and V21 depict the New and Old Testaments. Only sections are documented here. Remaining panes are studies.',
          'Le vetrate absidali V19 e V21 narrano il Nuovo e l’Antico Testamento. Sono documentate solo in parte. Gli altri pannelli sono studi.',
        ),
      );
      action('V19 · Nuovo Testamento  ↗', () => visit(86));
      action('V21 · Antico Testamento  ↗', () => visit(85));
      action('G57 · S. Giovanna d’Arco  ↗', () =>
        visit(
          current,
          true,
          mapped.find((s) => s.id === 57),
        ),
      );
      const credits = document.createElement('a');
      credits.href = '/credits.txt';
      credits.target = '_blank';
      credits.rel = 'noopener';
      credits.textContent = t('影像作者與使用授權', 'Credits and licences', 'Autori e licenze') + ' ↗';
      content.append(credits);
      if (
        import.meta.env.DEV &&
        Object.keys(import.meta.glob('/research/building/index.html', { query: '?raw' })).length
      ) {
        const compare = append(
          'a',
          t('照片與模型對照', 'Survey comparisons', 'Confronto fotografico'),
        ) as HTMLAnchorElement;
        compare.href = '/research/building/?view=' + (current + 1);
        compare.target = '_blank';
        compare.rel = 'noopener';
      }
    }
  }
  function setup() {
    document.documentElement.lang = ['zh-Hant', 'en', 'it'][lang];
    for (const link of document.querySelectorAll<HTMLAnchorElement>('header .project-link')) {
      link.title = [
        link.hostname === 'github.com' ? 'GitHub' : 'luckyfish.app',
        t('在新分頁開啟', 'Open in a new tab', 'Apri in una nuova scheda'),
      ].join(' · ');
      link.setAttribute('aria-label', link.title);
    }
    button('settings', SlidersHorizontal, t('設定', 'Settings', 'Impostazioni'), () =>
      open('settings'),
    );
    button('audio', muted ? VolumeOff : Volume2, t('環境音', 'Sound', 'Audio'), async () => {
      muted = !(await sound.toggle());
      setup();
    });
    button(
      'expand',
      document.fullscreenElement ? Minimize : Maximize,
      document.fullscreenElement
        ? t('退出全螢幕', 'Exit fullscreen', 'Esci')
        : t('全螢幕', 'Fullscreen', 'Schermo intero'),
      async () => {
        if (document.fullscreenElement) await document.exitFullscreen();
        else if (document.documentElement.requestFullscreen)
          await document.documentElement.requestFullscreen();
      },
    );
    button('prev', ChevronLeft, t('上一站', 'Previous', 'Indietro'), () => visit(current - 1));
    button('next', ChevronRight, t('下一站', 'Next', 'Avanti'), () => visit(current + 1));
    button('views', ChevronUp, t('觀景點', 'Views', 'Viste'), () => open('views'));
    button('clean', EyeOff, t('隱藏介面 · H', 'Hide controls · H', 'Nascondi · H'), hide);
    el('controls').setAttribute(
      'aria-label',
      t('視角與環境', 'View and environment', 'Vista e ambiente'),
    );
    el('clock').onclick = () => {
      paused = !paused;
      clock();
      open('');
      sync();
    };
    el('brand').title = t('關於米蘭大教堂', 'About the cathedral', 'Il Duomo');
    button('close', X, t('關閉', 'Close', 'Chiudi'), () => open(''));
    button('photo', Camera, t('攝影', 'Camera', 'Fotocamera'), () => open('photo'));
    const toolLabel = (id: string, text: string) => {
      const label = document.createElement('span');
      label.textContent = text;
      el(id).append(label);
    };
    button('share', Link, t('分享觀景點', 'Share view', 'Condividi'), share);
    toolLabel('photo', t('攝影', 'Camera', 'Foto'));
    toolLabel('share', t('分享', 'Share', 'Condividi'));
    button('help', CircleHelp, t('操作', 'Controls', 'Comandi'), () => open('help'));
    button('unhide', Eye, t('顯示介面', 'Show interface', 'Mostra'), hide);
    button('up', ArrowUp, 'E', () => {});
    button('down', ArrowDown, 'Q', () => {});
    el('sky').onclick = () => open('sky');
    el('sky').title = t('時間與天氣', 'Time and weather', 'Ora e meteo');
    el('sky').setAttribute('aria-label', el('sky').title);
    el('audio').setAttribute('aria-pressed', String(!muted));
    el('brand').onclick = () => open('info');
    el('caption').onclick = () => open(selected ? 'spires' : 'views');
    caption();
    clock();
  }
  function bind() {
    new ResizeObserver(([entry]) => {
      el('ui').style.setProperty('--footer-h', entry.contentRect.height + 'px');
    }).observe(document.querySelector('footer')!);
    document.addEventListener('fullscreenchange', setup);
    canvas.addEventListener('pointerdown', () => {
      if (panel) open('');
    });
    el('ui').addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && e.target instanceof HTMLInputElement) e.preventDefault();
    });
    const pad = el('joystick');
    const drag = (e: PointerEvent) => {
      if (!pad.hasPointerCapture(e.pointerId)) return;
      const rect = pad.getBoundingClientRect();
      nav.stick
        .set(
          (e.clientX - rect.left - rect.width / 2) / (rect.width * 0.29),
          (e.clientY - rect.top - rect.height / 2) / (rect.height * 0.29),
        )
        .clampLength(0, 1);
      pad.firstElementChild!.setAttribute(
        'style',
        'transform:translate(' + nav.stick.x * 24 + 'px,' + nav.stick.y * 24 + 'px)',
      );
    };
    pad.onpointerdown = (e) => {
      pad.setPointerCapture(e.pointerId);
      drag(e);
    };
    pad.onpointermove = drag;
    pad.onlostpointercapture = () => {
      nav.stick.set(0, 0);
      pad.firstElementChild!.removeAttribute('style');
    };
    ['up', 'down'].forEach((id, i) => {
      el(id).onpointerdown = (e) => {
        el(id).setPointerCapture(e.pointerId);
        nav.rise = i ? -1 : 1;
      };
      el(id).onlostpointercapture = () => {
        nav.rise = 0;
      };
    });
    window.onkeydown = (e) => {
      if (capturing || e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.code === 'Escape') {
        nav.reset();
        if (el('ui').hidden) hide();
        else open('');
        updateWalk();
        return;
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.code === 'Slash' && e.shiftKey) {
        e.preventDefault();
        open('help');
        return;
      }
      if (e.code.startsWith('Digit') && !e.repeat) {
        visit((Number(e.code.slice(-1)) + 9) % 10);
        return;
      }
      if (e.code === 'BracketLeft' || e.code === 'BracketRight') {
        const direction = e.code === 'BracketLeft' ? -1 : 1;
        const index = selected ? mapped.indexOf(selected) : direction === 1 ? -1 : 0;
        visit(current, true, mapped[(index + direction + mapped.length) % mapped.length]);
        return;
      }
      nav.keys.add(e.code);
      if (e.repeat) return;
      switch (e.code) {
        case 'KeyG':
          el('enter').click();
          break;
        case 'KeyF':
          el('move').click();
          break;
        case 'KeyP':
          paused = !paused;
          clock();
          sync();
          open('');
          note(paused ? 'Ⅱ' : '▷');
          break;
        case 'KeyL':
          hour = [5.95, 9, 12, 17.4, 20, 23.99].find((v) => v > hour + 0.01) ?? 5.95;
          clock();
          open('');
          sync();
          break;
        case 'KeyH':
          hide();
          break;
        case 'KeyC':
          photo();
          break;
        case 'KeyM':
          config.mode = [4, 2, 3, 0, 1][config.mode];
          config.detail = 0;
          config.shadow = 0;
          config.scale = 0;
          apply();
          open('');
          note(profiles[config.mode]);
          break;
        case 'ArrowLeft':
          visit(current - 1);
          break;
        case 'ArrowRight':
          visit(current + 1);
          break;
      }
    };
    window.addEventListener('resize', render.requestResize);
  }
  apply();
  render.prepareFrame();
  visit(current, false, selected);
  setup();
  bind();
  if (q.get('walk') === '1') el('enter').click();
  nav.step(0.01, people.seconds, config.pedestrians ? config.people : 0);
  // Captures bypass this test and draw all subpixel samples explicitly.
  const continuous = q.get('continuous') === '1';
  let previousFrame = '';
  let warmup = 3;
  const refresh = () => engine.invalidate();
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', refresh);
  canvas.addEventListener('webglcontextrestored', refresh);
  function dirty() {
    if (continuous || !paused || weather === 4 || weather === 6) {
      previousFrame = '';
      return true;
    }
    const { position: p, quaternion: r, projectionMatrix: matrix } = camera;
    const next = [
      engine.revision,
      date,
      hour,
      weather,
      ev,
      depth,
      af,
      focus,
      stop,
      kelvin,
      render.distance,
      config.people,
      p.x,
      p.y,
      p.z,
      r.x,
      r.y,
      r.z,
      r.w,
      ...matrix.elements,
    ].join('|');
    if (next !== previousFrame) {
      previousFrame = next;
      warmup = 2;
      return true;
    }
    if (warmup > 0) {
      warmup -= 1;
      return true;
    }
    return false;
  }
  const needle = el('needle');
  let heading = NaN;
  let last = performance.now(),
    lastMinute = -1,
    lastStats = 0;
  const diagnose = q.has('qa');
  const pacing = new FramePacing();
  const stats = el('stats');
  let measured = 0;
  document.addEventListener('visibilitychange', () => {
    last = performance.now();
    lastStats = last;
    measured = 0;
    pacing.reset();
  });
  const tick = (now: number) => {
    const elapsed = (now - last) * 0.001;
    last = now;
    if (!capturing) {
      // The first rAF timestamp can precede the end of compileAsync.
      // A negative physics step reverses damping and can poison velocity.
      const dt = Math.max(0, Math.min(0.076, elapsed));
      if (!paused && !document.hidden)
        hour = advanceSun(date, hour, Math.max(0, elapsed), config.cycle);
      const minute = Math.floor(hour * 60 + 0.0001);
      if (minute !== lastMinute) {
        lastMinute = minute;
        clock();
        const lastClock = timeText();
        const dial = el('dial') as HTMLInputElement | null;
        if (dial) {
          dial.value = String(Math.floor(hour * 60));
          dial.previousElementSibling!.textContent = 'Milano  ' + lastClock;
        }
      }
      render.prepareFrame();
      const moving = nav.step(
        dt,
        people.seconds + (dt * config.speed) / 100,
        config.pedestrians ? config.people : 0,
      );
      if (heading !== camera.rotation.y && !el('ui').hidden) {
        heading = camera.rotation.y;
        // The east-facing nave follows -Z, north is -X.
        needle.style.transform = 'rotate(' + (heading - Math.PI / 2) + 'rad)';
      }
      if (diagnose)
        canvas.dataset.xyz = camera.position
          .toArray()
          .map((v) => v.toFixed(3))
          .join(',');
      if (guided !== nav.touring) {
        if (guided && camera.position.x < -156.7 && Math.abs(camera.position.z - 49) < 0.28) {
          current = 101;
          caption();
          sync();
          note(t('已抵達八角穹頂', 'Under the dome', 'Ottagono'));
        } else if (guided && camera.position.z < -11.7 && Math.abs(camera.position.x) < 0.5) {
          current = 2;
          caption();
          sync();
          note(t('已抵達中殿', 'Inside the nave', 'Navata centrale'));
        }
        updateWalk();
      }
      if (moving && !nav.touring) el('walking').hidden = true;
      if (nav.touring && now - lastStats > 400)
        el('hint').textContent =
          Math.ceil(nav.distance) +
          ' m · ' +
          t('方向鍵或搖桿可接手', 'Steer to take over', 'Muoviti per riprendere il controllo');
      weatherFX(camera.position, weather, dt);
      sound.update(camera.position, camera.rotation.y, nav.walking && moving, weather, dt);
      if (depth && af) adjust();
      const walkers = people.advance(
        camera,
        dt,
        config.speed / 100,
        config.look,
        weather === 4 || weather === 5,
        config.portraits,
      );
      if (diagnose) {
        canvas.dataset.pedestrians = people.seconds.toFixed(4);
        canvas.dataset.population = String(config.pedestrians ? config.people : 0);
      }
      const active = dirty() || walkers;
      if (active) {
        draw();
        render.frame(elapsed, now);
        measured++;
      }
      if (active && config.stats && !document.hidden) pacing.sample(now);
      else pacing.reset();
      if (now - lastStats >= 600) {
        const rate = Math.round((measured * 1000) / (now - lastStats));
        measured = 0;
        lastStats = now;
        const summary =
          (config.extended ? backend + ' · ' : '') +
          rate +
          ' FPS · ' +
          canvas.width +
          ' × ' +
          canvas.height;
        const { frames, worst, late } = pacing.read();
        const extra =
          frames && config.extended
            ? '\n' +
              t('最慢', 'Slowest', 'Più lento') +
              ' ' +
              worst.toFixed(1) +
              ' ms · ' +
              t('超時', 'Late', 'In ritardo') +
              ' ' +
              late +
              '/' +
              frames
            : '';
        if (stats.textContent !== summary + extra) stats.textContent = summary + extra;
      }
      if (!el('load').hidden) {
        el('load').hidden = true;
        canvas.setAttribute('aria-busy', 'false');
        el('ui').hidden = false;
      }
    } else pacing.reset();
    requestAnimationFrame(tick);
  };
  progress(6);
  people.advance(camera, 0, 0, config.look, weather === 4 || weather === 5, config.portraits);
  await renderer.compileAsync(scene, camera);
  last = performance.now();
  lastStats = last;
  tick(last);
}
start().catch((e) => {
  console.error(e);
  el('loading-text').textContent =
    ['無法載入場景', 'Unable to load scene', 'Caricamento non riuscito'][initial] + ' · ' + String(e);
  el('retry').hidden = false;
  el('retry').textContent = ['重新載入', 'Reload', 'Ricarica'][initial];
  el('retry').onclick = () => location.reload();
});
