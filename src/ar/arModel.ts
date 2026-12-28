import { BufferGeometry, Mesh, MeshStandardMaterial } from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createLampGeometry } from '../components/lampGeometry';
import { Lamp } from '../geometry/lamp';

/** The lamp in metres with y up, standing on the ground, which is how AR viewers want it */
export const createArModel = (lamp: Lamp): Mesh<BufferGeometry, MeshStandardMaterial> => {
  const geometry = toCreasedNormals(createLampGeometry(lamp), Math.PI / 9);
  geometry
    .translate(0, 0, lamp.base.sideHeight)
    .rotateX(-Math.PI / 2)
    .scale(0.001, 0.001, 0.001);
  return new Mesh(geometry, new MeshStandardMaterial({ name: 'lamp', color: '#efe3b8', emissive: '#ffb347', emissiveIntensity: 0.15, roughness: 0.8 }));
};
