export interface ZooPack {
  schemaVersion: 1;
  animals: Record<string, unknown>[];
  backgrounds: Record<string, unknown>[];
}
export declare const zooPack: ZooPack;
export declare const animals: Record<string, unknown>[];
export declare const backgrounds: Record<string, unknown>[];
export declare const animalMap: Record<string, Record<string, unknown>>;
export declare const backgroundMap: Record<string, Record<string, unknown>>;
export default zooPack;
