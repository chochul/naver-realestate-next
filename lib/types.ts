export interface Article {
  district: string;
  name: string;
  address: string;
  areaM2: number;
  exclusiveM2: number;
  pyeong: number | null;
  floor: string;
  priceStr: string;
  priceMan: number | null;
  rentPrcMan: number | null;
  buildYear: number | null;
  household: number | null;
  articleNo: string;
  direction: string;
  realtorName: string;
  tradeTypeName: string;
}

export interface SearchParams {
  districts: string[];
  tradeType: string;
  minPyeong?: number | null;
  maxPyeong?: number | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  minBuildYear?: number | null;
  maxBuildYear?: number | null;
  minHousehold?: number | null;
  maxHousehold?: number | null;
  minRentPrc?: number | null;
  maxRentPrc?: number | null;
  keyword?: string | null;
}

export interface SortEntry {
  key: string;
  dir: 'asc' | 'desc';
}

export interface ProgressState {
  district: string;
  done: number;
  total: number;
  count: number;
}

export type ProgressEvt =
  | { type: 'districtStart'; district: string; total: number }
  | { type: 'complexDone'; district: string; done: number; total: number; count: number }
  | { type: 'districtDone'; district: string; articles: Article[]; count: number };
