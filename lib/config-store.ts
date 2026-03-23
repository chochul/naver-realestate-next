import 'server-only';

export interface AppConfig {
  bearerToken?: string;
  cookies?: string;
}

const CONFIG_PATH = (() => {
  try {
    const fs = require('fs') as typeof import('fs');
    const os = require('os') as typeof import('os');
    const path = require('path') as typeof import('path');
    return path.join(os.homedir(), '.naver-realestate-config.json');
  } catch { return null; }
})();

export function loadConfig(): AppConfig {
  // 환경변수 우선 (Vercel 등 서버리스 환경)
  const fromEnv: AppConfig = {
    bearerToken: process.env.NAVER_BEARER_TOKEN || undefined,
    cookies: process.env.NAVER_COOKIES || undefined,
  };
  if (fromEnv.bearerToken || fromEnv.cookies) return fromEnv;

  // 로컬 파일 fallback
  if (CONFIG_PATH) {
    try {
      const fs = require('fs') as typeof import('fs');
      if (fs.existsSync(CONFIG_PATH)) {
        return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8')) as AppConfig;
      }
    } catch { /* ignore */ }
  }
  return {};
}

export function saveConfig(cfg: AppConfig): void {
  if (!CONFIG_PATH) return; // Vercel 환경에서는 저장 불가
  const fs = require('fs') as typeof import('fs');
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2), 'utf8');
}
