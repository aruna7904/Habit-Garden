$base = "http://localhost:3000"
$passed = 0
$failed = 0

function Assert($label, $condition) {
    if ($condition) {
        Write-Host "  OK  $label" -ForegroundColor Green
        $script:passed++
    } else {
        Write-Host "  FAIL $label" -ForegroundColor Red
        $script:failed++
    }
}

function Invoke($method, $path, $body = $null, $cookie = $null) {
    $headers = @{ "Content-Type" = "application/json" }
    if ($cookie) { $headers["Cookie"] = $cookie }
    $params = @{
        Uri     = "$base$path"
        Method  = $method
        Headers = $headers
        UseBasicParsing = $true
        ErrorAction     = "SilentlyContinue"
    }
    if ($body) { $params["Body"] = ($body | ConvertTo-Json) }
    try {
        $resp = Invoke-WebRequest @params
        return @{ status = [int]$resp.StatusCode; body = ($resp.Content | ConvertFrom-Json); cookie = ($resp.Headers["Set-Cookie"]) }
    } catch {
        $code = $_.Exception.Response.StatusCode.value__
        $raw  = $_.ErrorDetails.Message
        $parsed = $null
        try { $parsed = $raw | ConvertFrom-Json } catch {}
        return @{ status = $code; body = $parsed; cookie = $null }
    }
}

Write-Host ""
Write-Host "── POST /api/auth/register ───────────────────────────────"

# 1. Valid registration
$ts = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
$email = "test_$ts@example.com"
$r = Invoke "POST" "/api/auth/register" @{ name="Alice Garden"; email=$email; password="SecurePass1!" }
Assert "201 on valid registration"        ($r.status -eq 201)
Assert "returns user object"              ($r.body.user -ne $null)
Assert "user has id"                      ($r.body.user.id -ne $null)
Assert "user has correct email"           ($r.body.user.email -eq $email)
Assert "user has correct name"            ($r.body.user.name -eq "Alice Garden")
Assert "password hash not exposed"        ($r.body.user.passwordHash -eq $null)
Assert "Set-Cookie header present"        ($r.cookie -like "*hg_token*")
Assert "cookie is HttpOnly"               ($r.cookie -like "*HttpOnly*")
$authCookie = "hg_token=" + (($r.cookie -split "hg_token=")[1] -split ";")[0]

# 2. Duplicate email
$r2 = Invoke "POST" "/api/auth/register" @{ name="Bob"; email=$email; password="AnotherPass1!" }
Assert "409 on duplicate email"           ($r2.status -eq 409)
Assert "conflict error message"           ($r2.body.error -like "*already exists*")

# 3. Validation failure — short password
$r3 = Invoke "POST" "/api/auth/register" @{ name="X"; email="new@e.com"; password="short" }
Assert "400 on validation failure"        ($r3.status -eq 400)

# 4. Validation failure — invalid email
$r4 = Invoke "POST" "/api/auth/register" @{ name="Valid"; email="not-an-email"; password="GoodPassword1!" }
Assert "400 on invalid email"             ($r4.status -eq 400)

Write-Host ""
Write-Host "── POST /api/auth/login ──────────────────────────────────"

# 5. Valid login
$r5 = Invoke "POST" "/api/auth/login" @{ email=$email; password="SecurePass1!" }
Assert "200 on valid login"               ($r5.status -eq 200)
Assert "returns user on login"            ($r5.body.user -ne $null)
Assert "Set-Cookie header on login"       ($r5.cookie -like "*hg_token*")
Assert "password hash not in login resp"  ($r5.body.user.passwordHash -eq $null)

# 6. Wrong password
$r6 = Invoke "POST" "/api/auth/login" @{ email=$email; password="WrongPassword!" }
Assert "401 on wrong password"            ($r6.status -eq 401)
Assert "vague error message"              ($r6.body.error -like "*Invalid*")

# 7. Unknown email
$r7 = Invoke "POST" "/api/auth/login" @{ email="nobody@nowhere.com"; password="SomePass1!" }
Assert "401 on unknown email"             ($r7.status -eq 401)

Write-Host ""
Write-Host "── GET /api/auth/me ──────────────────────────────────────"

# 8. Me — authenticated
$r8 = Invoke "GET" "/api/auth/me" -cookie $authCookie
Assert "200 on authenticated /me"         ($r8.status -eq 200)
Assert "/me returns user"                 ($r8.body.user -ne $null)
Assert "/me email matches"                ($r8.body.user.email -eq $email)
Assert "/me has level field"              ($r8.body.user.level -ne $null)

# 9. Me — unauthenticated
$r9 = Invoke "GET" "/api/auth/me"
Assert "401 on unauthenticated /me"       ($r9.status -eq 401)

Write-Host ""
Write-Host "── POST /api/auth/logout ─────────────────────────────────"

# 10. Logout
$r10 = Invoke "POST" "/api/auth/logout" -cookie $authCookie
Assert "200 on logout"                    ($r10.status -eq 200)
Assert "clears cookie (Max-Age=0)"        ($r10.cookie -like "*Max-Age=0*")

Write-Host ""
Write-Host "── Summary ───────────────────────────────────────────────"
Write-Host "  Passed: $passed"
Write-Host "  Failed: $failed"
if ($failed -gt 0) { Write-Host "FAIL" -ForegroundColor Red; exit 1 }
else               { Write-Host "ALL PASS" -ForegroundColor Green }
