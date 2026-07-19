// k6 Performance Test - AMA-MIDI Note Creation Burst
// Usage: k6 run tests/performance.js
//
// Tests the system's ability to handle burst note creation
// for the 10,000+ notes performance requirement.

import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.API_URL || 'http://localhost:4000';
const TOKEN = __ENV.AUTH_TOKEN || '';
const SONG_ID = __ENV.SONG_ID || '';

export const options = {
  stages: [
    { duration: '30s', target: 10 }, // Ramp up to 10 VUs
    { duration: '1m', target: 50 }, // Ramp up to 50 VUs
    { duration: '30s', target: 100 }, // Ramp up to 100 VUs (burst)
    { duration: '1m', target: 0 }, // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests under 500ms
    http_req_failed: ['rate<0.05'], // < 5% error rate
  },
};

function generateNote() {
  return {
    title: `Perf Note ${Math.random().toString(36).slice(2, 8)}`,
    description: '',
    track: Math.ceil(Math.random() * 8),
    time: Math.round(Math.random() * 300 * 100) / 100,
    color: '#FF6B6B',
  };
}

export default function () {
  if (!SONG_ID || !TOKEN) {
    console.error('Set SONG_ID and AUTH_TOKEN environment variables');
    return;
  }

  const payload = JSON.stringify(generateNote());
  const params = {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${TOKEN}`,
    },
  };

  const res = http.post(`${BASE_URL}/api/songs/${SONG_ID}/notes`, payload, params);

  check(res, {
    'status is 201 or 409': (r) => r.status === 201 || r.status === 409,
    'response time < 1000ms': (r) => r.timings.duration < 1000,
  });

  sleep(0.1);
}
