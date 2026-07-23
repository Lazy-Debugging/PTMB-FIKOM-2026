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
    if ($content.Length -gt 400) { $content = $content.Substring(0, 400) + '...' }
    Write-Host $content
  } catch {
    Write-Host "Error: $($_.Exception.Message)"
    if ($_.Exception.Response) {
      $stream = $_.Exception.Response.GetResponseStream()
      $reader = New-Object System.IO.StreamReader($stream)
      $resp = $reader.ReadToEnd()
      if ($resp.Length -gt 400) { $resp = $resp.Substring(0, 400) + '...' }
      Write-Host $resp
    }
  }
}

$adminToken = GetAdminToken
$partToken = GetParticipantToken

# === GROUPS CRUD ===
TestEndpoint "POST /admin/groups (create Kelompok A)" "POST" "$base/admin/groups" $adminToken '{"name":"Kelompok A"}'
TestEndpoint "POST /admin/groups (create Kelompok B)" "POST" "$base/admin/groups" $adminToken '{"name":"Kelompok B"}'
TestEndpoint "POST /admin/groups (duplicate)" "POST" "$base/admin/groups" $adminToken '{"name":"Kelompok A"}'
TestEndpoint "GET /admin/groups" "GET" "$base/admin/groups" $adminToken $null

# Get first group ID
$r = Invoke-WebRequest -Uri "$base/admin/groups" -Headers @{ "Authorization" = "Bearer $adminToken" } -UseBasicParsing
$groups = $r.Content | ConvertFrom-Json
$firstGroup = $groups[0]
Write-Host "`nFirst group ID: $($firstGroup.id)"

# Create peserta with groupId
TestEndpoint "POST /admin/users (with groupId)" "POST" "$base/admin/users" $adminToken "{`"nim`":`"L20012350`",`"name`":`"Test Peserta Group`",`"groupId`":`"$($firstGroup.id)`"}"

# Get members
TestEndpoint "GET /admin/groups/:id/members" "GET" "$base/admin/groups/$($firstGroup.id)/members" $adminToken $null

# Rename group
TestEndpoint "PATCH /admin/groups/:id (rename)" "PATCH" "$base/admin/groups/$($firstGroup.id)" $adminToken '{"name":"Kelompok Alpha"}'

# === LEADERBOARD ===
TestEndpoint "GET /leaderboard (with groupName)" "GET" "$base/leaderboard" $partToken $null
TestEndpoint "GET /leaderboard/groups" "GET" "$base/leaderboard/groups" $partToken $null

# Get first group from leaderboard
$r2 = Invoke-WebRequest -Uri "$base/leaderboard/groups" -Headers @{ "Authorization" = "Bearer $partToken" } -UseBasicParsing
$lbGroups = $r2.Content | ConvertFrom-Json
if ($lbGroups.Count -gt 0) {
  $lbGroupId = $lbGroups[0].id
  TestEndpoint "GET /leaderboard/groups/:id (expand)" "GET" "$base/leaderboard/groups/$lbGroupId" $partToken $null
}

# === GROUPS USER ===
TestEndpoint "GET /groups (peserta)" "GET" "$base/groups" $partToken $null

Write-Host "`n=== ALL TESTS DONE ==="
