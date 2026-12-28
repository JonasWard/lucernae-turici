import { Box3, BufferAttribute, BufferGeometry, Mesh, Vector3 } from 'three';
import { OBJExporter } from 'three/examples/jsm/exporters/OBJExporter.js';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createBaseMesh } from '../geometry/baseMesh';
import { Lamp } from '../geometry/lamp';
import { createLampMesh, Triangle } from '../geometry/lampMesh';
import { createLampPoints } from '../geometry/lampPoints';
import { createShadeMesh } from '../geometry/shadeMesh';

const LAMP_CREASE_ANGLE = Math.PI / 9;
const SHADE_CREASE_ANGLE = Math.PI / 3;

const toGeometry = (triangles: Triangle[]): BufferGeometry => {
  const positions = new Float32Array(triangles.length * 9);
  let i = 0;
  // a lot faster than flattening
  for (const triangle of triangles) for (const p of triangle) for (const x of p) positions[i++] = x;
  if (!positions.every(isFinite)) throw new Error('the lamp has points without a position');
  return new BufferGeometry().setAttribute('position', new BufferAttribute(positions, 3));
};

/** Lamp and base in millimetres, with z up. Since version 5 lamps come with their own normals */
export const createLampGeometry = (lamp: Lamp, divisions?: number): BufferGeometry => {
  if (lamp.version < 5) return toGeometry([...createLampMesh(lamp, divisions), ...createBaseMesh(lamp)]);

  const { positions, normals, indices } = createLampPoints(lamp, divisions);
  if (!positions.every(isFinite)) throw new Error('the lamp has points without a position');
  const body = new BufferGeometry()
    .setAttribute('position', new BufferAttribute(positions, 3))
    .setAttribute('normal', new BufferAttribute(normals, 3))
    .setIndex(new BufferAttribute(indices, 1));
  return mergeGeometries([body, mergeVertices(toCreasedNormals(toGeometry(createBaseMesh(lamp)), LAMP_CREASE_ANGLE))]);
};

/** The shade on its own, null for a lamp without one */
export const createShadeGeometry = (lamp: Lamp, pointsPerBump?: number): BufferGeometry | null => {
  const triangles = createShadeMesh(lamp, pointsPerBump);
  return triangles.length ? toGeometry(triangles) : null;
};

/** Lamp and shade the way they look on the screen: round surfaces smooth, edges sharp */
export const createViewGeometry = (lamp: Lamp): { body: BufferGeometry; shade: BufferGeometry | null } => {
  const [body, shade] = [createLampGeometry(lamp), createShadeGeometry(lamp)];
  return {
    body: body.hasAttribute('normal') ? body : toCreasedNormals(body, LAMP_CREASE_ANGLE),
    shade: shade && toCreasedNormals(shade, SHADE_CREASE_ANGLE),
  };
};

/** Width, depth and height including the base */
export const getLampSize = (lamp: Lamp): string => {
  const box = new Box3();
  [createLampGeometry(lamp), createShadeGeometry(lamp)].forEach((geometry) => {
    if (geometry) box.union(new Box3().setFromBufferAttribute(geometry.getAttribute('position') as BufferAttribute));
  });
  const size = box.getSize(new Vector3());
  return `${size.toArray().map(Math.round).join(' × ')} mm`;
};

const EXPORT_DIVISIONS = 32;
const EXPORT_POINTS_PER_BUMP = 16;

export const downloadLamp = (lamp: Lamp, name: string, type: 'stl' | 'obj', part: 'lamp' | 'shade' = 'lamp') => {
  const geometry = part === 'shade' ? createShadeGeometry(lamp, EXPORT_POINTS_PER_BUMP) : createLampGeometry(lamp, EXPORT_DIVISIONS);
  if (!geometry) return;
  const mesh = new Mesh(geometry);
  const data = type === 'stl' ? new STLExporter().parse(mesh, { binary: true }) : new OBJExporter().parse(mesh);

  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([data as BlobPart]));
  link.download = `${part}-${name}.${type}`;
  link.click();
  URL.revokeObjectURL(link.href);
};
