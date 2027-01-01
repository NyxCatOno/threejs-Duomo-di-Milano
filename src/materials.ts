import { aisleClear, aisleSill } from './aisleWindow.ts';
import { MaterialLoader } from './textureDelivery.ts';
import { glazing as drawGlazing } from './piazzaAtlas.ts';
import { sagrato, granite } from './sagrato.ts';
import { installFigures } from './wallFigures.ts';
import { asHeight } from './heightmap.ts';
import { installNiches } from './niches.ts';
import { pavement } from './pavement.ts';
import { inlay, fan } from './inlay.ts';
import * as T from 'three/webgpu';
import {
  attribute,
  instanceIndex,
  varying,
  positionWorld as p,
  normalWorldGeometry,
  cameraPosition,
  normalWorld,
  uniform,
  texture,
  vec2,
  vec3,
  mix,
  float,
  smoothstep,
  uv,
  bumpMap,
} from 'three/tsl';
import { repeat, tau, type Palette } from './masonry.ts';

function canvas(size: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas');
  el.width = size;
  el.height = size;
  const c = el.getContext('2d')!;
  c.scale(size / 1024, size / 1024);
  draw(c);
  const t = new T.CanvasTexture(el);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export const shopLight = uniform(1),
  streetLight = uniform(1),
  pavingDetail = uniform(1);
export const reliefGain = uniform(1);
export const glassGain = uniform(1);
export const lanternGain = uniform(1);
export const rainClock = uniform(0),
  raining = uniform(0);
export const sunRay = uniform(new T.Vector3(1, 0.5, 1)),
  flux = uniform(1),
  night = uniform(0),
  wet = uniform(0);
const sampled: T.Texture[] = [];
export function filterStoneAndGlass(level: number) {
  for (const t of sampled)
    if (t.anisotropy !== level) {
      t.anisotropy = level;
      t.needsUpdate = true;
    }
}
export async function materials() {
  const loader = new MaterialLoader();
  const bronzeImage = loader.loadAsync('/assets/rosa-frieze.webp');
  const [soffitMap, soffitHeight] = await Promise.all(
    ['webp', 'png'].map((ext) => loader.loadAsync('/assets/soffit.' + ext)),
  );
  soffitMap.colorSpace = T.SRGBColorSpace;
  soffitMap.anisotropy = 16;
  const soffit = new T.MeshStandardMaterial({
    map: soffitMap,
    bumpMap: asHeight(soffitHeight),
    bumpScale: 0.022,
    roughness: 0.823,
    side: T.DoubleSide,
  });
  const [wallColorMap, wallBump, outlines] = await Promise.all([
    loader.loadAsync('/assets/saints-wall.webp'),
    loader.loadAsync('/assets/saints-wall.png'),
    fetch('/assets/outlines.json').then((r) => r.json()),
  ]);
  wallColorMap.colorSpace = T.SRGBColorSpace;
  wallColorMap.anisotropy = 8;
  installFigures(outlines, wallBump.image);
  const wallFigure = new T.MeshStandardMaterial({
    map: wallColorMap,
    bumpMap: asHeight(wallBump),
    bumpScale: 0.017,
    roughness: 0.746,
    side: T.DoubleSide,
  });
  const [ashlar, floorStone] = await Promise.all(
    ['ashlar', 'tarsie'].map((name) => loader.loadAsync('/assets/' + name + '.webp')),
  );
  ashlar.colorSpace = T.SRGBColorSpace;
  ashlar.anisotropy = 8;
  const [stone, crystal] = await Promise.all(
    ['candoglia', 'crystal'].map((name) => loader.loadAsync('/assets/' + name + '.webp')),
  );
  const bump = asHeight(crystal);
  [stone, bump].forEach((t) => {
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 8;
  });
  stone.colorSpace = T.SRGBColorSpace;
  const [sole, panes, passion, saints, leftCanvas, rightCanvas, frontal, choirSouth] =
    await Promise.all(
      ['sole', 'panes', 'passion', 'saints', 'wing-north', 'wing-south', 'frontal', 'choir-south'].map(
        (name) => loader.loadAsync('/assets/' + name + '.webp'),
      ),
    );
  [sole, panes, passion, saints, leftCanvas, rightCanvas, frontal, choirSouth].forEach((t) => {
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
  });
  const clerestory = await Promise.all(
    [0, 1, 2].map((i) => loader.loadAsync('/assets/clerestory-' + i + '.webp')),
  );
  for (const light of clerestory) {
    light.colorSpace = T.SRGBColorSpace;
    light.anisotropy = 8;
  }
  const [history, lancets] = await Promise.all([
    loader.loadAsync('/assets/vetrate.webp'),
    loader.loadAsync('/assets/lancets.webp'),
  ]);
  lancets.colorSpace = T.SRGBColorSpace;
  lancets.anisotropy = 8;
  history.colorSpace = T.SRGBColorSpace;
  history.anisotropy = 8;
  const glass = await loader.loadAsync('/assets/quarries.webp');
  glass.wrapS = glass.wrapT = T.RepeatWrapping;
  glass.anisotropy = 8;
  sampled.splice(
    0,
    sampled.length,
    stone,
    bump,
    ashlar,
    glass,
    history,
    lancets,
    panes,
    sole,
    ...clerestory,
  );
  glass.colorSpace = T.SRGBColorSpace;
  const tile = canvas(4096, (context) => pavement(context, floorStone.image));
  floorStone.dispose();
  const lettering = canvas(512, (c) => {
    c.fillStyle = '#e4d5b9';
    c.fillRect(0, 0, 1024, 1024);
    c.font = 'bold 207px Georgia';
    c.textAlign = 'center';
    c.fillStyle = '#4e3821';
    c.fillText('MARIAE', 512, 456, 934);
    c.fillText('NASCENTI', 512, 744, 956);
  });
  const n = normalWorldGeometry.abs();
  const st = vec2(
    mix(p.x, p.z, float(n.x.greaterThan(0.65))),
    mix(p.y, p.z, float(n.y.greaterThan(0.65))),
  );
  // Long and short courses follow the joints photographed on the corner pier.
  const course = st.y.mul(1.78);
  const row = course.floor();
  const first = row.mul(18.357).sin().mul(36.927).fract();
  const offset = vec2(st.x.mul(first.mul(0.47).add(0.617)).add(first.mul(3.74)), course);

  const tint = offset.floor().dot(vec2(52.371, 91.71)).sin().mul(842.4).fract();
  const edges = offset.fract().sub(0.5).abs();
  const edge = float(1).sub(smoothstep(0.485, 0.496, edges.y.max(edges.x)).mul(0.31));
  // Keep the first 32 western/roof fields in place, add 16 courses on
  // the north and south walls and lateral aisles. UV(0,0) is bottom left.
  const wings = float(p.x.abs().greaterThan(13.6).and(p.z.lessThan(-2)).and(p.y.lessThan(30)));
  const sample = tint.mul(wings.mul(16).add(31.999)).floor();
  const chartRow = sample.div(8).floor().add(2);
  const layer = mix(
    chartRow,
    float(1).sub(sample.div(8).floor().sub(4)),
    float(sample.greaterThan(31)),
  );
  const inner = float(
    p.x
      .abs()
      .greaterThan(17.8)
      .and(p.x.abs().lessThan(28.5))
      .and(n.x.greaterThan(0.8))
      .and(p.z.lessThan(-1.6))
      .and(p.y.lessThan(5.3))
      .and(p.y.greaterThan(0)),
  );
  const aisleSlot = tint.mul(15.999).floor();
  const blockIndex = mix(
    vec2(sample.mod(8), layer.add(2)),
    vec2(aisleSlot.mod(8), float(1).sub(aisleSlot.div(8).floor())),
    inner,
  );
  const stoneUV = blockIndex.add(offset.fract().mul(0.965).add(0.0175)).div(8);
  const slabColor = texture(ashlar, stoneUV).rgb;

  const tex = texture(stone, st.mul(0.207).add(tint.mul(0.33))).rgb;
  const wash = texture(stone, st.mul(vec2(0.31, 0.069)).add(vec2(0.453, 0.2))).r;
  const mineral = wash.mul(0.39).add(0.77);
  const marble = slabColor
    .mul(tex.mul(0.32).add(0.775))
    .mul(mineral)
    .mul(edge)
    .mul(tint.mul(0.086).add(0.937));
  // Weathering is stronger under the western cornices. Vary the colour
  // of the blocks without projecting shadows or cameras onto the masonry.
  const west = smoothstep(-1.42, 0.16, p.z)
    .mul(smoothstep(3.6, 4.1, p.z).oneMinus())
    .mul(smoothstep(33, 34.8, p.x.abs()).oneMinus())
    .mul(smoothstep(0, 1, p.y));
  const band = smoothstep(
    0,
    1.37,
    p.y.sub(29.3).abs().min(p.y.sub(15.4).abs()).min(p.y.sub(42.5).abs()),
  );
  const stain = wash.mul(0.32).add(0.8).mul(tint.mul(0.11).add(0.898)).mul(band.mul(0.12).add(0.88));
  const patina = mix(
    vec3(1),
    mix(vec3(1.013, 0.977, 0.937), vec3(0.914, 0.975, 1.054), tint).mul(stain),
    west,
  );
  // Sheltered jambs retain more diffuse return from the light paving.
  // Exposed drums and north-facing courses are considerably darker.
  const nearDoor = west
    .mul(smoothstep(3.35, 5.8, p.x.abs()).oneMinus())
    .mul(smoothstep(15.2, 18.4, p.y).oneMinus());
  const weathering = mix(vec3(1), vec3(0.819, 0.713, 0.603), smoothstep(33, 47, p.y));
  // A warm-grey mix around the oculus. Sheltered courses have visible
  // ochre, cool grey and iron-rich stones in the frontal photograph.
  const mottling = mix(vec3(1.119, 0.973, 0.804), vec3(0.706, 0.785, 0.83), tint).mul(
    smoothstep(0.014, 0.923, tint).mul(0.643).add(0.616),
  );
  const recess = smoothstep(0.56, 1.77, p.z).mul(0.27).add(0.74);
  const discolour = mix(vec3(1), mottling.mul(recess), west.mul(smoothstep(11.98, 16.5, p.y)));
  const outsideTone = weathering.mul(mix(0.493, 1.472, nearDoor)).mul(discolour);
  // Texture coordinates in the clear opening, seen from the nave. The leadwork and the transmitted sunlight share this mapping.
  function glazing(point: typeof p, fallback: T.Node<'vec3'>, blur?: T.Node<'float'>) {
    const u = point.x,
      v = point.y,
      d = point.z.negate();
    let coords: T.Node<'vec2'> = vec2(-1, -1);
    let known: T.Node<'float'> = float(0);
    const region = (slot: number, x: typeof u, z: typeof u, w: number, sill: number, h: number) => {
      const local = vec2(x.div(w).add(0.5), v.sub(sill).div(h));
      const gate = float(
        z
          .abs()
          .lessThan(0.83)
          .and(local.x.sub(0.5).abs().lessThan(0.5))
          .and(local.y.sub(0.5).abs().lessThan(0.5)),
      );
      const sample = local
        .mul(vec2(0.996, slot === 7 ? 1.996 : 0.996))
        .add(0.002)
        .add(vec2(slot % 4, slot === 7 ? 1 : 3 - Math.floor(slot / 4)))
        .div(vec2(4, 4));
      coords = mix(coords, sample, gate);
      known = known.max(gate);
    };
    region(0, float(6.4).sub(d), u.sub(29.4), 4.85, 4.55, 8.82);
    region(1, d.sub(44.8), u.add(29.4), 4.85, 10.16, 5.35);
    region(2, d.sub(64), u.add(29.4), 4.85, 12.67, 2.43);
    const end = d.sub(136);
    region(3, u.sub(end).mul(0.7071), end.add(u).mul(0.7071).sub(19.32), 10.23, 4, 10.52);
    region(4, u.add(0.411), d.sub(155.32), 4.23, 18.41, 2.73);
    region(5, u.add(end).mul(0.7071).add(0.435), end.sub(u).mul(0.7071).sub(19.32), 2.54, 11.63, 1.39);

    region(7, d.sub(73.6), u.add(29.4), 4.85, 4.55, 18.76);
    region(10, d.sub(25.6), u.add(29.4), 4.85, 6.12, 9.02);
    region(13, d.sub(25.6), u.add(29.4), 4.85, 15.14, 6.72);
    region(12, float(112).sub(d), u.sub(41.4), 4.85, 8.42, 7.18);
    // V10. Three photo registers joined at the coats of arms and the lead seam.
    region(14, float(83.2).sub(d), u.sub(41.4), 4.85, 9.14, 7.12);
    region(15, float(83.2).sub(d), u.sub(41.4), 4.85, 16.26, 8.87);
    const historical = texture(history, coords);
    const partial = mix(fallback, (blur ? historical.level(blur) : historical).rgb, known);
    // V07, V36, V15 (upper section) and V03. The aisle lights
    // reach to the springing and continue over the curved cap to the apex.
    const north = float(u.lessThan(0));
    const transept = float(u.greaterThan(32));
    const third = float(d.lessThan(44.8)).mul(north.oneMinus()).mul(transept.oneMinus());
    const across = mix(mix(mix(64, 25.6, third).sub(d), d.sub(35.2), north), u.sub(36), transept);
    const depth = mix(u.abs().sub(29.4), d.sub(116.2), transept);
    const local = vec2(
      across.div(4.85).add(0.5),
      v.sub(mix(aisleSill, 13.1, transept)).div(mix(aisleClear, 16.33, transept)),
    );
    const usePane = float(
      depth
        .abs()
        .lessThan(0.83)
        .and(local.x.sub(0.5).abs().max(local.y.sub(0.5).abs()).lessThan(0.5)),
    );
    const sheets = local
      .mul(0.997)
      .add(0.0015)
      .add(vec2(north.add(transept.mul(2)).add(third.mul(3)), 0))
      .div(vec2(4, 1));
    const sheet = texture(lancets, sheets);
    return mix(partial, (blur ? sheet.level(blur) : sheet).rgb, usePane);
  }
  // Daylight returned from the white marble paving, strongest beside
  // the tall three-light windows. The crypt is below that reflecting plane.
  const lateral = smoothstep(4, 23, p.x.abs())
    .mul(smoothstep(0, 3, p.y.add(3)))
    .mul(smoothstep(22, 29, p.y).oneMinus())
    .mul(smoothstep(1.4, 9, p.z.negate()))
    .mul(smoothstep(78, 100, p.z.negate()).oneMinus())
    .mul(night.oneMinus())
    .mul(uniformIndoor);
  // Inverse projection of a sun ray onto the side glazing or the east window.
  const dx = sunRay.x.abs().max(0.001),
    dz = sunRay.z.abs().max(0.001);
  // Intersect the cruciform plan. Between the two returns a ray can
  // reach the end of the transept (V10/V14) or its east return (V15).
  // The old infinite aisle wall stopped those rays twelve metres early.
  const signedX = p.x.mul(sunRay.x.sign());
  const side = float(29.4).sub(signedX).div(dx);
  const arm = float(41.4).sub(signedX).div(dx);
  const lateralD = p.z.add(sunRay.z.mul(side.max(0))).add(97.6);
  const inArm = float(lateralD.abs().lessThan(18.6));
  const endDistance = float(18.6).sub(p.z.add(97.6).mul(sunRay.z.sign())).div(dz);
  const wall = mix(side, arm.min(endDistance), inArm);
  const endBay = inArm.mul(float(endDistance.lessThan(arm)));
  const diagonal = float(163.32).add(p.z).sub(signedX).div(dx.add(dz));
  const apse = float(155.32).add(p.z).div(dz);
  const back = apse.min(diagonal);
  const east = sunRay.z.lessThan(0).and(back.lessThan(wall));
  const hit = p.add(sunRay.mul(mix(wall, back, float(east))));
  const distance = hit.z.negate();
  const centre = distance.sub(97.6).abs();
  const high = inArm.mul(endBay.oneMinus()).mul(float(centre.lessThan(9.6)));
  const ordinary = distance.sub(1.6).div(9.6).fract().sub(0.5).abs().mul(9.6);
  const flank = mix(ordinary, mix(centre.sub(14.4).abs(), centre, high), inArm);
  const eastLocal = mix(
    hit.x.abs(),
    hit.x.abs().sub(distance.sub(136)).abs().mul(0.7071),
    float(diagonal.lessThan(apse)),
  );
  const across = mix(mix(flank, hit.x.abs().sub(36).abs(), endBay), eastLocal, float(east));
  const span = mix(mix(4.85, 11.904, high), 10.2, float(east));
  const shoulder = mix(
    mix(aisleClear, 23.98, float(distance.greaterThan(116.8))),
    mix(24.88, 39.76, high),
    inArm,
  );
  const height = mix(shoulder, 24.73, float(east));
  const rise = mix(span.mul(0.78), 8.36, float(east));
  const above = hit.y.sub(mix(mix(aisleSill, 4, high), 5.81, float(east)));
  // Same two-centre arc as the geometric cap. Fade over the reveal,
  // keeping the lower sill opaque and the crown open above the spring.
  const sx = across.mul(2).div(span);
  const arch = sx.add(1);
  const cap = height.sub(rise).add(rise.mul(float(4).sub(arch.mul(arch)).max(0).div(3).sqrt()));
  const open = smoothstep(0, 0.13, above)
    .mul(smoothstep(0, 0.16, cap.sub(above)))
    .mul(smoothstep(0.94, 1, sx).oneMinus())
    .mul(smoothstep(1.6, 1.92, distance));
  const glassStudy = texture(
    glass,
    vec2(mix(hit.z, hit.x, float(east)).mul(0.195), hit.y.mul(0.098)),
  ).rgb;
  // The image cast by the solar disc spreads with travel. Estimate the
  // footprint on the photographed panes (about 210 texels per metre).
  // Only filter the projected light. Direct views retain their native mip.
  const travel = mix(wall, back, float(east));
  const penumbra = travel.max(0).mul(1.23).max(1).log2().min(6.6);
  const project = glazing(hit, glassStudy, penumbra)
    .pow(1.19)
    .mul(flux)
    .mul(glassGain)
    .mul(open)
    .mul(0.36)
    .mul(smoothstep(-0.25, 0.12, p.y))
    .mul(smoothstep(0.5, 2, p.z.negate()));
  // Indirect light in the central nave. The clustered shafts shield the
  // inner faces from cool aisle light. Keep the crossing and crypt separate.
  const aisleShade = smoothstep(5, 13, p.z.negate())
    .mul(smoothstep(74, 88, p.z.negate()).oneMinus())
    .mul(smoothstep(-0.1, 1.2, p.y))
    .mul(smoothstep(20, 25, p.x.abs()).oneMinus());
  const intoAisle = normalWorldGeometry.x.mul(p.x.sign());
  const sideKey = intoAisle.mul(0.5).add(0.5);
  const capitalReturn = mix(vec3(1), vec3(0.64, 0.495, 0.271), aisleShade);
  function block(tone: number, inside = false) {
    const m = new T.MeshStandardNodeMaterial({ roughness: 0.74, side: T.DoubleSide });
    m.normalNode = bumpMap(texture(bump, st.mul(0.6)).r.add(edge.mul(0.095)), reliefGain.mul(0.218));
    m.colorNode = marble.mul(tone).mul(inside ? 1 : patina.mul(outsideTone).mul(wet.mul(-0.19).add(1)));
    m.roughnessNode = inside ? float(0.74) : float(0.8).sub(slabColor.g.mul(0.19)).sub(wet.mul(0.41));
    if (!inside) {
      // Indirect light from the pale paving reaches the underside of
      // the west cornice even when the lintel itself shades the doorway.
      const reflected = west
        .mul(smoothstep(4.6, 6.7, p.x.abs()).oneMinus())
        .mul(smoothstep(5, 8.1, p.y))
        .mul(smoothstep(16.28, 18.39, p.y).oneMinus())
        .mul(smoothstep(0.54, 1.15, p.z))
        .mul(flux)
        .mul(0.103);
      m.emissiveNode = marble
        .mul(vec3(1, 0.862, 0.695))
        .mul(reflected)
        .mul(tone);
    }
    if (inside) {
      // Shift by half a module so zero distance lands at each pier, not midway along the aisle.
      const nearest = p.z.add(6.4).div(9.6).fract().sub(0.5).abs().mul(9.6);
      const crossfall = p.x.abs().sub(9.6).abs().min(p.x.abs().sub(19.2).abs());
      const lantern = nearest
        .mul(0.47)
        .pow(2)
        .add(crossfall.mul(0.53).pow(2))
        .add(p.y.sub(14).mul(0.19).pow(2))
        .add(1)
        .reciprocal();
      const shafts = marble
        .mul(vec3(0.072, 0.044, 0.022))
        .mul(lantern)
        .mul(n.y.oneMinus())
        .mul(smoothstep(0.2, 3, p.y));
      // Broad spill from the rows of high uplights, with a narrower hot spot on each pier.
      const radial = nearest.mul(nearest).add(crossfall.mul(crossfall));
      const summit = p.y.sub(20.6);
      const radius = summit.max(0).mul(0.22).add(1.04);
      const pool = radial.div(radius.mul(radius)).add(summit.mul(0.218).pow(2)).add(0.46).reciprocal();
      const vault = smoothstep(26, 36, p.y)
        .mul(smoothstep(44, 49, p.y).oneMinus())
        .mul(smoothstep(9, 20, p.x.abs()).oneMinus());
      const bounce = pool.mul(0.272).add(vault.mul(0.301));
      const beamWidth = p.y.sub(7.3).max(0).mul(0.079).add(0.356);
      const beamGlow = nearest
        .div(beamWidth)
        .pow(2)
        .add(crossfall.pow(2).mul(0.508))
        .add(1)
        .reciprocal()
        .mul(smoothstep(4, 12, p.y))
        .mul(smoothstep(16, 18.5, p.y).oneMinus())
        .mul(smoothstep(77, 88, p.z.negate()).oneMinus());
      const distanceEast = p.z.negate();
      const choirEdge = smoothstep(6.5, 10.5, p.x.abs())
        .mul(smoothstep(102, 109, distanceEast))
        .mul(smoothstep(136, 144, distanceEast).oneMinus());
      const undercroft = choirEdge.mul(smoothstep(1, 7, p.y).oneMinus());
      const radiusBeam = p.x
        .abs()
        .sub(22.2)
        .mul(0.225)
        .pow(2)
        .add(distanceEast.sub(116.1).mul(0.28).pow(2));
      const aislePool = radiusBeam.add(p.y.sub(16.58).mul(0.081).pow(2)).add(0.46).reciprocal();
      const altarFloor = p.x
        .mul(0.208)
        .pow(2)
        .add(distanceEast.sub(109.4).mul(0.18).pow(2))
        .add(p.y.mul(0.23).pow(2))
        .add(0.928)
        .reciprocal();
      // Narrow shaft of light on the flanking columns in the choir view.
      const upright = p.x
        .abs()
        .sub(18.95)
        .mul(0.65)
        .pow(2)
        .add(distanceEast.sub(116.75).mul(0.43).pow(2))
        .add(p.y.sub(16).mul(0.196).pow(2))
        .add(0.27)
        .reciprocal();
      const flood = marble
        .mul(vec3(0.231, 0.176, 0.094))
        .mul(
          undercroft
            .mul(0.49)
            .add(upright.mul(mix(1.214, 0.158, smoothstep(-3, 7, p.x))))
            .add(aislePool.mul(mix(0.427, 0.048, smoothstep(-3, 7, p.x))))
            .add(altarFloor.mul(0.396)),
        )
        .mul(lanternGain);
      const westFill = smoothstep(32, 43, distanceEast).oneMinus();
      // Directional return from the two aisle openings. Above the impost
      // the cornice casts a short shadow on its own band of carving.
      const cornice = smoothstep(16.8, 18.1, p.y).mul(smoothstep(23.2, 24.7, p.y).oneMinus());
      const innerReturn = mix(0.495, 0.854, westFill)
        .add(sideKey.mul(0.46))
        .add(smoothstep(-4, 4, p.x.negate()).mul(westFill.oneMinus()).mul(0.126))
        .mul(cornice.mul(-0.184).add(1));
      const spill = mix(vec3(1), vec3(1.052, 0.923, 0.724).mul(innerReturn), aisleShade);
      m.colorNode = marble.mul(tone).mul(spill);
      // W138239518 shows the coloured pools breaking at the lobes.
      // Only the face turned towards the light can receive the image.
      const receiving = normalWorldGeometry.dot(sunRay).max(0);
      const distanceGain = smoothstep(11, 28, travel).mul(-0.84).add(1);
      m.emissiveNode = project
        .mul(receiving.mul(distanceGain).mul(2.09))
        .add(flood)
        .add(
          marble
            .mul(vec3(0.084, 0.093, 0.112))
            .mul(lateral)
            .mul(lanternGain),
        )
        .add(shafts.mul(lanternGain))
        .add(
          marble
            .mul(vec3(0.12, 0.084, 0.051))
            .mul(beamGlow.mul(1.1))
            .mul(lanternGain),
        )
        .add(
          marble
            .mul(vec3(0.277, 0.191, 0.073))
            .mul(bounce)
            .mul(lanternGain),
        )
        .mul(spill);
    }
    return m;
  }
  function pbr(hex: number, roughness = 0.65, metalness = 0) {
    return new T.MeshStandardMaterial({ color: hex, metalness, roughness, side: T.DoubleSide });
  }
  const floor = block(0.5, true);
  const insets = texture(tile, p.xz.add(vec2(0, 1.6)).div(4.8));
  floor.colorNode = insets.rgb.mul(texture(stone, p.xz.mul(0.32)).rgb).mul(0.72);
  // W86136378: grey fissures traverse the light stone, the dark
  // frames are smoother, and highlights break up at the actual inlay.
  const lightStone = smoothstep(0.085, 0.64, insets.g);
  const wear = texture(bump, p.xz.mul(0.32)).r;
  floor.roughnessNode = lightStone.mul(0.064).add(0.206).add(wear.mul(0.071));
  floor.normalNode = bumpMap(wear.mul(0.21).add(insets.g.mul(0.052)), reliefGain.mul(0.042));
  const altarLight = p.z.add(103).mul(0.12).pow(2).add(p.x.mul(0.081).pow(2)).add(1).reciprocal();
  const aisleReturn = insets.rgb
    .mul(vec3(0.221, 0.235, 0.268))
    .mul(lateral)
    .mul(lanternGain);
  // Near the west doors the open threshold and high west windows
  // illuminate the pale stone. Preserve veins and contrast in the dark inlay.
  const returnLight = insets.rgb
    .mul(vec3(0.138, 0.12, 0.113))
    .mul(p.z.abs().mul(-0.061).exp().add(0.29))
    .mul(smoothstep(-0.36, 0, p.y))
    .mul(night.oneMinus())
    .mul(lanternGain);
  floor.emissiveNode = project
    .add(aisleReturn)
    .add(returnLight)
    .add(
      insets.rgb
        .mul(vec3(0.151, 0.11, 0.073))
        .mul(altarLight)
        .mul(lanternGain),
    );
  const paving = block(0.42);
  const design = canvas(3072, sagrato),
    flags = canvas(2048, granite);
  design.wrapS = design.wrapT = T.ClampToEdgeWrapping;
  sampled.push(design, flags);
  const inlayUV = vec2(p.x.div(192).add(0.5), p.z.add(16).div(-192).add(1));
  const slabs = texture(flags, p.xz.div(15.6)).rgb;
  const graniteGrain = texture(bump, p.xz.mul(1.25)).r;
  const grit = texture(bump, p.xz.mul(0.32)).r;
  const dust = texture(stone, p.xz.mul(0.29)).r.mul(0.38).add(0.78);
  const flecks = graniteGrain.mul(0.32).add(0.86);
  paving.colorNode = texture(design, inlayUV)
    .rgb.mul(slabs.mul(0.98).add(0.13))
    .mul(flecks)
    .mul(dust)
    .mul(wet.mul(-0.41).add(1));
  // Distance to the nearest of the ten five-arm candelabra. Evaluate one
  // falloff even at maximum population, without ten new shadow maps.
  const nearest = p.z.sub(9).div(24).round().clamp(0, 4).mul(24).add(9);
  const offsetFromLamp = vec2(p.x.abs().sub(50), p.z.sub(nearest));
  const pool = offsetFromLamp.dot(offsetFromLamp).div(47).add(1).pow(-1.62);
  const northArcade = p.x.add(68).abs();
  const southArcade = p.x.sub(65).abs();
  const shopPool = northArcade
    .mul(northArcade)
    .div(28)
    .add(1)
    .reciprocal()
    .mul(smoothstep(-18, -12, p.z))
    .add(
      southArcade
        .mul(southArcade)
        .div(28)
        .add(1)
        .reciprocal()
        .mul(smoothstep(76, 82, p.z)),
    )
    .mul(smoothstep(154, 162, p.z).oneMinus());
  const spill = pool.mul(streetLight).mul(0.24).add(shopPool.mul(shopLight).mul(0.161));
  paving.emissiveNode = texture(design, inlayUV)
    .rgb.mul(slabs)
    .mul(vec3(1, 0.621, 0.299))
    .mul(spill)
    .mul(night);
  const rainCell = p.xz.mul(2.38);
  const phase = rainCell.floor().dot(vec2(74.44, 96.893)).sin().mul(971.4).fract();
  const life = phase.add(rainClock.mul(1.53)).fract();
  const radius = rainCell.fract().sub(0.5).length();
  const delta = radius.sub(life.mul(0.478));
  const rings = delta
    .mul(92)
    .sin()
    .mul(delta.mul(delta).mul(-318).exp())
    .mul(life.oneMinus())
    .mul(raining);
  paving.normalNode = bumpMap(
    grit.mul(0.28).add(graniteGrain.mul(0.094)).add(slabs.r.mul(0.43)).add(rings.mul(0.23)),
    pavingDetail.mul(0.081),
  );
  paving.roughnessNode = grit.mul(0.23).add(0.52).sub(wet.mul(0.49));
  const windowMat = new T.MeshStandardNodeMaterial({
    metalness: 0.25,
    roughness: 0.53,
    side: T.DoubleSide,
  });
  // Continue the leaded pattern across the curved top instead of restarting
  // at every box face. The three polygonal apse bays have a tighter module.
  const eastBay = smoothstep(136, 143, p.z.negate());
  const glassX = p.x.mul(n.z).add(p.z.add(136).mul(n.x).mul(p.x.sign()));
  const field = vec2(glassX.mul(mix(0.1546, 0.14706, eastBay)), p.y.sub(4.55).mul(0.094));
  const quarries = texture(glass, field).rgb.mul(0.56);
  const glassColor = glazing(p, quarries);
  windowMat.roughnessNode = glassColor.r.mul(-0.192).add(0.42);
  windowMat.colorNode = glassColor.mul(0.05);
  windowMat.emissiveNode = glassColor
    .mul(glassGain)
    .mul(mix(0.012, 1.79, uniformIndoor))
    .mul(night.mul(-0.66).add(1));
  const diaper = new T.MeshStandardNodeMaterial({ roughness: 0.411, side: T.DoubleSide });
  const leaded = vec2(p.x.add(p.y.mul(0.842)), p.x.sub(p.y.mul(0.842))).mul(2.964);
  const lozenges = leaded.fract().sub(0.5).abs();
  const fieldMask = smoothstep(0.433, 0.482, lozenges.x.max(lozenges.y)).oneMinus();
  const paleBlue = vec3(0.138, 0.567, 1.16)
    .mul(fieldMask.mul(0.91).add(0.078))
    .mul(texture(bump, p.xy.mul(0.19)).r.add(0.36));
  diaper.colorNode = paleBlue.mul(0.143);
  diaper.emissiveNode = paleBlue.mul(glassGain).mul(uniformIndoor).mul(night.mul(-0.91).add(1));
  const petal = pbr(0xf1e8cd);
  petal.emissive.set(0x746350);
  const streetLamp = new T.MeshStandardNodeMaterial({ color: 0xe7dcc6, roughness: 0.39 });
  streetLamp.emissiveNode = vec3(1, 0.694, 0.369).mul(night.mul(4.1).add(0.18)).mul(streetLight);
  const light = pbr(0xffebc7);
  light.emissive.set(0xffcc80);
  light.emissiveIntensity = 3;
  const plaque = pbr(0xffffff);
  plaque.map = lettering;
  function art(t: T.Texture, glow: number) {
    const m = pbr(0xffffff);
    m.map = t;
    m.emissiveMap = t;
    m.emissive.set(0xfff3e2);
    m.emissiveIntensity = glow;
    return m;
  }
  const carving = new T.MeshStandardNodeMaterial({ roughness: 0.76, side: T.DoubleSide });
  carving.colorNode = texture(stone, uv().mul(vec2(1.02, 0.57))).rgb.mul(0.82);
  carving.normalNode = bumpMap(texture(bump, uv().mul(1.7)).r, float(0.14));
  const capital = block(0.493, true);
  capital.emissiveNode = marble
    .mul(vec3(0.128, 0.079, 0.032))
    .mul(capitalReturn)
    .mul(n.y.mul(-0.51).add(1))
    .mul(lanternGain);
  const lunette = pbr(0xffffff, 0.71);
  lunette.map = await loader.loadAsync('/assets/lunette.webp');
  lunette.map.colorSpace = T.SRGBColorSpace;
  lunette.map.anisotropy = 8;
  const earth = block(0.54, true);
  earth.colorNode = tex.mul(vec3(0.43, 0.337, 0.249)).mul(grit.add(0.41));
  earth.normalNode = bumpMap(texture(bump, st.mul(1.44)).r, float(0.495));
  const brick = block(0.62, true);
  brick.colorNode = tex.mul(vec3(0.58, 0.315, 0.194)).mul(grit.add(0.32));
  const textile = canvas(512, (c) => {
    c.fillStyle = '#9f572f';
    c.fillRect(0, 0, 1024, 1024);
    repeat(8, (i) =>
      repeat(6, (j) => {
        c.save();
        c.translate((i + 0.5) * 128, (j + 0.5) * 170.66);
        c.scale(1, 1.3);
        repeat(8, (k) => {
          c.rotate(Math.PI / 4);
          c.beginPath();
          c.ellipse(0, 37, 16, 32, 0, 0, tau);
          c.strokeStyle = k % 2 ? '#bc9969' : '#d8b075';
          c.lineWidth = 3;
          c.stroke();
        });
        c.fillStyle = '#d2b489';
        c.fillRect(-12, -12, 24, 24);
        c.restore();
      }),
    );
  });
  const brocade = pbr(0xffe5cd, 0.74, 0.12);
  brocade.map = textile;
  brocade.bumpMap = textile;
  brocade.bumpScale = 0.035;
  // A carved figure is a single block. Course lines are reserved for walls.
  const effigy = new T.MeshStandardNodeMaterial({ roughness: 0.79, side: T.DoubleSide });
  const grain = vec2(p.x.add(p.z.mul(0.514)), p.y.add(p.z.mul(0.274)));
  effigy.normalNode = bumpMap(texture(bump, grain.mul(0.83)).r, reliefGain.mul(0.123));
  effigy.colorNode = texture(stone, grain.mul(0.293))
    .rgb.mul(vec3(0.687, 0.637, 0.597))
    .mul(n.y.mul(0.084).add(0.933));
  const figure = block(0.81);
  figure.colorNode = texture(stone, st.mul(0.33)).rgb.mul(vec3(0.39, 0.334, 0.293));
  const [north, south] = await Promise.all(
    ['north', 'south'].map(async (side) => {
      const band = await loader.loadAsync('/assets/ambo-' + side + '.webp');
      band.anisotropy = 8;
      band.colorSpace = T.SRGBColorSpace;
      const cast = pbr(0xffedce, 0.438, 0.49);
      cast.map = band;
      cast.bumpMap = band;
      cast.bumpScale = 0.029;
      cast.emissiveMap = band;
      cast.emissive.set(0xffdfbb);
      cast.emissiveIntensity = 0.082;
      return cast;
    }),
  );
  const district = new T.MeshStandardNodeMaterial({ roughness: 0.81, side: T.DoubleSide });
  const cityCell = uv().fract().sub(0.5).abs();
  const mask = cityCell.x.mul(1.32).max(cityCell.y);
  const pane = smoothstep(0.232, 0.253, mask).oneMinus();
  const seed = uv().floor().dot(vec2(485.75, 41.15)).sin().mul(217.34).fract();
  const lit = smoothstep(0.79, 0.82, seed).mul(night).mul(pane);
  const wallColor = vec3(0.68, 0.504, 0.343)
    .mul(grit.mul(0.46).add(0.61))
    .mul(mix(1, 1.29, smoothstep(0.29, 0.305, mask).oneMinus()));
  district.colorNode = mix(wallColor, vec3(0.044, 0.053, 0.062).mul(seed.add(0.48)), pane);
  district.emissiveNode = vec3(0.84, 0.415, 0.139).mul(lit);
  const shop = new T.MeshStandardNodeMaterial({ roughness: 0.235, metalness: 0.42 });
  const section = p.x.add(p.z).div(4).floor().add(p.y.div(4.8).floor().mul(49)).sin().mul(5.2).fract();
  const reflection = texture(stone, st.mul(0.11)).r.mul(0.33).add(0.66);
  const transom = smoothstep(3.14, 3.22, p.y).mul(smoothstep(4.83, 4.88, p.y).oneMinus());
  shop.colorNode = vec3(0.046, 0.079, 0.092).mul(section.add(0.56)).mul(reflection).mul(transom.add(1));
  shop.emissiveNode = vec3(0.83, 0.425, 0.17)
    .mul(night)
    .mul(smoothstep(0.48, 0.57, section).add(0.13).add(transom.mul(0.6)));
  const clay = new T.MeshStandardNodeMaterial({ roughness: 0.82, side: T.DoubleSide });
  const ribs = p.x.mul(24).sin().add(p.z.mul(14).sin()).mul(0.055).add(0.93);
  clay.colorNode = vec3(0.411, 0.147, 0.068).mul(ribs).mul(grit.add(0.43));
  const crest = canvas(2048, (c) => {
    c.fillStyle = '#bb9f7e';
    c.fillRect(0, 0, 1024, 1024);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#3e3226';
    c.scale(1, 10);
    c.font = '44px Times New Roman';
    c.fillText('A   VITTORIO   EMANUELE   II.   I   MILANESI', 512, 52, 957);
  });
  const stucco = new T.MeshStandardNodeMaterial({ roughness: 0.84, side: T.DoubleSide });
  const wallNoise = texture(bump, st.mul(vec2(0.11, 0.056))).r;
  const lime = texture(stone, st.mul(0.25)).r.mul(0.093).add(0.93);
  const rainwash = texture(bump, st.mul(vec2(0.21, 0.017))).r;
  const limeWash = wallNoise.mul(0.24).add(0.76).mul(rainwash.mul(0.19).add(0.9)).mul(lime);
  const foot = smoothstep(-1, 4, p.y).mul(0.27).add(0.73);
  stucco.colorNode = limeWash.mul(vec3(0.824, 0.615, 0.441)).mul(foot);
  stucco.normalNode = bumpMap(texture(bump, st.mul(0.89)).r, float(0.044));
  const intonaco = new T.MeshStandardNodeMaterial({ roughness: 0.89 });
  intonaco.colorNode = limeWash.mul(vec3(0.77, 0.484, 0.382)).mul(foot);
  intonaco.normalNode = stucco.normalNode;
  const pietra = new T.MeshStandardNodeMaterial({ roughness: 0.76, side: T.DoubleSide });
  pietra.colorNode = limeWash
    .mul(vec3(0.78, 0.692, 0.552))
    .mul(edge.mul(0.42).add(0.58))
    .mul(foot);
  pietra.normalNode = bumpMap(texture(bump, st.mul(0.71)).r.add(edge.mul(0.23)), float(0.056));
  const shutter = new T.MeshStandardNodeMaterial({ roughness: 0.78 });
  const louvers = p.y.mul(81).sin().mul(0.21).add(0.76);
  shutter.colorNode = vec3(0.074, 0.095, 0.078).mul(louvers).mul(limeWash);
  shutter.normalNode = bumpMap(louvers, float(0.024));
  function windowFinish(store: boolean) {
    const atlas = canvas(2048, (c) => drawGlazing(c, store));
    sampled.push(atlas);
    const index = varying(instanceIndex.toFloat()).mul(0.618034).fract().mul(16).floor();
    const origin = vec2(index.mod(4), index.div(4).floor());
    const surface = texture(atlas, uv().mul(0.975).add(0.0125).add(origin).mul(0.25)).rgb;
    const mat = new T.MeshStandardNodeMaterial({ roughness: 0.265, metalness: 0.16 });
    const view = cameraPosition.sub(p).normalize();
    const grazing = float(1).sub(view.dot(normalWorld).abs()).pow(3);
    const sky = view.y.negate().add(0.17).clamp(0, 0.6);
    const reflection = vec3(0.24, 0.33, 0.39).mul(grazing.add(0.074)).mul(sky).mul(night.oneMinus());
    mat.colorNode = surface.mul(store ? 0.78 : 1.07).add(reflection);
    const lit = store ? night.mul(1.38).add(0.31) : night.mul(smoothstep(8, 11, index)).mul(2.1);
    mat.emissiveNode = surface
      .mul(store ? vec3(1, 0.84, 0.58) : vec3(1, 0.55, 0.23))
      .mul(lit)
      .mul(shopLight);
    return mat;
  }
  const sash = windowFinish(false),
    boutique = windowFinish(true);
  const procession = await bronzeImage;
  procession.colorSpace = T.SRGBColorSpace;
  procession.anisotropy = 12;
  const rosaFrieze = new T.MeshStandardMaterial({
    map: procession,
    roughness: 0.62,
    metalness: 0.31,
    bumpMap: procession,
    bumpScale: 0.079,
    side: T.DoubleSide,
  });
  const verderame = new T.MeshStandardNodeMaterial({
    roughness: 0.55,
    metalness: 0.43,
    side: T.DoubleSide,
  });
  const sculptUV = vec2(p.z.add(p.x.mul(0.63)), p.y.add(p.x.mul(0.29)));
  const patination = texture(stone, sculptUV.mul(0.67))
    .r.mul(0.71)
    .add(texture(bump, sculptUV.mul(1.84)).r.mul(0.33));
  const oxide = smoothstep(0.42, 0.79, patination.add(normalWorld.y.mul(0.125)));
  const tarnish = texture(bump, sculptUV.mul(vec2(3.2, 0.64))).r;
  verderame.colorNode = mix(vec3(0.052, 0.048, 0.034), vec3(0.189, 0.323, 0.263), oxide)
    .mul(tarnish.mul(0.73).add(0.52))
    .mul(normalWorld.y.mul(0.23).add(0.82));
  verderame.normalNode = bumpMap(tarnish, float(0.037));
  const lionStone = new T.MeshStandardNodeMaterial({ roughness: 0.75, side: T.DoubleSide });
  lionStone.colorNode = vec3(0.682, 0.63, 0.518)
    .mul(patination.mul(0.44).add(0.645))
    .mul(normalWorld.y.mul(0.18).add(0.84))
    .mul(smoothstep(0.88, 4.13, p.y).mul(0.32).add(0.68));
  lionStone.normalNode = bumpMap(texture(bump, sculptUV.mul(1.48)).r, float(0.041));
  const granito = new T.MeshStandardNodeMaterial({ roughness: 0.83 });
  granito.colorNode = vec3(0.462, 0.379, 0.316)
    .mul(edge.mul(0.48).add(0.52))
    .mul(texture(bump, st.mul(1.52)).r.mul(0.58).add(0.71))
    .mul(foot);
  granito.normalNode = bumpMap(texture(bump, st.mul(1.71)).r.add(edge.mul(0.17)), float(0.059));
  // Mottled gilded copper. The reflected sky and ground turn with the viewer.
  const gilt = new T.MeshStandardNodeMaterial({ metalness: 0.79, side: T.DoubleSide });
  const goldGrain = texture(bump, st.mul(3.63)).r;
  const roughGold = texture(stone, st.mul(1.68)).r;
  gilt.roughnessNode = goldGrain.mul(0.189).add(0.162);
  gilt.normalNode = bumpMap(goldGrain, float(0.055));
  gilt.colorNode = vec3(0.96, 0.563, 0.161).mul(roughGold.mul(0.42).add(0.7));
  const ray = p.sub(cameraPosition).normalize().reflect(normalWorld);
  const fill = ray.y.mul(0.41).add(0.54).add(ray.y.mul(4.36).sin().mul(0.12));
  const sheen = smoothstep(-0.05, 0.12, ray.y).mul(0.22).add(fill);
  gilt.emissiveNode = vec3(0.571, 0.292, 0.066)
    .mul(sheen)
    .mul(night.mul(-0.74).add(1))
    .mul(roughGold.mul(0.39).add(0.62));
  const [relief, normals] = await Promise.all(
    ['webp', 'png'].map((ext) => loader.loadAsync('/assets/niches.' + ext)),
  );
  installNiches(normals.image);
  relief.colorSpace = T.SRGBColorSpace;
  relief.anisotropy = 8;
  function luminous(map: T.Texture, gain: number) {
    const pane = new T.MeshStandardNodeMaterial({
      roughness: 0.46,
      metalness: 0.17,
      side: T.DoubleSide,
    });
    const tint = texture(map, uv()).rgb;
    pane.colorNode = tint.mul(0.18);
    pane.emissiveNode = tint
      .mul(glassGain)
      .mul(gain)
      .mul(night.mul(-0.71).add(1))
      .mul(mix(0.012, 1, uniformIndoor));
    return pane;
  }
  const niche = new T.MeshStandardNodeMaterial({ side: T.DoubleSide, roughness: 0.76 });
  const frame = texture(relief, uv())
    .rgb.mul(0.81)
    .add(vec3(0.088, 0.076, 0.054));
  const inlayStone = texture(stone, uv())
    .rgb.mul(0.7)
    .add(vec3(0.17, 0.164, 0.154))
    .mul(vec3(0.832, 0.764, 0.634));
  const cast = mix(frame, inlayStone, float(uv().x.greaterThan(1))).mul(attribute('patina', 'float'));
  niche.colorNode = cast;
  const carvingKey = normalWorld.dot(vec3(-0.412, 0.71, 0.56)).max(0);
  niche.emissiveNode = cast
    .mul(vec3(0.206, 0.175, 0.122))
    .mul(carvingKey.mul(1.98).add(0.39))
    .mul(capitalReturn)
    .mul(lanternGain);
  normals.dispose();
  const spot = pbr(0xffffff);
  spot.emissive.set(0xe6f5ff);
  spot.emissiveIntensity = 36;
  const vault = new T.MeshStandardNodeMaterial({ side: T.DoubleSide, roughness: 0.93 });
  const plaster = texture(stone, p.xz.mul(0.094)).rgb.mul(vec3(0.217, 0.143, 0.062));
  const age = texture(bump, p.xz.mul(0.129)).r;
  vault.colorNode = plaster.mul(age.add(0.32));
  const vaultFill = age
    .mul(0.117)
    .add(0.033)
    .mul(smoothstep(89, 111, p.z.negate()).oneMinus());
  vault.emissiveNode = plaster
    .mul(vec3(0.974, 0.86, 0.475))
    .mul(vaultFill.add(0.047))
    .mul(lanternGain);
  vault.normalNode = bumpMap(age, float(0.135));
  const rib = pbr(0x463425, 0.84);
  rib.map = stone;
  const [chased, reliefMap] = await Promise.all(
    ['webp', 'png'].map((ext) => loader.loadAsync('/assets/repousse.' + ext)),
  );
  chased.colorSpace = T.SRGBColorSpace;
  chased.anisotropy = 8;
  const [reliefs, cut, banner, portrait, closeups, apostle] = await Promise.all(
    [
      'vestry.webp',
      'vestry.png',
      'banner.webp',
      'medeghino.webp',
      'allegorie.webp',
      'bartolomeo.webp',
    ].map((file) => loader.loadAsync('/assets/' + file)),
  );
  banner.colorSpace = T.SRGBColorSpace;
  banner.anisotropy = 16;
  const standard = art(banner, 0.62);
  standard.roughness = 0.41;
  reliefs.colorSpace = T.SRGBColorSpace;
  reliefs.anisotropy = 16;
  const vestry = art(reliefs, 0.47);
  vestry.bumpMap = asHeight(cut);
  vestry.bumpScale = 0.029;
  vestry.roughness = 0.68;
  const repousse = art(chased, 0.37);
  repousse.bumpMap = asHeight(reliefMap);
  repousse.bumpScale = 0.016;
  repousse.metalness = 0.26;
  repousse.roughness = 0.57;
  portrait.colorSpace = T.SRGBColorSpace;
  portrait.anisotropy = 16;
  const breccia = art(portrait, 0.61);
  breccia.roughness = 0.43;
  breccia.bumpMap = portrait;
  breccia.bumpScale = 0.011;
  const castMetal = art(portrait, 0.89);
  castMetal.metalness = 0.44;
  castMetal.roughness = 0.35;
  castMetal.bumpMap = portrait;
  castMetal.bumpScale = 0.024;
  closeups.anisotropy = 16;
  closeups.colorSpace = T.SRGBColorSpace;
  const allegorie = art(closeups, 0.75);
  allegorie.metalness = 0.45;
  allegorie.roughness = 0.38;
  allegorie.bumpMap = closeups;
  allegorie.bumpScale = 0.019;
  apostle.colorSpace = T.SRGBColorSpace;
  apostle.anisotropy = 16;
  const agrate = art(apostle, 0.48);
  agrate.roughness = 0.61;
  agrate.bumpMap = apostle;
  agrate.bumpScale = 0.006;
  const plinth = art(stone, 0.27);
  plinth.color.set(0xe6dcc2);
  plinth.roughness = 0.69;
  plinth.bumpMap = bump;
  plinth.bumpScale = 0.016;
  const palette: Palette = {
    plinth,
    agrate,
    allegorie,
    breccia,
    patina: castMetal,
    vestry,
    standard,
    repousse,
    spot,
    diaper,
    petal,
    soffit,
    wallFigure,
    niche,
    vault,
    rib,
    gilt,
    inlay: new T.MeshStandardMaterial({
      map: canvas(2048, inlay),
      roughness: 0.39,
      side: T.DoubleSide,
    }),
    fan: new T.MeshStandardMaterial({ map: canvas(1024, fan), roughness: 0.59, metalness: 0.18 }),
    district,
    terracotta: pbr(0xb07454),
    sash,
    boutique,
    intonaco,
    pietra,
    shutter,
    rosso: pbr(0x954c36),
    shop,
    clay,
    iron: pbr(0x273330, 0.51, 0.38),
    stucco,
    granito,
    rosaFrieze,
    verderame,
    lionStone,
    copper: pbr(0x545747, 0.51, 0.55),
    canopy: new T.MeshStandardMaterial({
      color: 0x87b8c0,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      side: T.DoubleSide,
      roughness: 0.22,
      metalness: 0.32,
    }),
    crest: new T.MeshStandardMaterial({ map: crest }),
    north,
    south,
    effigy,
    figure,
    brocade,
    earth,
    brick,
    silver: pbr(0xe4e2df, 0.31, 0.56),
    lunette,
    carving,
    capital,
    frontal: art(frontal, 0.246),
    choirSouth: art(choirSouth, 0.031),
    sole: luminous(sole, 2.42),
    panes: luminous(panes, 2.67),
    eastLeft: luminous(clerestory[0], 1.07),
    eastCentre: luminous(clerestory[1], 1.24),
    eastRight: luminous(clerestory[2], 1.07),
    bannerNorth: art(leftCanvas, 0.604),
    bannerSouth: art(rightCanvas, 0.748),
    passion: art(passion, 0.019),
    saints: art(saints, 0.023),
    stone: block(1),
    trim: block(1.19),
    shade: block(0.493),
    inside: block(0.43, true),
    floor,
    paving,
    glass: windowMat,
    text: plaque,
    bronze: pbr(0x564e3b, 0.43, 0.6),
    gold: pbr(0xf5b542, 0.29, 0.61),
    dark: pbr(0x1e1a18),
    wood: pbr(0x57321d, 0.48),
    red: pbr(0x843024),
    plaster: pbr(0xddc1a0),
    slate: pbr(0x76695f),
    lead: pbr(0x37352e, 0.55, 0.4),
    lamp: light,
    streetLamp,
  };
  return palette;
}
export const uniformIndoor = uniform(0);
