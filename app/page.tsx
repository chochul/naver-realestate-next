'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Sidebar, { type FilterValues } from '@/components/Sidebar';
import ResultTable from '@/components/ResultTable';
import AuthModal from '@/components/AuthModal';
import type { Article, SortEntry, ProgressState, ProgressEvt } from '@/lib/types';

const DEFAULT_DISTRICTS = new Set(['동대문구', '중랑구', '종로구']);

const EMPTY_FILTERS: FilterValues = {
  minPyeong: '', maxPyeong: '',
  minPrice: '', maxPrice: '',
  minBuildYear: '', maxBuildYear: '',
  minHousehold: '', maxHousehold: '',
  minRentPrc: '', maxRentPrc: '',
  keyword: '',
};

function numOrNull(s: string): number | null {
  if (!s.trim()) return null;
  const n = Number(s);
  return isNaN(n) ? null : n;
}

function formatPrice(man: number): string {
  const eok = Math.floor(man / 10000);
  const rem = man % 10000;
  if (eok > 0 && rem > 0) return `${eok}억 ${rem.toLocaleString()}만원`;
  if (eok > 0) return `${eok}억`;
  return `${rem.toLocaleString()}만원`;
}

export default function Page() {
  const [allDistricts, setAllDistricts] = useState<string[]>([]);
  const [districtIndex, setDistrictIndex] = useState<Record<string, number>>({});
  const [hasToken, setHasToken] = useState(false);
  const [hasCookies, setHasCookies] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  const [tradeType, setTradeType] = useState('매매');
  const [selectedDistricts, setSelectedDistricts] = useState<Set<string>>(new Set(DEFAULT_DISTRICTS));
  const [filters, setFilters] = useState<FilterValues>(EMPTY_FILTERS);

  const [allArticles, setAllArticles] = useState<Article[]>([]);
  const articlesRef = useRef<Article[]>([]);
  const [districtCounts, setDistrictCounts] = useState<Record<string, number>>({});
  const [sortCols, setSortCols] = useState<SortEntry[]>([{ key: 'priceMan', dir: 'asc' }]);

  const [searching, setSearching] = useState(false);
  const [progressMap, setProgressMap] = useState<Record<string, ProgressState>>({});
  const abortRef = useRef<AbortController | null>(null);

  // Init: load districts + config
  useEffect(() => {
    fetch('/api/config')
      .then(r => r.json())
      .then((data: { districts: string[]; hasToken: boolean; hasCookies: boolean }) => {
        setAllDistricts(data.districts || []);
        const idx: Record<string, number> = {};
        (data.districts || []).forEach((d, i) => { idx[d] = i; });
        setDistrictIndex(idx);
        setHasToken(data.hasToken);
        setHasCookies(data.hasCookies);
      })
      .catch(console.error);
  }, []);

  // Search
  const doSearch = useCallback(async () => {
    if (searching) {
      abortRef.current?.abort();
      return;
    }

    const districts = [...selectedDistricts];
    if (districts.length === 0) {
      alert('검색할 구를 1개 이상 선택해주세요.');
      return;
    }

    articlesRef.current = [];
    setAllArticles([]);
    setDistrictCounts({});
    setProgressMap({});
    setSearching(true);

    const abort = new AbortController();
    abortRef.current = abort;

    const params = {
      districts,
      tradeType,
      minPyeong: numOrNull(filters.minPyeong),
      maxPyeong: numOrNull(filters.maxPyeong),
      minPrice: numOrNull(filters.minPrice),
      maxPrice: numOrNull(filters.maxPrice),
      minBuildYear: numOrNull(filters.minBuildYear),
      maxBuildYear: numOrNull(filters.maxBuildYear),
      minHousehold: numOrNull(filters.minHousehold),
      maxHousehold: numOrNull(filters.maxHousehold),
      minRentPrc: numOrNull(filters.minRentPrc),
      maxRentPrc: numOrNull(filters.maxRentPrc),
      keyword: filters.keyword.trim() || null,
    };

    try {
      const resp = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
        signal: abort.signal,
      });

      const reader = resp.body!.getReader();
      const decoder = new TextDecoder();
      let buf = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });

        const parts = buf.split('\n\n');
        buf = parts.pop() ?? '';

        let shouldStop = false;
        for (const part of parts) {
          if (!part.trim()) continue;
          let eventName = 'message';
          let dataStr = '';
          for (const line of part.split('\n')) {
            if (line.startsWith('event: ')) eventName = line.slice(7).trim();
            else if (line.startsWith('data: ')) dataStr = line.slice(6).trim();
          }
          if (!dataStr) continue;

          let evt: ProgressEvt;
          try { evt = JSON.parse(dataStr) as ProgressEvt; } catch { continue; }

          if (eventName === 'progress') {
            if (evt.type === 'districtStart') {
              setProgressMap(prev => ({ ...prev, [evt.district]: { district: evt.district, done: 0, total: evt.total, count: 0 } }));
            } else if (evt.type === 'complexDone') {
              setProgressMap(prev => ({ ...prev, [evt.district]: { district: evt.district, done: evt.done, total: evt.total, count: evt.count } }));
            } else if (evt.type === 'districtDone') {
              setProgressMap(prev => { const next = { ...prev }; delete next[evt.district]; return next; });
              if (evt.articles && evt.articles.length > 0) {
                articlesRef.current = [...articlesRef.current, ...evt.articles];
                setAllArticles([...articlesRef.current]);
                setDistrictCounts(prev => ({
                  ...prev,
                  [evt.district]: (prev[evt.district] ?? 0) + evt.articles.length,
                }));
              }
            }
          } else if (eventName === 'done') {
            shouldStop = true;
            break;
          }
        }
        if (shouldStop) break;
      }
    } catch (e: unknown) {
      if ((e as Error).name !== 'AbortError') console.error('Search failed:', e);
    } finally {
      setSearching(false);
      setProgressMap({});
      abortRef.current = null;
    }
  }, [searching, selectedDistricts, tradeType, filters]);

  // Sort
  const handleSort = useCallback((key: string, isShift: boolean) => {
    setSortCols(prev => {
      const existing = prev.findIndex(s => s.key === key);
      if (isShift) {
        if (existing >= 0) {
          return prev.map((s, i) => i === existing ? { ...s, dir: s.dir === 'asc' ? 'desc' : 'asc' } as SortEntry : s);
        }
        return [...prev, { key, dir: 'asc' as const }];
      } else {
        if (existing === 0 && prev.length === 1) {
          return [{ key, dir: prev[0].dir === 'asc' ? 'desc' : 'asc' }];
        }
        return [{ key, dir: 'asc' as const }];
      }
    });
  }, []);

  // District handlers
  const handleToggleDistrict = useCallback((name: string) => {
    setSelectedDistricts(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }, []);

  // Auth
  const handleSaveAuth = useCallback(async (token: string, cookies: string) => {
    const r = await fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bearerToken: token, cookies }),
    });
    const data = await r.json() as { hasToken: boolean; hasCookies: boolean };
    setHasToken(data.hasToken);
    setHasCookies(data.hasCookies);
  }, []);

  // CSV export
  const exportCSV = useCallback(() => {
    if (allArticles.length === 0) { alert('내보낼 데이터가 없습니다.'); return; }
    const sorted = [...allArticles].sort((a, b) => {
      for (const { key, dir } of sortCols) {
        const av = (a as unknown as Record<string, unknown>)[key];
        const bv = (b as unknown as Record<string, unknown>)[key];
        if (av == null && bv == null) continue;
        if (av == null) return 1;
        if (bv == null) return -1;
        let cmp = 0;
        if (typeof av === 'string') cmp = av.localeCompare(bv as string, 'ko');
        else cmp = (av as number) - (bv as number);
        if (cmp !== 0) return dir === 'asc' ? cmp : -cmp;
      }
      return 0;
    });
    const headers = ['구','단지명','주소','공급㎡','공급평','전용㎡','층','가격','가격(만원)','월세(만원)','준공년도','세대수','방향','매물번호','중개사'];
    const rows = sorted.map(a => [
      a.district, a.name, a.address,
      a.areaM2 || '', a.pyeong || '', a.exclusiveM2 || '',
      a.floor || '', a.priceStr || '',
      a.priceMan || '', a.rentPrcMan || '',
      a.buildYear || '', a.household || '',
      a.direction || '', a.articleNo || '', a.realtorName || '',
    ]);
    const csv = [headers, ...rows].map(r =>
      r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')
    ).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `네이버부동산_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [allArticles, sortCols]);

  // API test
  const testApi = useCallback(async () => {
    const district = [...selectedDistricts][0] || '동대문구';
    try {
      const r = await fetch(`/api/test?district=${encodeURIComponent(district)}`);
      const data = await r.json() as {
        hasToken: boolean; hasCookies: boolean; steps: Array<{
          step: string; count?: number; withDeal?: number; articleCount?: number;
          complexNo?: string; responseKeys?: string[]; isMoreData?: boolean;
          sample?: Record<string, unknown>;
          status?: number; message?: string; body?: unknown;
        }>;
        ok: boolean; error?: string;
      };
      let msg = `=== API 연결 테스트 (${district}) ===\n`;
      msg += `인증 토큰: ${data.hasToken ? '있음' : '없음'} / 쿠키: ${data.hasCookies ? '있음' : '없음'}\n\n`;
      for (const step of (data.steps || [])) {
        if (step.step === 'single-markers') {
          msg += `[단지목록] ${step.count}개 단지 조회됨\n`;
        } else if (step.step === 'articles') {
          msg += `[매물조회] complex=${step.complexNo}\n`;
          msg += `  응답 키: ${step.responseKeys?.join(', ')}\n`;
          msg += `  매물 수: ${step.articleCount}건\n`;
          if (step.sample) {
            msg += `  샘플: area1=${step.sample.area1} prc=${step.sample.dealOrWarrantPrc}\n`;
          }
        } else if (step.step === 'error') {
          msg += `[오류] HTTP ${step.status}: ${step.message}\n`;
        }
      }
      if (data.error) msg += `\n오류: ${data.error}\n`;
      alert(msg);
    } catch (e) {
      alert('테스트 실패: ' + (e as Error).message);
    }
  }, [selectedDistricts]);

  const totalCount = allArticles.length;
  const districtCountEntries = Object.entries(districtCounts).filter(([, c]) => c > 0);

  const sortLabels: Record<string, string> = {
    district: '구', name: '단지명', areaM2: '공급㎡', pyeong: '공급평',
    exclusiveM2: '전용㎡', floor: '층', priceMan: '가격', buildYear: '준공',
    household: '세대수', direction: '방향', rentPrcMan: '월세',
  };

  const authLabel = hasToken && hasCookies ? '인증 완료' : (hasToken || hasCookies ? '부분 인증' : '인증 없음');
  const authDotClass = `auth-dot${hasToken && hasCookies ? ' authenticated' : hasCookies || hasToken ? ' partial' : ''}`;

  return (
    <div className="layout">
      <Sidebar
        tradeType={tradeType}
        onTradeTypeChange={setTradeType}
        allDistricts={allDistricts}
        selectedDistricts={selectedDistricts}
        onToggleDistrict={handleToggleDistrict}
        onSelectAll={() => setSelectedDistricts(new Set(allDistricts))}
        onClearAll={() => setSelectedDistricts(new Set())}
        filters={filters}
        onFilterChange={(field, value) => setFilters(prev => ({ ...prev, [field]: value }))}
        searching={searching}
        onSearch={doSearch}
      />

      <div className="main">
        {/* Topbar */}
        <div className="topbar">
          <div className="topbar-title">네이버 부동산 검색</div>
          <div className="topbar-spacer" />
          <div className="auth-status">
            <div className={authDotClass} />
            <span>{authLabel}</span>
          </div>
          <button className="topbar-btn" onClick={() => setAuthOpen(true)}>인증설정</button>
          <button className="topbar-btn" onClick={testApi}>API테스트</button>
          <button className="topbar-btn" onClick={exportCSV}>CSV저장</button>
        </div>

        {/* Stats bar */}
        <div className="stats-bar">
          <div className="stats-total">총 <strong>{totalCount.toLocaleString()}</strong>건</div>
          <div className="stats-districts">
            {districtCountEntries.map(([d, c]) => (
              <span key={d} className={`stats-badge badge-${(districtIndex[d] ?? 0) % 25}`}>
                {d} {c.toLocaleString()}
              </span>
            ))}
          </div>
          {sortCols.length > 0 && (
            <div className="stats-sort">
              정렬: {sortCols.map(s => `${sortLabels[s.key] || s.key}${s.dir === 'asc' ? '▲' : '▼'}`).join(' · ')}
            </div>
          )}
        </div>

        {/* Table */}
        <ResultTable
          articles={allArticles}
          tradeType={tradeType}
          sortCols={sortCols}
          districtIndex={districtIndex}
          onSort={handleSort}
        />
      </div>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSave={handleSaveAuth}
      />

      {/* Progress — fixed 플로팅 패널 (레이아웃에 영향 없음) */}
      {Object.keys(progressMap).length > 0 && (
        <div className="progress-area visible">
          {Object.values(progressMap).map(p => (
            <div key={p.district} className="progress-item">
              <div className="progress-label-row">
                <div className="progress-district">{p.district} 검색 중...</div>
                <div className="progress-count">단지 {p.done}/{p.total}  수집 {p.count}건</div>
              </div>
              <div className="progress-bar-track">
                <div
                  className="progress-bar-fill"
                  style={{ width: p.total > 0 ? `${Math.round((p.done / p.total) * 100)}%` : '0%' }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
