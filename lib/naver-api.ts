import 'server-only';
import type { Article, SearchParams, ProgressEvt } from './types';
import type { AppConfig } from './config-store';
import {
  DISTRICT_CODES, DISTRICT_BOUNDS, TRADE_TYPES, PYEONG_TO_M2,
  BASE_URL, MAX_PAGES, CONCURRENCY, PAGE_SLEEP_MS, RETRY_WAIT_MS, MAX_RETRIES,
} from './constants';

function sleep(ms: number): Promise<void> {
  return new Promise(r => setTimeout(r, ms));
}

function sanitizeCookies(raw: string): string {
  let s = raw
    .replace(/[\r\n\t]/g, ' ')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  s = s.replace(/^[Cc]ookie\s*:\s*/i, '').trim();
  return s;
}

function parsePriceToMan(priceStr: string): number | null {
  if (!priceStr || priceStr === '-') return null;
  let str = String(priceStr).replace(/,/g, '').trim();
  let total = 0;
  const eokMatch = str.match(/(\d+(?:\.\d+)?)억/);
  if (eokMatch) { total += parseFloat(eokMatch[1]) * 10000; str = str.replace(eokMatch[0], '').trim(); }
  const manMatch = str.match(/^(\d+)/);
  if (manMatch) total += parseInt(manMatch[1]);
  return total > 0 ? total : null;
}

function buildHeaders(cfg: AppConfig): Record<string, string> {
  const token = cfg.bearerToken
    ? cfg.bearerToken.trim().replace(/^[Bb]earer\s+/, '')
    : '';
  const cookies = cfg.cookies ? sanitizeCookies(cfg.cookies) : '';
  return {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
    'Referer': 'https://new.land.naver.com/',
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'ko-KR,ko;q=0.9',
    'Accept-Encoding': 'gzip, deflate, br',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(cookies ? { Cookie: cookies } : {}),
  };
}

function buildPriceParams(params: SearchParams): Record<string, number> {
  const PRICE_MAX = 900000000;
  const tradeCode = TRADE_TYPES[params.tradeType] || 'A1';
  const deposit = { min: params.minPrice ?? 0, max: params.maxPrice ?? PRICE_MAX };
  const rent = { min: params.minRentPrc ?? 0, max: params.maxRentPrc ?? PRICE_MAX };
  if (tradeCode === 'A1') {
    return { priceMin: deposit.min, priceMax: deposit.max, rentPriceMin: 0, rentPriceMax: PRICE_MAX };
  } else if (tradeCode === 'B1') {
    return { priceMin: 0, priceMax: PRICE_MAX, rentPriceMin: deposit.min, rentPriceMax: deposit.max };
  } else {
    return { priceMin: deposit.min, priceMax: deposit.max, rentPriceMin: rent.min, rentPriceMax: rent.max };
  }
}

async function naverFetch(url: URL, headers: Record<string, string>): Promise<unknown> {
  const res = await fetch(url.toString(), {
    headers,
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    const err = new Error(`HTTP ${res.status}`) as Error & { response: { status: number } };
    err.response = { status: res.status };
    throw err;
  }
  return res.json();
}

interface ComplexEntry { complexNo: string; completionYear: number | null; household: number | null; }

async function fetchMarkersRaw(
  district: string, params: SearchParams, cfg: AppConfig,
): Promise<Record<string, unknown>[]> {
  const cortarNo = DISTRICT_CODES[district];
  const bounds = DISTRICT_BOUNDS[district];
  const tradeCode = TRADE_TYPES[params.tradeType] || 'A1';

  const url = new URL(`${BASE_URL}/complexes/single-markers/2.0`);
  const p: Record<string, string | number> = {
    cortarNo, zoom: '13', priceType: 'RETAIL',
    markerId: '', markerType: '',
    selectedComplexNo: '', selectedComplexBuildingNo: '', fakeComplexMarker: '',
    realEstateType: 'APT', tradeType: tradeCode, tag: '::::::::',
    ...buildPriceParams(params),
    areaMin: 0, areaMax: 900000000,
    oldBuildYears: '', recentlyBuildYears: '',
    minHouseHoldCount: params.minHousehold ?? '',
    maxHouseHoldCount: params.maxHousehold ?? '',
    showArticle: 'false', sameAddressGroup: 'false',
    minMaintenanceCost: '', maxMaintenanceCost: '',
    directions: '', isPresale: 'false',
    ...bounds,
  };
  Object.entries(p).forEach(([k, v]) => url.searchParams.set(k, String(v)));

  const data = await naverFetch(url, buildHeaders(cfg));
  const list: Record<string, unknown>[] = Array.isArray(data)
    ? (data as Record<string, unknown>[])
    : Object.values(data as Record<string, unknown>).filter(
        (v): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
      );
  if (list.length > 0 && list[0].markerId) {
    const sample = list[0];
    console.log(`[markers] ${district} 첫번째 단지 세대수: totalHouseholdCount=${sample.totalHouseholdCount}`);
  }
  return list;
}

export async function fetchRawMarkers(
  district: string, params: SearchParams, cfg: AppConfig,
): Promise<Record<string, unknown>[]> {
  return fetchMarkersRaw(district, params, cfg);
}

export async function fetchComplexIds(
  district: string, params: SearchParams, cfg: AppConfig,
): Promise<ComplexEntry[]> {
  const markerList = await fetchMarkersRaw(district, params, cfg);

  const filtered = markerList.filter(m => {
    if (!params.minBuildYear && !params.maxBuildYear) return true;
    const cym = m.completionYearMonth as string | null;
    if (!cym) return false;
    const year = parseInt(String(cym).substring(0, 4));
    if (!year || year < 1900) return false;
    if (params.minBuildYear && year < params.minBuildYear) return false;
    if (params.maxBuildYear && year > params.maxBuildYear) return false;
    return true;
  });

  return filtered
    .filter(m => m.markerId)
    .map(m => ({
      complexNo: m.markerId as string,
      completionYear: m.completionYearMonth
        ? parseInt(String(m.completionYearMonth).substring(0, 4)) || null
        : null,
      household: parseInt(String(m.totalHouseholdCount ?? 0)) || null,
    }));
}

interface ArticlesResponse {
  articleList?: Record<string, unknown>[];
  isMoreData?: boolean;
}

export async function fetchComplexArticles(
  complexNo: string, page: number, params: SearchParams, cfg: AppConfig,
): Promise<ArticlesResponse> {
  const tradeCode = TRADE_TYPES[params.tradeType] || 'A1';
  const url = new URL(`${BASE_URL}/articles/complex/${complexNo}`);
  const p: Record<string, string | number> = {
    realEstateType: 'APT:ABYG:JGC:PRE', tradeType: tradeCode, tag: '::::::::',
    ...buildPriceParams(params),
    areaMin: 0, areaMax: 900000000,
    oldBuildYears: '', recentlyBuildYears: '',
    minHouseHoldCount: params.minHousehold ?? '',
    maxHouseHoldCount: params.maxHousehold ?? '',
    showArticle: 'false', sameAddressGroup: 'false',
    minMaintenanceCost: '', maxMaintenanceCost: '',
    priceType: 'RETAIL', directions: '',
    page, complexNo, buildingNos: '', areaNos: '',
    type: 'list', order: 'prcAsc',
  };
  Object.entries(p).forEach(([k, v]) => url.searchParams.set(k, String(v)));
  return naverFetch(url, buildHeaders(cfg)) as Promise<ArticlesResponse>;
}

function normalizeArticle(raw: Record<string, unknown>, district: string, completionYear: number | null, complexHousehold: number | null): Article {
  const areaM2 = parseFloat(String(raw.area1 ?? raw.exclusiveArea ?? 0));
  const exclusiveM2 = parseFloat(String(raw.area2 ?? raw.exclusiveArea ?? 0));
  const pyeong = areaM2 > 0 ? Math.round((areaM2 / PYEONG_TO_M2) * 10) / 10 : null;
  const priceStr = String(raw.dealOrWarrantPrc ?? raw.warrantPrc ?? '-');
  const priceMan = parsePriceToMan(priceStr);
  const rentPrcMan = raw.rentPrc ? parseInt(String(raw.rentPrc)) || null : null;
  const household = parseInt(String(raw.totalHouseholdCount ?? 0)) || complexHousehold;
  return {
    district,
    name: String(raw.articleName ?? raw.complexName ?? '-'),
    address: String(raw.address ?? raw.roadAddress ?? '-'),
    areaM2, exclusiveM2, pyeong,
    floor: String(raw.floorInfo ?? '-'),
    priceStr, priceMan, rentPrcMan,
    buildYear: completionYear,
    household,
    articleNo: String(raw.articleNo ?? '-'),
    direction: String(raw.direction ?? '-'),
    realtorName: String(raw.realtorName ?? '-'),
    tradeTypeName: String(raw.tradeTypeName ?? '-'),
  };
}

export async function runSearch(
  params: SearchParams,
  cfg: AppConfig,
  onProgress: (evt: ProgressEvt) => void,
  isCancelled: () => boolean,
): Promise<void> {
  const districts = (params.districts || []).filter(d => DISTRICT_CODES[d]);

  // 글로벌 동시성 제한 — 모든 구가 공유
  let running = 0;
  const queue: Array<() => void> = [];
  const schedule = <T>(fn: () => Promise<T>): Promise<T> => {
    return new Promise((resolve, reject) => {
      const run = () => {
        running++;
        fn().then(resolve, reject).finally(() => {
          running--;
          if (queue.length > 0) queue.shift()!();
        });
      };
      if (running < CONCURRENCY) run();
      else queue.push(run);
    });
  };

  // Phase 1: 모든 구의 단지 목록을 병렬로 조회
  const districtComplexes = await Promise.all(
    districts.map(async (district) => {
      if (isCancelled()) return { district, complexes: [] as ComplexEntry[] };
      let complexes: ComplexEntry[] = [];
      try {
        complexes = await fetchComplexIds(district, params, cfg);
      } catch (err) {
        const status = (err as { response?: { status: number } }).response?.status ?? 'ERR';
        console.error(`[${district}] 단지 목록 조회 실패: ${status}`);
      }
      onProgress({ type: 'districtStart', district, total: complexes.length });
      return { district, complexes };
    })
  );

  // Phase 2: 모든 구의 단지를 글로벌 스케줄러로 병렬 처리
  await Promise.all(
    districtComplexes.map(async ({ district, complexes }) => {
      if (complexes.length === 0) {
        onProgress({ type: 'districtDone', district, articles: [], count: 0 });
        return;
      }

      const total = complexes.length;
      let done = 0;
      const districtArticles: Article[] = [];

      const fetchOne = async ({ complexNo, completionYear, household: complexHousehold }: ComplexEntry): Promise<void> => {
        if (isCancelled()) return;
        let page = 1;
        let hasMore = true;

        while (hasMore && page <= MAX_PAGES) {
          if (isCancelled()) break;

          let data: ArticlesResponse | null = null;
          let retries = 0;
          while (true) {
            try {
              data = await fetchComplexArticles(complexNo, page, params, cfg);
              break;
            } catch (err) {
              const status = (err as { response?: { status: number } }).response?.status ?? 0;
              if (status === 429 && retries < MAX_RETRIES) {
                retries++;
                await sleep(RETRY_WAIT_MS * retries);
              } else {
                data = null;
                break;
              }
            }
          }
          if (!data) break;

          const list = data.articleList ?? [];
          if (list.length === 0) break;

          for (const raw of list) {
            const a = normalizeArticle(raw, district, completionYear, complexHousehold);
            if (params.keyword && !a.name.includes(params.keyword)) continue;
            if (a.areaM2 > 0 && params.minPyeong && a.areaM2 < Math.floor(params.minPyeong * PYEONG_TO_M2)) continue;
            if (params.maxPyeong && a.areaM2 > Math.ceil(params.maxPyeong * PYEONG_TO_M2)) continue;
            if (a.priceMan != null) {
              if (params.minPrice != null && a.priceMan < params.minPrice) continue;
              if (params.maxPrice != null && a.priceMan > params.maxPrice) continue;
            }
            if (params.tradeType === '월세') {
              if (params.minRentPrc != null && (!a.rentPrcMan || a.rentPrcMan < params.minRentPrc)) continue;
              if (params.maxRentPrc != null && (!a.rentPrcMan || a.rentPrcMan > params.maxRentPrc)) continue;
            }
            if (params.minHousehold != null && a.household != null && a.household < params.minHousehold) continue;
            if (params.maxHousehold != null && a.household != null && a.household > params.maxHousehold) continue;
            districtArticles.push(a);
          }

          hasMore = data.isMoreData === true;
          page++;
          await sleep(PAGE_SLEEP_MS);
        }

        done++;
        onProgress({ type: 'complexDone', district, done, total, count: districtArticles.length });
      };

      await Promise.all(complexes.map(c => schedule(() => fetchOne(c))));
      onProgress({ type: 'districtDone', district, articles: districtArticles, count: districtArticles.length });
    })
  );
}
