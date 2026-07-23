$ProgressPreference = 'SilentlyContinue'
$base = 'https://njixdzjmenqteoxuflhj.supabase.co/functions/v1/api'

function GetAdminToken() {
  $body = '{"pin":"1234"}'
  $r = Invoke-WebRequest -Uri "$base/auth/admin/login" -Method POST -Body $body -ContentType 'application/json' -UseBasicParsing
  return ($r.Content | ConvertFrom-Json).token
}

$adminToken = GetAdminToken

# === EXPORT WALL JSON ===
Write-Host "`n=== GET /admin/wall/export?format=json ==="
try {
  $r = Invoke-WebRequest -Uri "$base/admin/wall/export?format=json" -Headers @{ "Authorization" = "Bearer $adminToken" } -UseBasicParsing
  Write-Host "Status: $($r.StatusCode)"
  $content = $r.Content
  if ($content.Length -gt 300) { $content = $content.Substring(0, 300) + '...' }
  Write-Host $content
} catch { Write-Host "Error: $($_.Exception.Message)" }

# === EXPORT WALL CSV ===
Write-Host "`n=== GET /admin/wall/export?format=csv ==="
try {
  $r = Invoke-WebRequest -Uri "$base/admin/wall/export?format=csv" -Headers @{ "Authorization" = "Bearer $adminToken" } -UseBasicParsing
  Write-Host "Status: $($r.StatusCode)"
  Write-Host "Content-Type: $($r.Headers['Content-Type'])"
  $content = $r.Content
  if ($content.Length -gt 300) { $content = $content.Substring(0, 300) + '...' }
  Write-Host $content
} catch { Write-Host "Error: $($_.Exception.Message)" }

# === EXPORT QNA JSON ===
# Get first session
$r2 = Invoke-WebRequest -Uri "$base/qna/sessions" -Headers @{ "Authorization" = "Bearer $adminToken" } -UseBasicParsing
$sessions = $r2.Content | ConvertFrom-Json
$firstSession = $sessions[0]
Write-Host "`nFirst session ID: $($firstSession.id)"

Write-Host "`n=== GET /admin/qna/:sessionId/export?format=json ==="
try {
  $r = Invoke-WebRequest -Uri "$base/admin/qna/$($firstSession.id)/export?format=json" -Headers @{ "Authorization" = "Bearer $adminToken" } -UseBasicParsing
  Write-Host "Status: $($r.StatusCode)"
  $content = $r.Content
  if ($content.Length -gt 400) { $content = $content.Substring(0, 400) + '...' }
  Write-Host $content
} catch { Write-Host "Error: $($_.Exception.Message)" }

# === EXPORT QNA CSV ===
Write-Host "`n=== GET /admin/qna/:sessionId/export?format=csv ==="
try {
  $r = Invoke-WebRequest -Uri "$base/admin/qna/$($firstSession.id)/export?format=csv" -Headers @{ "Authorization" = "Bearer $adminToken" } -UseBasicParsing
  Write-Host "Status: $($r.StatusCode)"
  Write-Host "Content-Type: $($r.Headers['Content-Type'])"
  $content = $r.Content
  if ($content.Length -gt 400) { $content = $content.Substring(0, 400) + '...' }
  Write-Host $content
} catch { Write-Host "Error: $($_.Exception.Message)" }

Write-Host "`n=== EXPORT TESTS DONE ==="
