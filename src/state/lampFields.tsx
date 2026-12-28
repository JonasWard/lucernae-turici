import React, { ReactNode } from 'react';
import { BsFillGrid3X3GapFill } from 'react-icons/bs';
import { CiLineHeight } from 'react-icons/ci';
import { FaArchway, FaRegSquare, FaVectorSquare } from 'react-icons/fa';
import { FaRegCircle } from 'react-icons/fa6';
import { GiArabicDoor, GiBridge, GiColumnVase, GiFootprint, GiPoolTriangle } from 'react-icons/gi';
import { PiCubeFocusFill, PiLampLight, PiRainbowLight, PiStackPlusFill, PiWaveSine } from 'react-icons/pi';
import { TbBlob, TbCylinder, TbHexagonalPrism, TbHexagons, TbSum } from 'react-icons/tb';

/** How a field is shown, looked up by "parent.name" and then by "name" */
interface FieldInfo {
  label: string;
  unit?: string;
  options?: string[]; // for integers that are a choice
}

export const PANELS: { name: string; label: string; icon: ReactNode }[] = [
  { name: 'extrusion', label: 'Openings', icon: <FaArchway /> },
  { name: 'footprint', label: 'Floor plan', icon: <GiFootprint /> },
  { name: 'heights', label: 'Storeys', icon: <CiLineHeight /> },
  { name: 'base', label: 'Base', icon: <GiColumnVase /> },
  { name: 'shade', label: 'Shade', icon: <PiLampLight /> },
  { name: 'preProcessing', label: 'Width and twist', icon: <PiCubeFocusFill /> },
  { name: 'smoothing', label: 'Smoothing', icon: <TbBlob /> },
];

const FIELDS: Record<string, FieldInfo> = {
  extrusion: { label: 'Opening shape' },
  radiusTop: { label: 'Arch height' },
  // the names in the data are the wrong way around
  insetTop: { label: 'Wall below opening' },
  insetBottom: { label: 'Wall above opening' },
  insetSides: { label: 'Wall beside opening' },
  pointedness: { label: 'Arch roundness' },
  divisionPointedness: { label: 'Small arch roundness' },
  divisionCount: { label: 'Small arches' },
  divisionResolution: { label: 'Small arch smoothness' },

  footprint: { label: 'Plan shape' },
  size: { label: 'Cell size', unit: 'mm' },
  xCount: { label: 'Rows' },
  yCount: { label: 'Extra columns' },
  shellThickness: { label: 'Filling', options: ['Massive', '1 layer', '2 layers', '3 layers'] },
  bufferInside: { label: 'Inner rim', unit: 'mm' },
  radius0: { label: 'Core radius', unit: 'mm' },
  radius1: { label: 'First ring width', unit: 'mm' },
  radius2: { label: 'Second ring width', unit: 'mm' },
  bufferOutside: { label: 'Outer rim', unit: 'mm' },
  segments: { label: 'Sides' },
  circleRadius: { label: 'Radius', unit: 'mm' },
  circleDivisions: { label: 'Points' },
  angleSplit: { label: 'Point width' },
  offsetA: { label: 'Point offset', unit: 'mm' },
  offsetB: { label: 'Gap offset', unit: 'mm' },
  innerRadius: { label: 'Hole radius', unit: 'mm' },

  totalHeight: { label: 'Total height', unit: 'mm' },
  baseHeight: { label: 'Storey height', unit: 'mm' },
  storyCount: { label: 'Storeys' },
  method: { label: 'Storey rhythm' },
  'method.angle': { label: 'Growth per storey' },
  'method.period': { label: 'Wave speed' },
  'method.phaseShift': { label: 'Wave start', unit: '°' },

  sideHeight: { label: 'Base height', unit: 'mm' },
  sideInnerRadius: { label: 'Fitting hole radius', unit: 'mm' },

  warp: { label: 'Width' },
  twist: { label: 'Twist' },
  smooth: { label: 'Smooth curves between storeys' },
  around: { label: 'Around (0 flat, 1 round)' },
  up: { label: 'Up, needs width or twist' },
  bulge: { label: 'Bulge of every storey' },
  absolute: { label: 'Add to full width' },
  angle: { label: 'Amount', unit: 'rad' },
  total: { label: 'Over a height of', unit: 'cm' },
  'twist.max': { label: 'Largest angle', unit: 'rad' },
  'twist.min': { label: 'Smallest angle', unit: 'rad' },
  max: { label: 'Wave maximum' },
  min: { label: 'Wave minimum' },
  shade: { label: 'Shade around the lamp' },
  distance: { label: 'Distance to the lamp', unit: 'mm' },
  smoothness: { label: 'Roundness' },
  thickness: { label: 'Thickness', unit: 'mm' },
  count: { label: 'Bumps around' },
  rows: { label: 'Bumps upwards' },
  depth: { label: 'Bump depth', unit: 'mm' },
  period: { label: 'Wave length', unit: 'mm' },
  phaseShift: { label: 'Wave start' },
};

const VARIANTS: Record<string, { label: string; icon: ReactNode }> = {
  'extrusion.square': { label: 'Rectangle', icon: <FaRegSquare /> },
  arc: { label: 'Round arch', icon: <PiRainbowLight /> },
  ellipse: { label: 'Ellipse', icon: <FaRegCircle /> },
  gothic: { label: 'Gothic arch', icon: <GiBridge /> },
  nested: { label: 'Nested arches', icon: <GiArabicDoor /> },
  square: { label: 'Square', icon: <FaVectorSquare /> },
  squareGrid: { label: 'Square grid', icon: <BsFillGrid3X3GapFill /> },
  triangleGrid: { label: 'Triangle grid', icon: <GiPoolTriangle /> },
  hexGrid: { label: 'Hexagon grid', icon: <TbHexagons /> },
  cylinder: { label: 'Cylinder', icon: <TbCylinder /> },
  malculmius: { label: 'Star', icon: <TbHexagonalPrism /> },
  'method.none': { label: 'All equal', icon: <PiStackPlusFill /> },
  plain: { label: 'Plain', icon: <FaRegSquare /> },
  ribs: { label: 'Ribs', icon: <PiWaveSine /> },
  waves: { label: 'Spiral waves', icon: <PiWaveSine /> },
  dimples: { label: 'Bumps', icon: <BsFillGrid3X3GapFill /> },
  none: { label: 'None', icon: <PiStackPlusFill /> },
  'warp.incremental': { label: 'Regular wave', icon: <PiWaveSine /> },
  'warp.sin': { label: 'Adjustable wave', icon: <PiWaveSine /> },
  'twist.incremental': { label: 'Constant', icon: <TbSum /> },
  'twist.sin': { label: 'Back and forth', icon: <PiWaveSine /> },
  incremental: { label: 'Growing', icon: <TbSum /> },
  sin: { label: 'Wave', icon: <PiWaveSine /> },
};

// these are part of the links, but don't do anything
const HIDDEN = ['method.total', 'twist.absolute'];
const HIDDEN_BEFORE_VERSION_2 = ['bufferInside', 'bufferOutside'];

const lookUp = <T,>(record: Record<string, T>, parent: string, name: string): T | undefined => record[`${parent}.${name}`] ?? record[name];

export const getFieldInfo = (parent: string, name: string): FieldInfo => lookUp(FIELDS, parent, name) ?? { label: name };
export const getVariantInfo = (parent: string, name: string) => lookUp(VARIANTS, parent, name) ?? { label: name, icon: null };
export const isHidden = (version: number, parent: string, name: string, variant?: string) =>
  HIDDEN.includes(`${parent}.${name}`) || (version < 2 && variant !== 'cylinder' && HIDDEN_BEFORE_VERSION_2.includes(name));
