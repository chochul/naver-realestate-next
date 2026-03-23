'use client';

import { useMemo } from 'react';

export interface FilterValues {
  minPyeong: string; maxPyeong: string;
  minPrice: string; maxPrice: string;
  minBuildYear: string; maxBuildYear: string;
  minHousehold: string; maxHousehold: string;
  minRentPrc: string; maxRentPrc: string;
  keyword: string;
}

interface Props {
  tradeType: string;
  onTradeTypeChange: (t: string) => void;
  allDistricts: string[];
  selectedDistricts: Set<string>;
  onToggleDistrict: (name: string) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  filters: FilterValues;
  onFilterChange: (field: keyof FilterValues, value: string) => void;
  searching: boolean;
  onSearch: () => void;
}

function formatPrice(man: string): string {
  const n = Number(man);
  if (!man || isNaN(n)) return '';
  const eok = Math.floor(n / 10000);
  const rem = n % 10000;
  if (eok > 0 && rem > 0) return `${eok}억 ${rem.toLocaleString()}만원`;
  if (eok > 0) return `${eok}억`;
  return `${rem.toLocaleString()}만원`;
}

export default function Sidebar({
  tradeType, onTradeTypeChange,
  allDistricts, selectedDistricts, onToggleDistrict, onSelectAll, onClearAll,
  filters, onFilterChange,
  searching, onSearch,
}: Props) {
  const priceHint = useMemo(() => {
    const parts: string[] = [];
    if (filters.minPrice) parts.push('최소 ' + formatPrice(filters.minPrice));
    if (filters.maxPrice) parts.push('최대 ' + formatPrice(filters.maxPrice));
    return parts.join('  ');
  }, [filters.minPrice, filters.maxPrice]);

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="app-logo">
          <div className="app-logo-icon">🏢</div>
          <div>
            <h1>네이버 부동산</h1>
            <p>서울 아파트 실시간 검색</p>
          </div>
        </div>
      </div>

      <div className="sidebar-body">
        {/* 거래 유형 */}
        <div className="form-section">
          <div className="form-label">거래 유형</div>
          <div className="tab-group">
            {['매매', '전세', '월세'].map(t => (
              <button
                key={t}
                className={`tab-btn${tradeType === t ? ' active' : ''}`}
                onClick={() => onTradeTypeChange(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* 대상 구 */}
        <div className="form-section">
          <div className="form-label">대상 구</div>
          <div className="district-controls">
            <button onClick={onSelectAll}>전체선택</button>
            <button onClick={onClearAll}>초기화</button>
          </div>
          <div className="district-grid">
            {allDistricts.map(name => (
              <button
                key={name}
                className={`district-chip${selectedDistricts.has(name) ? ' selected' : ''}`}
                title={name}
                onClick={() => onToggleDistrict(name)}
              >
                {name.replace(/구$/, '')}
              </button>
            ))}
          </div>
        </div>

        {/* 평수 */}
        <div className="form-section">
          <div className="form-label">평수 (공급기준)</div>
          <div className="range-row">
            <input type="number" className="sidebar-input" placeholder="최소" min="0"
              value={filters.minPyeong}
              onChange={e => onFilterChange('minPyeong', e.target.value)} />
            <span>~</span>
            <input type="number" className="sidebar-input" placeholder="최대" min="0"
              value={filters.maxPyeong}
              onChange={e => onFilterChange('maxPyeong', e.target.value)} />
            <span style={{ color: 'var(--sidebar-muted)', fontSize: 10 }}>평</span>
          </div>
        </div>

        {/* 가격 */}
        <div className="form-section">
          <div className="form-label">가격 (만원)</div>
          <div className="range-row">
            <input type="number" className="sidebar-input" placeholder="최소" min="0"
              value={filters.minPrice}
              onChange={e => onFilterChange('minPrice', e.target.value)} />
            <span>~</span>
            <input type="number" className="sidebar-input" placeholder="최대" min="0"
              value={filters.maxPrice}
              onChange={e => onFilterChange('maxPrice', e.target.value)} />
          </div>
          <div className="price-hint">{priceHint}</div>
        </div>

        {/* 사용승인년도 */}
        <div className="form-section">
          <div className="form-label">사용승인년도</div>
          <div className="range-row">
            <input type="number" className="sidebar-input" placeholder="최소" min="1960" max="2030"
              value={filters.minBuildYear}
              onChange={e => onFilterChange('minBuildYear', e.target.value)} />
            <span>~</span>
            <input type="number" className="sidebar-input" placeholder="최대" min="1960" max="2030"
              value={filters.maxBuildYear}
              onChange={e => onFilterChange('maxBuildYear', e.target.value)} />
            <span style={{ color: 'var(--sidebar-muted)', fontSize: 10 }}>년</span>
          </div>
        </div>

        {/* 세대수 */}
        <div className="form-section">
          <div className="form-label">세대수</div>
          <div className="range-row">
            <input type="number" className="sidebar-input" placeholder="최소" min="0"
              value={filters.minHousehold}
              onChange={e => onFilterChange('minHousehold', e.target.value)} />
            <span>~</span>
            <input type="number" className="sidebar-input" placeholder="최대" min="0"
              value={filters.maxHousehold}
              onChange={e => onFilterChange('maxHousehold', e.target.value)} />
            <span style={{ color: 'var(--sidebar-muted)', fontSize: 10 }}>세대</span>
          </div>
        </div>

        {/* 월세금 (월세만 표시) */}
        <div className={`form-section monthly-rent-section${tradeType === '월세' ? ' visible' : ''}`}>
          <div className="form-label">월세금 (만원)</div>
          <div className="range-row">
            <input type="number" className="sidebar-input" placeholder="최소" min="0"
              value={filters.minRentPrc}
              onChange={e => onFilterChange('minRentPrc', e.target.value)} />
            <span>~</span>
            <input type="number" className="sidebar-input" placeholder="최대" min="0"
              value={filters.maxRentPrc}
              onChange={e => onFilterChange('maxRentPrc', e.target.value)} />
          </div>
        </div>

        {/* 단지명 */}
        <div className="form-section">
          <div className="form-label">단지명 검색어</div>
          <input type="text" className="sidebar-input" placeholder="예: 롯데, 삼성"
            value={filters.keyword}
            onChange={e => onFilterChange('keyword', e.target.value)} />
        </div>
      </div>

      <div className="sidebar-footer">
        <button
          className={`search-btn${searching ? ' cancel' : ''}`}
          onClick={onSearch}
        >
          <div className={`spinner${searching ? ' active' : ''}`} />
          <span>{searching ? '중단' : '검색'}</span>
        </button>
      </div>
    </aside>
  );
}
