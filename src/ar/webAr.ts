import { DirectionalLight, HemisphereLight, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, RingGeometry, Scene, WebGLRenderer } from 'three';
import { Lamp } from '../geometry/lamp';
import { createArModel, disposeModel } from './arModel';

const createOverlay = (onClose: () => void) => {
  const overlay = document.createElement('div');
  overlay.className = 'fixed inset-0 z-50 flex touch-none flex-col items-center justify-between p-6';
  const hint = document.createElement('p');
  hint.className = 'rounded-md bg-background/90 px-3 py-2 text-center text-sm';
  const close = document.createElement('button');
  close.className = 'rounded-md bg-background px-6 py-3 text-sm font-medium';
  close.textContent = 'Close';
  close.onclick = onClose;
  close.addEventListener('beforexrselect', (e) => e.preventDefault()); // otherwise closing also places the lamp
  overlay.append(hint, close);
  document.body.append(overlay);
  return { overlay, setHint: (text: string) => (hint.textContent = text) };
};

/** Shows the lamp in real size through the camera, resolves when the visitor is done */
export const startWebAr = async (lamp: Lamp): Promise<void> => {
  let session: XRSession | undefined;
  const { overlay, setHint } = createOverlay(() => session?.end());

  try {
    session = await (navigator.xr as XRSystem).requestSession('immersive-ar', {
      requiredFeatures: ['hit-test'],
      optionalFeatures: ['dom-overlay'],
      domOverlay: { root: overlay },
    });
  } catch (e) {
    overlay.remove();
    throw e;
  }

  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  const ended = new Promise<void>((resolve) => session?.addEventListener('end', () => resolve()));
  const model = createArModel(lamp);
  model.visible = false;
  const target = new Mesh(new RingGeometry(0.06, 0.07, 32).rotateX(-Math.PI / 2), new MeshBasicMaterial());
  target.matrixAutoUpdate = false;
  target.visible = false;
  const light = new DirectionalLight('#ffffff', 1.5);
  light.position.set(1, 3, 1);
  const camera = new PerspectiveCamera(); // gets the position of the phone
  const scene = new Scene().add(new HemisphereLight('#ffffff', '#b0a090', 1.8), light, model, target);

  try {
    setHint('Move your phone slowly to find a table or the floor');
    renderer.xr.enabled = true;
    renderer.xr.setReferenceSpaceType('local');
    let hitTest: XRHitTestSource | undefined;

    // before the session starts, otherwise there is a second loop without any frames
    renderer.setAnimationLoop((_, frame) => {
      const space = renderer.xr.getReferenceSpace();
      const pose = hitTest && space && frame?.getHitTestResults(hitTest)[0]?.getPose(space);
      if (pose && !target.visible && !model.visible) setHint('Tap to place the lamp');
      target.visible = Boolean(pose);
      if (pose) target.matrix.fromArray(pose.transform.matrix);
      renderer.render(scene, camera);
    });
    await renderer.xr.setSession(session);
    hitTest = await session.requestHitTestSource?.({ space: await session.requestReferenceSpace('viewer') });

    let [startX, lastX, isDragged] = [0, 0, false];
    overlay.addEventListener('touchstart', (e) => ([startX, lastX, isDragged] = [e.touches[0].clientX, e.touches[0].clientX, false]));
    overlay.addEventListener('touchmove', (e) => {
      const x = e.touches[0].clientX;
      isDragged ||= Math.abs(x - startX) > 10;
      if (isDragged) model.rotation.y += (x - lastX) * 0.01;
      lastX = x;
    });
    session.addEventListener('select', () => {
      if (!target.visible || isDragged) return; // the end of a drag is a select as well
      model.position.setFromMatrixPosition(new Matrix4().copy(target.matrix));
      model.visible = true;
      setHint('Tap to move the lamp, drag to turn it');
    });

    await ended;
  } finally {
    renderer.setAnimationLoop(null);
    await session.end().catch(() => undefined); // already ended, unless something went wrong
    disposeModel(model);
    target.geometry.dispose();
    renderer.dispose();
    overlay.remove();
  }
};
