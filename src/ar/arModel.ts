import { BufferGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createLampGeometry, createShadeGeometry } from '../components/lampGeometry';
import { Lamp } from '../geometry/lamp';

/** The lamp in metres with y up, standing on the ground, which is how AR viewers want it */
export const createArModel = (lamp: Lamp): Group => {
  const place = (geometry: BufferGeometry, creaseAngle: number) =>
    mergeVertices(toCreasedNormals(geometry, creaseAngle), 1e-3) // makes the file for phones a lot smaller
      .translate(0, 0, lamp.base.sideHeight)
      .rotateX(-Math.PI / 2)
      .scale(0.001, 0.001, 0.001);

  const model = new Group();
  const body = new MeshStandardMaterial({ name: 'lamp', color: '#efe3b8', emissive: '#ffb347', emissiveIntensity: 0.15, roughness: 0.8 });
  model.add(new Mesh(place(createLampGeometry(lamp), Math.PI / 9), body));
  const shade = createShadeGeometry(lamp);
  if (shade) model.add(new Mesh(place(shade, Math.PI / 3), new MeshStandardMaterial({ name: 'shade', color: '#ffffff', roughness: 0.6, transparent: true, opacity: 0.5 })));
  return model;
};

export const disposeModel = (model: Group) => model.children.forEach((mesh) => (mesh as Mesh).geometry.dispose());
