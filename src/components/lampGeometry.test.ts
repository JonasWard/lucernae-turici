import { expect, test } from 'bun:test';
import { BufferAttribute, Mesh } from 'three';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { Lamp } from '../geometry/lamp';
import { countOpenEdges } from '../geometry/testHelpers';
import { createLampGeometry, createViewGeometry } from './lampGeometry';

const lamp: Lamp = {
  version: 5,
  extrusion: { type: 'gothic', radiusTop: 0.5, pointedness: 0.3, insetTop: 0.2, insetBottom: 0.2, insetSides: 0.2 },
  footprint: { type: 'malculmius', circleRadius: 35, circleDivisions: 5, angleSplit: 0.5, offsetA: 5, offsetB: 0, innerRadius: 5 },
  heights: { totalHeight: 150, storyCount: 5, method: { type: 'none' } },
  base: { sideHeight: 20, sideInnerRadius: 5 },
  preProcessing: { warp: { type: 'none' }, twist: { type: 'incremental', absolute: false, total: 20, angle: 2 } },
  smoothing: { around: 1, up: 1, bulge: 0.2 },
};

test('the lamp keeps its own normals on the screen, older ones get them from their shape', () => {
  const body = createLampGeometry(lamp);
  expect(createViewGeometry(lamp).body.getAttribute('normal').array).toEqual(body.getAttribute('normal').array);
  const old = { ...lamp, version: 4, preProcessing: { ...lamp.preProcessing!, smooth: true } };
  expect(createLampGeometry(old).hasAttribute('normal')).toBe(false);
  expect(createViewGeometry(old).body.hasAttribute('normal')).toBe(true);
});

test('an exported file is closed and has the size of the lamp', () => {
  const geometry = createLampGeometry(lamp, 12);
  const { buffer } = new STLExporter().parse(new Mesh(geometry), { binary: true }) as DataView;
  const read = new STLLoader().parse(buffer as ArrayBuffer);
  const positions = (read.getAttribute('position') as BufferAttribute).array as Float32Array;
  expect(countOpenEdges({ positions, indices: Uint32Array.from({ length: positions.length / 3 }, (_, i) => i) })).toBe(0);
  geometry.computeBoundingBox();
  read.computeBoundingBox();
  expect(read.boundingBox).toEqual(geometry.boundingBox!);
  expect(read.boundingBox!.min.z).toBe(-20);
});
