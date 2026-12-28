import { Box3, BufferAttribute, BufferGeometry, Mesh, Vector3 } from 'three';
import { OBJExporter } from 'three/examples/jsm/exporters/OBJExporter.js';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { createBaseMesh } from '../geometry/baseMesh';
import { Lamp } from '../geometry/lamp';
import { createLampMesh } from '../geometry/lampMesh';

/** Lamp and base in millimetres, with z up */
export const createLampGeometry = (lamp: Lamp, divisions?: number): BufferGeometry => {
  const geometry = new BufferGeometry();
  const positions = new Float32Array([createLampMesh(lamp, divisions), createBaseMesh(lamp)].flat(3));
  if (!positions.every(isFinite)) throw new Error('the lamp has points without a position');
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  return geometry;
};

/** Width, depth and height including the base */
export const getLampSize = (lamp: Lamp): string => {
  const geometry = createLampGeometry(lamp);
  geometry.computeBoundingBox();
  const size = (geometry.boundingBox as Box3).getSize(new Vector3());
  return `${size.toArray().map(Math.round).join(' × ')} mm`;
};

const EXPORT_DIVISIONS = 32;

export const downloadLamp = (lamp: Lamp, name: string, type: 'stl' | 'obj') => {
  const mesh = new Mesh(createLampGeometry(lamp, EXPORT_DIVISIONS));
  const data = type === 'stl' ? new STLExporter().parse(mesh, { binary: true }) : new OBJExporter().parse(mesh);

  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([data as BlobPart]));
  link.download = `lamp-${name}.${type}`;
  link.click();
  URL.revokeObjectURL(link.href);
};
