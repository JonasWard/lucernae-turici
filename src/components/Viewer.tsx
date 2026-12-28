import { Bounds, GizmoHelper, GizmoViewcube, OrbitControls, useBounds } from '@react-three/drei';
import { Canvas, RootState, useThree } from '@react-three/fiber';
import React, { useDeferredValue, useEffect, useMemo, useRef } from 'react';
import { BufferGeometry, MathUtils, PerspectiveCamera, Sphere, Vector3 } from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Lamp } from '../geometry/lamp';
import { createLampGeometry, createShadeGeometry } from './lampGeometry';

const CREASE_ANGLE = Math.PI / 9;

const SHADE_CREASE_ANGLE = Math.PI / 3;

const VIEW_DIRECTION = new Vector3(1, 0.7, 1).normalize();

const PICTURE_SIZE = 96;
const PICTURE_DELAY = 1000;

const takePicture = ({ gl, scene, camera, invalidate }: RootState): string => {
  gl.render(scene, camera); // the canvas is only filled right after rendering
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PICTURE_SIZE;
  const { width, height } = gl.domElement;
  const side = Math.min(width, height);
  canvas.getContext('2d')?.drawImage(gl.domElement, (width - side) / 2, (height - side) / 2, side, side, 0, 0, PICTURE_SIZE, PICTURE_SIZE);
  invalidate();
  return canvas.toDataURL('image/webp', 0.7);
};

interface IViewerProps {
  lamp: Lamp;
  wireframe: boolean;
  isShadeVisible: boolean;
  placeKey: string; // when this changes the camera goes back to its first position
  fitKey: string; // when this changes the camera moves until the whole lamp is visible
  bottom: number | string; // space to keep free
  onPicture: (picture: string) => void; // small picture of the lamp, some time after it changed
  onResult: (isShown: boolean) => void; // false when there is no geometry for the lamp, then the last one stays visible
}

type ILampMeshProps = Pick<IViewerProps, 'lamp' | 'placeKey' | 'fitKey' | 'wireframe' | 'isShadeVisible' | 'onResult' | 'onPicture'>;

const LampMesh: React.FC<ILampMeshProps> = ({ lamp, wireframe, isShadeVisible, placeKey, fitKey, onResult, onPicture }) => {
  const last = useRef<{ body: BufferGeometry; shade: BufferGeometry | null }>({ body: new BufferGeometry(), shade: null });
  const [geometry, isShown] = useMemo(() => {
    try {
      const shade = createShadeGeometry(lamp);
      last.current = { body: toCreasedNormals(createLampGeometry(lamp), CREASE_ANGLE), shade: shade && toCreasedNormals(shade, SHADE_CREASE_ANGLE) };
      return [last.current, true];
    } catch (e) {
      console.error(e);
      return [last.current, false];
    }
  }, [lamp]);
  useEffect(
    () => () => {
      geometry.body.dispose();
      geometry.shade?.dispose();
    },
    [geometry]
  );
  useEffect(() => onResult(isShown), [isShown]);

  const get = useThree((state) => state.get);
  useEffect(() => {
    const timeout = setTimeout(() => onPicture(takePicture(get())), PICTURE_DELAY);
    return () => clearTimeout(timeout);
  }, [geometry]);

  const bounds = useBounds();
  const camera = useThree((state) => state.camera as PerspectiveCamera);
  const { width, height } = useThree((state) => state.size);
  const placedKey = useRef<string | null>(null);
  useEffect(() => {
    const { box, center } = bounds.refresh().clip().getSize();
    const isPlaced = placedKey.current === placeKey;
    placedKey.current = placeKey;

    // the distance from where a sphere around the lamp fits in both directions, seen from any side
    const halfAngle = Math.atan(Math.tan(MathUtils.degToRad(camera.fov / 2)) * Math.min(1, width / height));
    const distance = (box.getBoundingSphere(new Sphere()).radius / Math.sin(halfAngle)) * 1.05;
    const direction = isPlaced ? camera.position.clone().sub(center).normalize() : VIEW_DIRECTION;
    if (!isPlaced) camera.position.copy(center).addScaledVector(direction, distance);
    bounds.moveTo(center.clone().addScaledVector(direction, distance)).lookAt({ target: center });
  }, [placeKey, fitKey, width, height]);

  return (
    <group rotation-x={-Math.PI / 2}>
      <mesh geometry={geometry.body}>
        <meshStandardMaterial color='#e3d9ac' roughness={0.8} wireframe={wireframe} />
      </mesh>
      {geometry.shade && isShadeVisible ? (
        <mesh geometry={geometry.shade}>
          <meshStandardMaterial color='#ffffff' roughness={0.6} transparent opacity={0.4} depthWrite={false} wireframe={wireframe} />
        </mesh>
      ) : null}
    </group>
  );
};

export const Viewer: React.FC<IViewerProps> = ({ lamp, wireframe, isShadeVisible, placeKey, fitKey, bottom, onResult, onPicture }) => {
  // while dragging the inputs stay responsive, the lamp follows as fast as it can
  const deferred = useDeferredValue(useMemo(() => ({ lamp, placeKey, fitKey }), [lamp, placeKey, fitKey]));

  return (
    <div className='fixed inset-0 touch-none' style={{ bottom }}>
      <Canvas frameloop='demand' camera={{ position: [250, 220, 250], fov: 35, near: 1, far: 20000 }}>
        <hemisphereLight args={['#ffffff', '#b9a9c9', 1.6]} />
        <directionalLight position={[200, 300, 100]} intensity={2} />
        <directionalLight position={[-200, 100, -150]} intensity={0.6} />
        <Bounds maxDuration={0.4}>
          <LampMesh {...deferred} wireframe={wireframe} isShadeVisible={isShadeVisible} onResult={onResult} onPicture={onPicture} />
        </Bounds>
        <OrbitControls makeDefault />
        <GizmoHelper alignment='bottom-left' margin={[56, 56]}>
          <GizmoViewcube font='bold 30px sans-serif' color='#ffffff' textColor='#222222' strokeColor='#888888' hoverColor='#d8d0f0' />
        </GizmoHelper>
      </Canvas>
    </div>
  );
};
