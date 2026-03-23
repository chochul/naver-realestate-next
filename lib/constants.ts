export const DISTRICT_CODES: Record<string, string> = {
  '강남구':   '1168000000',
  '강동구':   '1174000000',
  '강북구':   '1130000000',
  '강서구':   '1150000000',
  '관악구':   '1162000000',
  '광진구':   '1121500000',
  '구로구':   '1153000000',
  '금천구':   '1154500000',
  '노원구':   '1135000000',
  '도봉구':   '1132000000',
  '동대문구': '1123000000',
  '동작구':   '1159000000',
  '마포구':   '1144000000',
  '서대문구': '1141000000',
  '서초구':   '1165000000',
  '성동구':   '1120000000',
  '성북구':   '1129000000',
  '송파구':   '1171000000',
  '양천구':   '1147000000',
  '영등포구': '1156000000',
  '용산구':   '1117000000',
  '은평구':   '1138000000',
  '종로구':   '1111000000',
  '중구':     '1114000000',
  '중랑구':   '1126000000',
};

export const DISTRICT_BOUNDS: Record<string, {
  leftLon: string; rightLon: string; topLat: string; bottomLat: string;
}> = {
  '강남구':   { leftLon: '127.012', rightLon: '127.100', topLat: '37.530', bottomLat: '37.464' },
  '강동구':   { leftLon: '127.080', rightLon: '127.185', topLat: '37.565', bottomLat: '37.516' },
  '강북구':   { leftLon: '127.000', rightLon: '127.054', topLat: '37.655', bottomLat: '37.611' },
  '강서구':   { leftLon: '126.802', rightLon: '126.900', topLat: '37.579', bottomLat: '37.524' },
  '관악구':   { leftLon: '126.900', rightLon: '126.980', topLat: '37.490', bottomLat: '37.437' },
  '광진구':   { leftLon: '127.043', rightLon: '127.112', topLat: '37.558', bottomLat: '37.518' },
  '구로구':   { leftLon: '126.840', rightLon: '126.920', topLat: '37.516', bottomLat: '37.468' },
  '금천구':   { leftLon: '126.877', rightLon: '126.930', topLat: '37.478', bottomLat: '37.440' },
  '노원구':   { leftLon: '127.050', rightLon: '127.102', topLat: '37.680', bottomLat: '37.626' },
  '도봉구':   { leftLon: '127.005', rightLon: '127.073', topLat: '37.694', bottomLat: '37.647' },
  '동대문구': { leftLon: '127.020', rightLon: '127.092', topLat: '37.620', bottomLat: '37.550' },
  '동작구':   { leftLon: '126.920', rightLon: '126.998', topLat: '37.516', bottomLat: '37.477' },
  '마포구':   { leftLon: '126.880', rightLon: '126.970', topLat: '37.562', bottomLat: '37.527' },
  '서대문구': { leftLon: '126.910', rightLon: '126.980', topLat: '37.596', bottomLat: '37.547' },
  '서초구':   { leftLon: '126.990', rightLon: '127.075', topLat: '37.500', bottomLat: '37.440' },
  '성동구':   { leftLon: '127.010', rightLon: '127.078', topLat: '37.568', bottomLat: '37.534' },
  '성북구':   { leftLon: '127.000', rightLon: '127.060', topLat: '37.620', bottomLat: '37.570' },
  '송파구':   { leftLon: '127.075', rightLon: '127.175', topLat: '37.527', bottomLat: '37.467' },
  '양천구':   { leftLon: '126.840', rightLon: '126.910', topLat: '37.538', bottomLat: '37.503' },
  '영등포구': { leftLon: '126.880', rightLon: '126.950', topLat: '37.530', bottomLat: '37.494' },
  '용산구':   { leftLon: '126.960', rightLon: '127.013', topLat: '37.545', bottomLat: '37.512' },
  '은평구':   { leftLon: '126.890', rightLon: '126.974', topLat: '37.640', bottomLat: '37.587' },
  '종로구':   { leftLon: '126.955', rightLon: '127.025', topLat: '37.622', bottomLat: '37.555' },
  '중구':     { leftLon: '126.970', rightLon: '127.020', topLat: '37.564', bottomLat: '37.530' },
  '중랑구':   { leftLon: '127.068', rightLon: '127.140', topLat: '37.638', bottomLat: '37.558' },
};

export const TRADE_TYPES: Record<string, string> = {
  '매매': 'A1',
  '전세': 'B1',
  '월세': 'B2',
};

export const DISTRICT_NAMES = Object.keys(DISTRICT_CODES);
export const PYEONG_TO_M2 = 3.3058;
export const BASE_URL = 'https://new.land.naver.com/api';
export const MAX_PAGES = 10;
export const CONCURRENCY = 2;
export const PAGE_SLEEP_MS = 400;
export const RETRY_WAIT_MS = 5000;
export const MAX_RETRIES = 3;
