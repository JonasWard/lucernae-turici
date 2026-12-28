import { Color3, Mesh, Scene, StandardMaterial, VertexData } from '@babylonjs/core';
import { createBaseMesh } from '../geometry/baseMesh';
import { Lamp } from '../geometry/lamp';
import { createLampMesh } from '../geometry/lampMesh';

export const LAMP_MESH = 'lampMesh';

export const renderLamp = (lamp: Lamp, scene: Scene, wireframe: boolean) => {
  scene.getMeshByName(LAMP_MESH)?.dispose(false, true);

  const data = new VertexData();
  // from z up to the left handed y up of babylon
  data.positions = [...createLampMesh(lamp), ...createBaseMesh(lamp)].flatMap(([a, b, c]) => [a, c, b].flatMap(([x, y, z]) => [x, z, -y]));
  data.indices = data.positions.slice(0, data.positions.length / 3).map((_, i) => i);
  const normals: number[] = [];
  VertexData.ComputeNormals(data.positions, data.indices, normals);
  data.normals = normals;

  const mesh = new Mesh(LAMP_MESH, scene);
  data.applyToMesh(mesh);
  const material = new StandardMaterial('lampMaterial', scene);
  material.wireframe = wireframe;
  if (!wireframe) material.emissiveColor = new Color3(0.67, 0.64, 0.49);
  mesh.material = material;
};
