import http from 'k6/http'
import { check, sleep } from 'k6'

const BASE = __ENV.BASE_URL || 'https://njixdzjmenqteoxuflhj.supabase.co/functions/v1/api'

export const options = {
  stages: [
    { duration: '30s', target: 20 },
    { duration: '1m', target: 80 },
    { duration: '3m', target: 80 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<2000'],
    http_req_failed: ['rate<0.01'],
  },
}

// Generate 80 unique users
const users = []
for (let i = 0; i < 80; i++) {
  users.push({
    nim: `L20012${String(345 + i).padStart(3, '0')}`,
    accessCode: 'ABC123',
  })
}

export default function () {
  const user = users[__VU % users.length]

  // 1. Login
  const loginRes = http.post(
    `${BASE}/auth/login`,
    JSON.stringify({ nim: user.nim, accessCode: user.accessCode }),
    { headers: { 'Content-Type': 'application/json' } }
  )

  const loginOk = check(loginRes, {
    'login 200': (r) => r.status === 200,
  })

  if (!loginOk || loginRes.status !== 200) {
    sleep(1)
    return
  }

  const token = loginRes.json('token')
  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }

  // 2. GET /panitia
  const panitiaRes = http.get(`${BASE}/panitia`, { headers: authHeaders })
  check(panitiaRes, { 'panitia 200': (r) => r.status === 200 })

  sleep(0.5)

  // 3. GET /leaderboard
  const lbRes = http.get(`${BASE}/leaderboard`, { headers: authHeaders })
  check(lbRes, { 'leaderboard 200': (r) => r.status === 200 })

  sleep(0.5)

  // 4. GET /qna/sessions
  const qnaRes = http.get(`${BASE}/qna/sessions`, { headers: authHeaders })
  check(qnaRes, { 'qna sessions 200': (r) => r.status === 200 })

  sleep(1)

  // 5. POST /wall (may 423 if eventDay=1, that's OK)
  const wallRes = http.post(
    `${BASE}/wall`,
    JSON.stringify({ content: `Load test message from ${user.nim}`, session: 'kesan', isAnonymous: true }),
    { headers: authHeaders }
  )
  check(wallRes, {
    'wall 200 or 423': (r) => r.status === 200 || r.status === 201 || r.status === 423,
  })

  sleep(2)
}
