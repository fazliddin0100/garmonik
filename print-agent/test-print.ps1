param(
  [string]$AgentUrl = "http://127.0.0.1:17888"
)

$ErrorActionPreference = "Stop"

Write-Host "Agent test chop etish ($AgentUrl)..." -ForegroundColor Cyan

try {
  $health = Invoke-RestMethod -Uri "$AgentUrl/health" -TimeoutSec 5
  Write-Host ("Agent: OK | printer: {0} | ready: {1} | status: {2} | width: {3}mm ({4} chars)" -f `
      $health.printerName, $health.printerReady, $health.printerStatus, $health.paperWidth, $health.charWidth) -ForegroundColor Gray
  if ($health.warning) {
    Write-Host "Ogohlantirish: $($health.warning)" -ForegroundColor Yellow
  }
} catch {
  Write-Host "Agent /health javob bermadi: $($_.Exception.Message)" -ForegroundColor Red
  exit 1
}

$logoFile = Join-Path $PSScriptRoot "..\public\garmonik-logo-escpos.bin"
$logoBytes = @()
if (Test-Path -LiteralPath $logoFile) {
  $logoBytes = [System.IO.File]::ReadAllBytes($logoFile)
}

$init = [byte[]](0x1B, 0x40, 0x1B, 0x61, 0x01)
$pName = if ($health.printerName) { $health.printerName } else { "Avtomatik" }
$pWidth = if ($health.paperWidth) { $health.paperWidth } else { 80 }
$cWidth = if ($health.charWidth) { $health.charWidth } else { 40 }
$text = [Text.Encoding]::ASCII.GetBytes("`nGARMONIK TEST CHEK`nPrinter: $pName`nOlcham: ${pWidth}mm (${cWidth} belgi)`nLogo test: OK`n`n`n`n")
$cut = [byte[]](0x1D, 0x56, 0x00)

$testBytes = $init + $logoBytes + $text + $cut
$base64 = [Convert]::ToBase64String($testBytes)
$body = "data=" + [uri]::EscapeDataString($base64)

try {
  $response = Invoke-WebRequest -UseBasicParsing -Method POST `
    -Uri "$AgentUrl/print" `
    -ContentType "application/x-www-form-urlencoded;charset=UTF-8" `
    -Body $body -TimeoutSec 20
  Write-Host $response.Content -ForegroundColor Green
  exit 0
} catch {
  Write-Host $_.Exception.Message -ForegroundColor Red
  if ($_.ErrorDetails.Message) {
    Write-Host $_.ErrorDetails.Message -ForegroundColor Red
  }
  exit 1
}
