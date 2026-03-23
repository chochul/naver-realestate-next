'use client';

import { useMemo } from 'react';
import type { Article, SortEntry } from '@/lib/types';

interface Props {
  articles: Article[];
  tradeType: string;
  sortCols: SortEntry[];
  districtIndex: Record<string, number>;
  onSort: (key: string, isShift: boolean) => void;
}

const COLS: Array<{ key: string; label: string; sortable: boolean }> = [
  { key: 'district',    label: '구',     sortable: true },
  { key: 'name',        label: '단지명', sortable: true },
  { key: 'areaM2',      label: '공급㎡', sortable: true },
  { key: 'pyeong',      label: '공급평', sortable: true },
  { key: 'exclusiveM2', label: '전용㎡', sortable: true },
  { key: 'floor',       label: '층',     sortable: true },
  { key: 'priceMan',    label: '가격',   sortable: true },
  { key: 'buildYear',   label: '준공',   sortable: true },
  { key: 'household',   label: '세대수', sortable: true },
  { key: 'direction',   label: '방향',   sortable: false },
];

const RENT_COL = { key: 'rentPrcMan', label: '월세', sortable: true };

function formatPrice(man: number | null): string {
  if (!man) return '-';
  const eok = Math.floor(man / 10000);
  const rem = man % 10000;
  if (eok > 0 && rem > 0) return `${eok}억 ${rem.toLocaleString()}만원`;
  if (eok > 0) return `${eok}억`;
  return `${rem.toLocaleString()}만원`;
}

const BADGES = ['①','②','③','④','⑤'];

export default function ResultTable({ articles, tradeType, sortCols, districtIndex, onSort }: Props) {
  const cols = tradeType === '월세' ? [...COLS, RENT_COL] : COLS;

  const sorted = useMemo(() => {
    return [...articles].sort((a, b) => {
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
  }, [articles, sortCols]);

  function getSortInfo(key: string) {
    const idx = sortCols.findIndex(s => s.key === key);
    if (idx < 0) return null;
    return { dir: sortCols[idx].dir, rank: idx };
  }

  function getBadgeClass(district: string) {
    return 'badge-' + ((districtIndex[district] ?? 0) % 25);
  }

  function renderPriceCell(article: Article) {
    if (tradeType === '월세') {
      const dep = formatPrice(article.priceMan);
      const rent = article.rentPrcMan ? `${article.rentPrcMan.toLocaleString()}만/월` : '-';
      return (
        <>
          <span className="td-price">{dep}</span><br />
          <span className="td-rent">{rent}</span>
        </>
      );
    }
    return <span className="td-price">{formatPrice(article.priceMan)}</span>;
  }

  if (articles.length === 0) {
    return (
      <div className="table-container">
        <div className="empty-state">
          <div className="empty-icon">🏘️</div>
          <div className="empty-title">검색 결과가 없습니다</div>
          <div className="empty-desc">좌측 조건을 설정하고 검색 버튼을 눌러주세요.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="table-container">
      <table>
        <thead>
          <tr>
            {cols.map(col => {
              const info = getSortInfo(col.key);
              return (
                <th
                  key={col.key}
                  className={`${col.sortable ? 'sortable' : ''}${info ? ' sort-active' : ''}`}
                  onClick={col.sortable ? (e) => onSort(col.key, e.shiftKey) : undefined}
                >
                  {col.label}
                  {info && (
                    <>
                      <span className="sort-arrow">{info.dir === 'asc' ? '▲' : '▼'}</span>
                      {sortCols.length > 1 && (
                        <span className="sort-badge">{BADGES[info.rank] ?? info.rank + 1}</span>
                      )}
                    </>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((article, i) => (
            <tr key={`${article.articleNo}-${i}`}>
              <td>
                <span className={`td-badge ${getBadgeClass(article.district)}`}>
                  {article.district}
                </span>
              </td>
              <td className="td-name" title={article.name}>{article.name}</td>
              <td className="td-area">{article.areaM2 > 0 ? article.areaM2.toFixed(1) : '-'}</td>
              <td className="td-area">{article.pyeong ? article.pyeong.toFixed(1) : '-'}</td>
              <td className="td-area">{article.exclusiveM2 > 0 ? article.exclusiveM2.toFixed(1) : '-'}</td>
              <td className="td-floor">{article.floor}</td>
              <td>{renderPriceCell(article)}</td>
              <td className="td-year">{article.buildYear ?? '-'}</td>
              <td className="td-household">{article.household?.toLocaleString() ?? '-'}</td>
              <td className="td-direction">{article.direction}</td>
              {tradeType === '월세' && (
                <td className="td-rent">
                  {article.rentPrcMan ? `${article.rentPrcMan.toLocaleString()}만` : '-'}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
