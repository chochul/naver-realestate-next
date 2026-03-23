import { NextRequest, NextResponse } from 'next/server';
import { loadConfig } from '@/lib/config-store';
import { fetchComplexIds, fetchComplexArticles, fetchRawMarkers } from '@/lib/naver-api';

export async function GET(request: NextRequest) {
  const cfg = loadConfig();
  const district = request.nextUrl.searchParams.get('district') || '동대문구';
  const result: {
    district: string;
    steps: unknown[];
    hasToken?: boolean;
    hasCookies?: boolean;
    ok?: boolean;
    error?: string;
  } = { district, steps: [] };

  try {
    const rawMarkers = await fetchRawMarkers(district, { districts: [district], tradeType: '매매' }, cfg);
    const validMarkers = rawMarkers.filter(m => m.markerId);
    result.steps.push({
      step: 'single-markers',
      count: validMarkers.length,
      rawMarkerSampleKeys: rawMarkers[0] ? Object.keys(rawMarkers[0]) : [],
      rawMarkerSample: rawMarkers[0] ?? null,
    });

    if (validMarkers.length === 0) {
      return NextResponse.json({ ok: false, error: 'No complexes found', ...result });
    }

    const testMarker = validMarkers.find(m => (m.dealCount as number ?? 0) > 0) ?? validMarkers[0];
    const complexNo = testMarker.markerId as string;
    const data = await fetchComplexArticles(complexNo, 1, { districts: [district], tradeType: '매매' }, cfg);
    const articleList = data.articleList ?? [];

    result.steps.push({
      step: 'articles',
      complexNo,
      markerHouseholdFields: {
        houseHoldCount: testMarker.houseHoldCount,
        totalHouseHoldCount: testMarker.totalHouseHoldCount,
        totalHouseholdNumber: testMarker.totalHouseholdNumber,
        householdCount: testMarker.householdCount,
      },
      responseKeys: Object.keys(data),
      articleCount: articleList.length,
      isMoreData: data.isMoreData,
      sample: articleList[0] ?? null,
    });

    return NextResponse.json({
      ok: true,
      hasToken: !!(cfg.bearerToken),
      hasCookies: !!(cfg.cookies),
      ...result,
    });
  } catch (err: unknown) {
    const e = err as Error & { response?: { status: number; data?: unknown } };
    result.steps.push({ step: 'error', status: e.response?.status, message: e.message, body: e.response?.data });
    return NextResponse.json({ ok: false, error: e.message, ...result }, { status: 500 });
  }
}
