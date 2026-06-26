param(
  [string]$BaseUrl = "http://localhost:8001/api",
  [string]$Password = "Admin123",
  [string]$OutputPath = "",
  [switch]$RunMutations,
  [string]$LeaveStartDate = "",
  [string]$LeaveEndDate = "",
  [string]$LeaveType = "annual",
  [string]$LeaveReason = "Final regression self-service smoke"
)

$ErrorActionPreference = "Stop"
$Results = New-Object System.Collections.Generic.List[object]
$Logins = @{}

function ConvertTo-JsonBody($Body) {
  if ($null -eq $Body) { return $null }
  return ($Body | ConvertTo-Json -Depth 10)
}

function Login($Username) {
  $body = ConvertTo-JsonBody @{ username = $Username; password = $Password }
  return Invoke-RestMethod -Method Post -Uri "$BaseUrl/auth/login" -ContentType "application/json" -Body $body
}

function New-AuthHeaders($LoginResponse) {
  return @{ Authorization = "Bearer $($LoginResponse.access_token)" }
}

function Invoke-SafeRequest {
  param(
    [string]$Method,
    [string]$Uri,
    [hashtable]$Headers = @{},
    $Body = $null
  )

  try {
    $params = @{
      Method = $Method
      Uri = $Uri
      Headers = $Headers
      UseBasicParsing = $true
    }

    if ($null -ne $Body) {
      $params["ContentType"] = "application/json"
      $params["Body"] = ConvertTo-JsonBody $Body
    }

    $response = Invoke-WebRequest @params
    return [PSCustomObject]@{
      Success = $true
      StatusCode = [int]$response.StatusCode
      Body = $response.Content
    }
  } catch {
    $statusCode = 0
    $body = $_.Exception.Message

    if ($_.Exception.Response) {
      $statusCode = [int]$_.Exception.Response.StatusCode
      try {
        $stream = $_.Exception.Response.GetResponseStream()
        if ($stream) {
          $reader = New-Object System.IO.StreamReader($stream)
          $body = $reader.ReadToEnd()
          $reader.Close()
        }
      } catch {
        $body = $_.Exception.Message
      }
    }

    return [PSCustomObject]@{
      Success = $false
      StatusCode = $statusCode
      Body = $body
    }
  }
}

function Add-TestResult {
  param(
    [string]$TestId,
    [string]$Description,
    [int]$ExpectedStatus,
    [int]$ActualStatus,
    [string]$Notes = ""
  )

  $status = if ($ExpectedStatus -eq $ActualStatus) { "PASS" } else { "FAIL" }
  $Results.Add([PSCustomObject]@{
    TestId = $TestId
    Description = $Description
    ExpectedStatus = $ExpectedStatus
    ActualStatus = $ActualStatus
    Status = $status
    Notes = $Notes
  })
}

function Export-TestResults {
  param([string]$Path)

  if ([string]::IsNullOrWhiteSpace($Path)) {
    $Path = Join-Path (Get-Location) "qa\final-regression\results\api-smoke-results.csv"
  }

  $directory = Split-Path -Parent $Path
  if (!(Test-Path $directory)) {
    New-Item -ItemType Directory -Path $directory | Out-Null
  }

  $Results | Export-Csv -NoTypeInformation -Encoding UTF8 -Path $Path
  Write-Host "Results exported to $Path"
}

Write-Host "Final regression API smoke tests"
Write-Host "BaseUrl: $BaseUrl"
Write-Host "RunMutations: $RunMutations"

$users = @("admin", "hr01", "manager01", "accountant01", "driver01")

foreach ($username in $users) {
  try {
    $loginResponse = Login $username
    $Logins[$username] = $loginResponse
    Add-TestResult "AUTH-LOGIN-$username" "Login $username" 200 200
  } catch {
    Add-TestResult "AUTH-LOGIN-$username" "Login $username" 200 0 $_.Exception.Message
  }
}

foreach ($username in $users) {
  if (!$Logins.ContainsKey($username)) { continue }
  $headers = New-AuthHeaders $Logins[$username]
  $result = Invoke-SafeRequest -Method "GET" -Uri "$BaseUrl/auth/me" -Headers $headers
  Add-TestResult "AUTH-ME-$username" "GET /auth/me as $username" 200 $result.StatusCode
}

$noToken = Invoke-SafeRequest -Method "GET" -Uri "$BaseUrl/auth/me"
Add-TestResult "AUTH-NO-TOKEN" "GET /auth/me without token" 401 $noToken.StatusCode

if ($Logins.ContainsKey("driver01")) {
  $driverHeaders = New-AuthHeaders $Logins["driver01"]

  $driverForbiddenTargets = @(
    @{ Id = "SEC-DRV-GLOBAL-ATT"; Uri = "$BaseUrl/attendance"; Description = "DRIVER global attendance forbidden" },
    @{ Id = "SEC-DRV-GLOBAL-PAY"; Uri = "$BaseUrl/payrolls"; Description = "DRIVER global payroll forbidden" },
    @{ Id = "SEC-DRV-GLOBAL-REPORT"; Uri = "$BaseUrl/reports/attendance"; Description = "DRIVER global report forbidden" },
    @{ Id = "SEC-DRV-GLOBAL-DASH"; Uri = "$BaseUrl/dashboard/summary"; Description = "DRIVER dashboard forbidden" }
  )

  foreach ($target in $driverForbiddenTargets) {
    $result = Invoke-SafeRequest -Method "GET" -Uri $target.Uri -Headers $driverHeaders
    Add-TestResult $target.Id $target.Description 403 $result.StatusCode
  }

  $meTargets = @(
    @{ Id = "PORTAL-PROFILE"; Uri = "$BaseUrl/me/profile"; Description = "DRIVER /me/profile" },
    @{ Id = "PORTAL-ATT"; Uri = "$BaseUrl/me/attendance"; Description = "DRIVER /me/attendance" },
    @{ Id = "PORTAL-PAY"; Uri = "$BaseUrl/me/payrolls"; Description = "DRIVER /me/payrolls" },
    @{ Id = "PORTAL-LEAVE"; Uri = "$BaseUrl/me/leave-requests"; Description = "DRIVER /me/leave-requests" },
    @{ Id = "PORTAL-TRN"; Uri = "$BaseUrl/me/training-results"; Description = "DRIVER /me/training-results" },
    @{ Id = "PORTAL-VIO"; Uri = "$BaseUrl/me/violations"; Description = "DRIVER /me/violations" }
  )

  foreach ($target in $meTargets) {
    $result = Invoke-SafeRequest -Method "GET" -Uri $target.Uri -Headers $driverHeaders
    Add-TestResult $target.Id $target.Description 200 $result.StatusCode
  }

  if ($RunMutations) {
    Write-Warning "Mutation tests are enabled. They can change database state."
    if ([string]::IsNullOrWhiteSpace($LeaveStartDate) -or [string]::IsNullOrWhiteSpace($LeaveEndDate)) {
      Add-TestResult "PORTAL-CREATE-LEAVE-MUTATION" "Skipped create self-service leave; dates not provided" 200 0 "Provide -LeaveStartDate and -LeaveEndDate to run this mutation."
    } else {
      $body = @{
        leave_type = $LeaveType
        start_date = $LeaveStartDate
        end_date = $LeaveEndDate
        reason = $LeaveReason
        driver_id = 999
      }
      $result = Invoke-SafeRequest -Method "POST" -Uri "$BaseUrl/me/leave-requests" -Headers $driverHeaders -Body $body
      Add-TestResult "PORTAL-CREATE-LEAVE-MUTATION" "Create self-service leave with driver_id=999 security check" 201 $result.StatusCode "Expected 201/200 depending controller response; verify created record belongs to current driver."
    }
  }
}

if ($Logins.ContainsKey("accountant01")) {
  $accountantHeaders = New-AuthHeaders $Logins["accountant01"]
  $targets = @(
    @{ Id = "REPORT-ACC-ATT"; Uri = "$BaseUrl/reports/attendance?skip=0&limit=5"; Description = "ACCOUNTANT attendance report" },
    @{ Id = "REPORT-ACC-PAY"; Uri = "$BaseUrl/reports/payroll?skip=0&limit=5"; Description = "ACCOUNTANT payroll report" },
    @{ Id = "REPORT-ACC-ATT-XLSX"; Uri = "$BaseUrl/reports/attendance/export"; Description = "ACCOUNTANT attendance Excel export" },
    @{ Id = "REPORT-ACC-PAY-PDF"; Uri = "$BaseUrl/reports/payroll/export/pdf"; Description = "ACCOUNTANT payroll PDF export" }
  )
  foreach ($target in $targets) {
    $result = Invoke-SafeRequest -Method "GET" -Uri $target.Uri -Headers $accountantHeaders
    Add-TestResult $target.Id $target.Description 200 $result.StatusCode
  }
}

if ($Logins.ContainsKey("hr01")) {
  $hrHeaders = New-AuthHeaders $Logins["hr01"]
  $targets = @(
    @{ Id = "RBAC-HR-PAYROLL-FORBIDDEN"; Uri = "$BaseUrl/payroll/periods"; Description = "HR payroll periods forbidden" },
    @{ Id = "RBAC-HR-ATT-FORBIDDEN"; Uri = "$BaseUrl/attendance"; Description = "HR attendance forbidden" }
  )
  foreach ($target in $targets) {
    $result = Invoke-SafeRequest -Method "GET" -Uri $target.Uri -Headers $hrHeaders
    Add-TestResult $target.Id $target.Description 403 $result.StatusCode
  }
}

if ($Logins.ContainsKey("manager01")) {
  $managerHeaders = New-AuthHeaders $Logins["manager01"]
  $targets = @(
    @{ Id = "RBAC-MGR-PAYROLL-FORBIDDEN"; Uri = "$BaseUrl/payroll/periods"; Description = "MANAGER payroll periods forbidden" },
    @{ Id = "RBAC-MGR-ATT-FORBIDDEN"; Uri = "$BaseUrl/attendance"; Description = "MANAGER attendance forbidden" }
  )
  foreach ($target in $targets) {
    $result = Invoke-SafeRequest -Method "GET" -Uri $target.Uri -Headers $managerHeaders
    Add-TestResult $target.Id $target.Description 403 $result.StatusCode
  }
}

$Results | Format-Table -AutoSize

if (![string]::IsNullOrWhiteSpace($OutputPath)) {
  Export-TestResults -Path $OutputPath
}

$failed = @($Results | Where-Object { $_.Status -eq "FAIL" })
if ($failed.Count -gt 0) {
  Write-Host "$($failed.Count) smoke test(s) failed." -ForegroundColor Red
  exit 1
}

Write-Host "All executed smoke tests passed." -ForegroundColor Green
