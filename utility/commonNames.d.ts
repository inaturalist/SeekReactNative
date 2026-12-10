// Types the gitignored `utility/commonNames/index` (see commonNamesIndex.example).
export interface CommonNameRow { i: number; l: string; n: string }
declare const commonNames: Record<string, CommonNameRow[]>;
export default commonNames;
