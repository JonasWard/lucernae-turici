import { Bounds, GizmoHelper, GizmoViewcube, OrbitControls, useBounds } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import React, { useDeferredValue, useEffect, useMemo, useRef } from 'react';
import { BufferGeometry, Vector3 } from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Lamp } from '../geometry/lamp';
import { createLampGeometry } from './lampGeometry';

const CREASE_ANGLE = Math.PI / 9;

const VIEW_DIRECTION = new Vector3(1, 0.7, 1).normalize();

interface IViewerProps {
  lamp: Lamp;
  wireframe: boolean;
  placeKey: string; // when this changes the camera goes back to its first position
  fitKey: string; // when this changes the camera moves until the whole lamp is visible
  bottom: number | string; // space to keep free
  onResult: (isShown: boolean) => void; // false when there is no geometry for the lamp, then the last one stays visible
}

type ILampMeshProps = Pick<IViewerProps, 'lamp' | 'placeKey' | 'fitKey' | 'wireframe' | 'onResult'>;

const LampMesh: React.FC<ILampMeshProps> = ({ lamp, wireframe, placeKey, fitKey, onResult }) => {
  const last = useRef<BufferGeometry>(new BufferGeometry());
  const [geometry, isShown] = useMemo(() => {
    try {
      last.current = toCreasedNormals(createLampGeometry(lamp), CREASE_ANGLE);
      return [last.current, true];
    } catch (e) {
      console.error(e);
      return [last.current, false];
    }
  }, [lamp]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => onResult(isShown), [isShown]);

  const bounds = useBounds();
  const camera = useThree((state) => state.camera);
  const height = useThree((state) => state.size.height);
  useEffect(() => {
    const { center, distance } = bounds.refresh().clip().getSize();
    camera.position.copy(VIEW_DIRECTION).multiplyScalar(distance).add(center);
  }, [placeKey]);
  useEffect(() => {
    bounds.refresh().clip().fit();
  }, [placeKey, fitKey, height]);

  return (
    <mesh geometry={geometry} rotation-x={-Math.PI / 2}>
      <meshStandardMaterial color='#e3d9ac' roughness={0.8} wireframe={wireframe} />
    </mesh>
  );
};

export const Viewer: React.FC<IViewerProps> = ({ lamp, wireframe, placeKey, fitKey, bottom, onResult }) => {
  // while dragging the inputs stay responsive, the lamp follows as fast as it can
  const deferred = useDeferredValue(useMemo(() => ({ lamp, placeKey, fitKey }), [lamp, placeKey, fitKey]));

  return (
    <div className='fixed inset-0 touch-none' style={{ bottom }}>
      <Canvas frameloop='demand' camera={{ position: [250, 220, 250], fov: 35, near: 1, far: 20000 }}>
        <hemisphereLight args={['#ffffff', '#b9a9c9', 1.6]} />
        <directionalLight position={[200, 300, 100]} intensity={2} />
        <directionalLight position={[-200, 100, -150]} intensity={0.6} />
        <Bounds margin={1.25} maxDuration={0.4}>
          <LampMesh {...deferred} wireframe={wireframe} onResult={onResult} />
        </Bounds>
        <OrbitControls makeDefault />
        <GizmoHelper alignment='bottom-left' margin={[56, 56]}>
          <GizmoViewcube font='bold 30px sans-serif' color='#ffffff' textColor='#222222' strokeColor='#888888' hoverColor='#d8d0f0' />
        </GizmoHelper>
      </Canvas>
    </div>
  );
};
