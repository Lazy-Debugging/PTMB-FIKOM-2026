$ProgressPreference = 'SilentlyContinue'
$base = 'https://njixdzjmenqteoxuflhj.supabase.co/functions/v1/api'

function GetAdminToken() {
  $body = '{"pin":"1234"}'
  $r = Invoke-WebRequest -Uri "$base/auth/admin/login" -Method POST -Body $body -ContentType 'application/json' -UseBasicParsing
  return ($r.Content | ConvertFrom-Json).token
}

function GetParticipantToken() {
  $body = '{"nim":"L20012345","accessCode":"ABC123"}'
  $r = Invoke-WebRequest -Uri "$base/auth/login" -Method POST -Body $body -ContentType 'application/json' -UseBasicParsing
  return ($r.Content | ConvertFrom-Json).token
}

function TestEndpoint($name, $method, $url, $token, $body) {
  Write-Host "`n=== $name ==="
  try {
    $headers = @{ "Authorization" = "Bearer $token" } 
    if ($method -eq 'GET') {
      $r = Invoke-WebRequest -Uri $url -Method GET -Headers $headers -UseBasicParsing
    } else {
      $r = Invoke-WebRequest -Uri $url -Method $method -Headers $headers -Body $body -ContentType 'application/json' -UseBasicParsing
    }
    Write-Host "Status: $($r.StatusCode)"
    $content = $r.Content
    if ($content.Length -gt 300) { $content = $content.Substring(0, 300) + '...' }
    Write-Host $content
  } catch {
    Write-Host "Error: $($_.Exception.Message)"
    if ($_.Exception.Response) {
      $stream = $_.Exception.Response.GetResponseStream()
      $reader = New-Object System.IO.StreamReader($stream)
      $resp = $reader.ReadToEnd()
      if ($resp.Length -gt 300) { $resp = $resp.Substring(0, 300) + '...' }
      Write-Host $resp
    }
  }
}

$adminToken = GetAdminToken
$partToken = GetParticipantToken

# === PANITIA ===
TestEndpoint "GET /panitia (peserta)" "GET" "$base/panitia" $partToken $null

TestEndpoint "GET /admin/panitia" "GET" "$base/admin/panitia" $adminToken $null

# Get first challenge ID for QR test
$r = Invoke-WebRequest -Uri "$base/admin/panitia" -Headers @{ "Authorization" = "Bearer $adminToken" } -UseBasicParsing
$challenges = $r.Content | ConvertFrom-Json
$firstChallenge = $challenges[0]
Write-Host "`nFirst challenge ID: $($firstChallenge.id)"

TestEndpoint "GET /admin/panitia/:id/qr" "GET" "$base/admin/panitia/$($firstChallenge.id)/qr" $adminToken $null

# Toggle first challenge to open
TestEndpoint "PUT /admin/panitia/:id/toggle (open)" "PUT" "$base/admin/panitia/$($firstChallenge.id)/toggle" $adminToken '{"status":"open"}'

# Get QR payload
$r2 = Invoke-WebRequest -Uri "$base/admin/panitia/$($firstChallenge.id)/qr" -Headers @{ "Authorization" = "Bearer $adminToken" } -UseBasicParsing
$qrData = $r2.Content | ConvertFrom-Json
$qrPayload = $qrData.payload
Write-Host "`nQR Payload: $qrPayload"

# Scan QR
TestEndpoint "POST /panitia/scan" "POST" "$base/panitia/scan" $partToken "{`"qrToken`":`"$qrPayload`"}"

# Unlock manual with wrong code
TestEndpoint "POST /panitia/unlock-manual (wrong code)" "POST" "$base/panitia/unlock-manual" $partToken "{`"challengeId`":`"$($firstChallenge.id)`",`"manualCode`":`"WRONG1`"}"

# Unlock manual with correct code
TestEndpoint "POST /panitia/unlock-manual (correct)" "POST" "$base/panitia/unlock-manual" $partToken "{`"challengeId`":`"$($firstChallenge.id)`",`"manualCode`":`"$($qrData.manualCode)`"}"

# === WALL ===
TestEndpoint "GET /wall (eventDay=1, should be empty)" "GET" "$base/wall" $partToken $null

TestEndpoint "GET /wall/settings" "GET" "$base/wall/settings" $partToken $null

TestEndpoint "POST /wall (eventDay=1, should 423)" "POST" "$base/wall" $partToken '{"content":"Test pesan","session":"kesan","isAnonymous":false}'

# === QNA ===
TestEndpoint "GET /qna/sessions" "GET" "$base/qna/sessions" $partToken $null

# Get first session
$r3 = Invoke-WebRequest -Uri "$base/qna/sessions" -Headers @{ "Authorization" = "Bearer $partToken" } -UseBasicParsing
$sessions = $r3.Content | ConvertFrom-Json
$firstSession = $sessions[0]
Write-Host "`nFirst session ID: $($firstSession.id)"

TestEndpoint "GET /qna/sessions/:id" "GET" "$base/qna/sessions/$($firstSession.id)" $partToken $null

TestEndpoint "GET /qna/:sessionId/questions" "GET" "$base/qna/$($firstSession.id)/questions" $partToken $null

# Admin: open QnA session
TestEndpoint "PUT /admin/qna/:sessionId/toggle (open)" "PUT" "$base/admin/qna/$($firstSession.id)/toggle" $adminToken '{"status":"open"}'

# Post question
TestEndpoint "POST /qna/:sessionId/questions" "POST" "$base/qna/$($firstSession.id)/questions" $partToken '{"content":"Apa tips sukses di dunia komunikasi?","isAnonymous":false}'

# Get questions again to find question ID
$r4 = Invoke-WebRequest -Uri "$base/qna/$($firstSession.id)/questions" -Headers @{ "Authorization" = "Bearer $partToken" } -UseBasicParsing
$questions = $r4.Content | ConvertFrom-Json
if ($questions.Count -gt 0) {
  $firstQuestion = $questions[0]
  Write-Host "`nFirst question ID: $($firstQuestion.id)"
  TestEndpoint "POST /qna/:questionId/vote" "POST" "$base/qna/$($firstQuestion.id)/vote" $partToken $null
  TestEndpoint "POST /qna/:questionId/vote (duplicate)" "POST" "$base/qna/$($firstQuestion.id)/vote" $partToken $null
}

# Admin QnA questions
TestEndpoint "GET /admin/qna/:sessionId/questions" "GET" "$base/admin/qna/$($firstSession.id)/questions" $adminToken $null

# === LEADERBOARD ===
TestEndpoint "GET /leaderboard" "GET" "$base/leaderboard" $partToken $null

Write-Host "`n=== ALL TESTS DONE ==="
