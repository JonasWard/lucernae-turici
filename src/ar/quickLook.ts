import { USDZExporter } from 'three/examples/jsm/exporters/USDZExporter.js';
import { Lamp } from '../geometry/lamp';
import { createArModel, disposeModel } from './arModel';

/** File for the AR viewer of iPhones and iPads */
export const createUsdz = async (lamp: Lamp): Promise<Blob> => {
  const model = createArModel(lamp);
  const data = await new USDZExporter().parseAsync(model, { quickLookCompatible: true });
  disposeModel(model);
  return new Blob([data as BlobPart], { type: 'model/vnd.usdz+zip' });
};

/** Has to be called straight from a tap, and Safari only accepts a link that contains an image */
export const openQuickLook = (url: string) => {
  const anchor = document.createElement('a');
  anchor.rel = 'ar';
  anchor.append(document.createElement('img'));
  anchor.href = `${url}#allowsContentScaling=0`; // always the real size
  anchor.click();
};
