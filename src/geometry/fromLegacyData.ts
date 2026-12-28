import { getValueObjectFrom, globalDataAttributeMapper } from '../geometryGeneration/versions/globalDataAttributeMapper';
import { SemanticlyNestedDataEntry } from '../urlAsState/types/semanticlyNestedDataEntry';
import { Lamp } from './lamp';

const withName = (o: any, names: string[]) => ({ ...o, type: names[o.type] });
const methods = ['none', 'incremental', 'sin'];

// names the numeric types of the url state, goes away together with it
export const getLampFrom = (data: SemanticlyNestedDataEntry): Lamp => {
  const o = getValueObjectFrom(data, globalDataAttributeMapper) as any;
  return {
    version: o.version,
    extrusion: withName(o.extrusion, ['square', 'arc', 'ellipse', 'gothic', 'nested']),
    footprint: withName(o.footprint, ['square', 'squareGrid', 'triangleGrid', 'hexGrid', 'cylinder', 'malculmius']),
    heights: { ...o.heights, method: withName(o.heights.method, methods) },
    base: o.base,
    preProcessing: o.preProcessing && { warp: withName(o.preProcessing.warp, methods), twist: withName(o.preProcessing.twist, methods) },
  };
};
