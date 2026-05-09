// netlify/functions/solar-proxy.js
// 공공데이터포털 태양광발전량예측정보 API 프록시
// CORS 문제를 서버사이드에서 해결합니다.

const https = require('https');
const http  = require('http');

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin':  '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json; charset=utf-8',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  const params = event.queryStringParameters || {};

  // serviceKey 검증
  if (!params.serviceKey || params.serviceKey === 'your_api_key_here') {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'serviceKey가 설정되지 않았습니다. index.html의 SERVICE_KEY를 수정하세요.' })
    };
  }

  // API 엔드포인트 구성
  // 공공데이터포털 태양광발전량예측정보 API
  const query = new URLSearchParams(params).toString();
  const apiUrl = `http://apis.data.go.kr/B552563/solarPowerForecast/getforecast?${query}`;

  console.log('Proxying to:', apiUrl.replace(params.serviceKey, '[REDACTED]'));

  try {
    const rawText = await fetchUrl(apiUrl);

    // 응답이 XML인지 JSON인지 확인
    if (rawText.trim().startsWith('<')) {
      // XML → 파싱 후 JSON으로 변환
      const parsed = parseXMLToJSON(rawText);
      return {
        statusCode: 200,
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed)
      };
    } else {
      // JSON 그대로 반환
      return {
        statusCode: 200,
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: rawText
      };
    }
  } catch (err) {
    console.error('Proxy error:', err);
    return {
      statusCode: 502,
      headers,
      body: JSON.stringify({ error: err.message })
    };
  }
};

// HTTP/HTTPS 요청
function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https') ? https : http;
    const req = lib.get(url, { timeout: 10000 }, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => resolve(data));
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('요청 시간 초과')); });
  });
}

// 간단한 XML → JSON 변환
function parseXMLToJSON(xml) {
  // 오류 응답 체크
  const resultCode = extract(xml, 'resultCode');
  const resultMsg  = extract(xml, 'resultMsg');

  if (resultCode && resultCode !== '00') {
    return { error: resultMsg || '알 수 없는 오류', resultCode };
  }

  // item 목록 추출
  const items = [];
  const itemMatches = xml.match(/<item>([\s\S]*?)<\/item>/g) || [];

  itemMatches.forEach(itemXml => {
    const fields = ['baseDate','baseTime','locgovNm','prdctnFcstQy','insltQy',
                    'fcstValue','stnId','stnNm'];
    const obj = {};
    fields.forEach(f => {
      const v = extract(itemXml, f);
      if (v !== null) obj[f] = isNaN(v) ? v : parseFloat(v) || v;
    });
    items.push(obj);
  });

  const totalCount = extract(xml, 'totalCount');

  return {
    response: {
      header: { resultCode: resultCode || '00', resultMsg: resultMsg || 'NORMAL SERVICE.' },
      body: {
        items: { item: items },
        numOfRows: parseInt(extract(xml, 'numOfRows') || items.length),
        pageNo: parseInt(extract(xml, 'pageNo') || 1),
        totalCount: parseInt(totalCount || items.length)
      }
    }
  };
}

function extract(xml, tag) {
  const m = xml.match(new RegExp(`<${tag}>([^<]*)<\/${tag}>`));
  return m ? m[1].trim() : null;
}
