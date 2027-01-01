import * as T from 'three/webgpu';

// Never rewrite the instance buffers. Preserve indices even for coplanar
// details. Compute a separate contiguous prefix for the floor reflection.
export function visiblePrefix(boxes: T.Box3[], frustum: T.Frustum, step: number, total: number) {
  for (let i = boxes.length - 1; i >= 0; i -= 1) {
    if (frustum.intersectsBox(boxes[i])) return Math.min(total, (i + 1) * step);
  }
  return 0;
}

export function renderFrustum() {
  const pv = new T.Matrix4();
  const model = new T.Matrix4();
  const lens = new T.Matrix4();
  const frustum = new T.Frustum();
  let previous: T.Camera | undefined;
  return (camera: T.Camera) => {
    if (
      previous !== camera ||
      !lens.equals(camera.projectionMatrix) ||
      !model.equals(camera.matrixWorldInverse)
    ) {
      previous = camera;
      model.copy(camera.matrixWorldInverse);
      lens.copy(camera.projectionMatrix);
      frustum.setFromProjectionMatrix(pv.multiplyMatrices(lens, model), camera.coordinateSystem);
    }
    return frustum;
  };
}

export function trimInstances(
  mesh: T.InstancedMesh,
  boxes: T.Box3[],
  step: number,
  inside: () => boolean,
  getFrustum: ReturnType<typeof renderFrustum>,
  shadowUpdate = () => false,
) {
  const { count, geometry } = mesh;
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    // During a light update use each pass's projection, including the
    // orthographic shadow camera. Never reuse the eye's range for a shadow.
    const trim =
      camera instanceof T.PerspectiveCamera
        ? inside() || shadowUpdate()
        : camera instanceof T.OrthographicCamera && shadowUpdate();
    mesh.count =
      trim && mesh.geometry === geometry
        ? visiblePrefix(boxes, getFrustum(camera), step, count)
        : count;
  };
  mesh.onAfterRender = () => {
    mesh.count = count;
  };
}
