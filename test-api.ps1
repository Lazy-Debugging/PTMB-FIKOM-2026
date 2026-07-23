$ProgressPreference = 'SilentlyContinue'
$base = 'https://njixdzjmenqteoxuflhj.supabase.co/functions/v1/api'

Write-Host "=== /health ==="
try {
  $r = Invoke-WebRequest -Uri "$base/health" -UseBasicParsing
  Write-Host "Status: $($r.StatusCode)"
  Write-Host $r.Content
} catch {
  Write-Host "Error: $($_.Exception.Message)"
}

Write-Host "`n=== /settings ==="
try {
  $r = Invoke-WebRequest -Uri "$base/settings" -UseBasicParsing
  Write-Host "Status: $($r.StatusCode)"
  Write-Host $r.Content
} catch {
  Write-Host "Error: $($_.Exception.Message)"
}

Write-Host "`n=== /leaderboard ==="
try {
  $r = Invoke-WebRequest -Uri "$base/leaderboard" -UseBasicParsing
  Write-Host "Status: $($r.StatusCode)"
  Write-Host $r.Content
} catch {
  Write-Host "Error: $($_.Exception.Message)"
}

Write-Host "`n=== POST /auth/login (peserta) ==="
try {
  $body = '{"nim":"L20012345","accessCode":"ABC123"}'
  $r = Invoke-WebRequest -Uri "$base/auth/login" -Method POST -Body $body -ContentType 'application/json' -UseBasicParsing
  Write-Host "Status: $($r.StatusCode)"
  Write-Host $r.Content
} catch {
  Write-Host "Error: $($_.Exception.Message)"
  if ($_.Exception.Response) {
    $stream = $_.Exception.Response.GetResponseStream()
    $reader = New-Object System.IO.StreamReader($stream)
    Write-Host $reader.ReadToEnd()
  }
}

Write-Host "`n=== POST /auth/admin/login ==="
try {
  $body = '{"pin":"1234"}'
  $r = Invoke-WebRequest -Uri "$base/auth/admin/login" -Method POST -Body $body -ContentType 'application/json' -UseBasicParsing
  Write-Host "Status: $($r.StatusCode)"
  Write-Host $r.Content
} catch {
  Write-Host "Error: $($_.Exception.Message)"
  if ($_.Exception.Response) {
    $stream = $_.Exception.Response.GetResponseStream()
    $reader = New-Object System.IO.StreamReader($stream)
    Write-Host $reader.ReadToEnd()
  }
}
