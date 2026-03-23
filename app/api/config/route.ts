import { NextRequest, NextResponse } from 'next/server';
import { loadConfig, saveConfig } from '@/lib/config-store';
import { DISTRICT_NAMES } from '@/lib/constants';

export async function GET() {
  const cfg = loadConfig();
  return NextResponse.json({
    hasToken: !!(cfg.bearerToken?.trim()),
    hasCookies: !!(cfg.cookies?.trim()),
    districts: DISTRICT_NAMES,
  });
}

export async function POST(request: NextRequest) {
  const { bearerToken, cookies } = (await request.json()) as {
    bearerToken?: string;
    cookies?: string;
  };
  const cfg = loadConfig();
  if (bearerToken !== undefined) cfg.bearerToken = bearerToken;
  if (cookies !== undefined) cfg.cookies = cookies;
  saveConfig(cfg);
  return NextResponse.json({
    ok: true,
    hasToken: !!(cfg.bearerToken?.trim()),
    hasCookies: !!(cfg.cookies?.trim()),
  });
}
