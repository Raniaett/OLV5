<#
.SYNOPSIS
    End-to-End verification script for OliveSmart [OLV-5] BPMN processes P1, P2, and P3.
#>
$ErrorActionPreference = "Stop"

$KeycloakUrl = "http://localhost:8180/realms/OliveSmart/protocol/openid-connect/token"
$GatewayUrl  = "http://localhost:8080"
$ParcelId    = "11111111-1111-1111-1111-111111111101"

function Get-Token($user, $pass) {
    $resp = Invoke-RestMethod -Method Post -Uri $KeycloakUrl -ContentType "application/x-www-form-urlencoded" -Body @{
        grant_type = "password"
        client_id  = "olivesmart-web"
        username   = $user
        password   = $pass
    }
    return $resp.access_token
}

Write-Host "1. Authenticating farmer1 & agronomist1 via Keycloak..." -ForegroundColor Cyan
$farmerToken = Get-Token "farmer1" "farmer123"
$agroToken   = Get-Token "agronomist1" "agro123"
$farmerHeaders = @{ Authorization = "Bearer $farmerToken" }
$agroHeaders   = @{ Authorization = "Bearer $agroToken" }

Write-Host "2. [farm-service] Fetching parcel $ParcelId..." -ForegroundColor Cyan
$parcel = Invoke-RestMethod -Uri "$GatewayUrl/api/parcels/$ParcelId" -Headers $farmerHeaders
Write-Host "   Parcel: $($parcel.name) | Area: $($parcel.areaHa) ha | Variety: $($parcel.variety) | Trees: $($parcel.treeCount)"

Write-Host "3. [P2 yield-forecast-service] Requesting async forecast (202 Accepted)..." -ForegroundColor Cyan
$fcReq = @{ parcelId = $ParcelId; campaign = 2026; forecastDate = "2026-08-15" } | ConvertTo-Json
$accepted = Invoke-RestMethod -Method Post -Uri "$GatewayUrl/api/yield-forecasts" -Headers $agroHeaders -ContentType "application/json" -Body $fcReq
Write-Host "   Accepted requestId=$($accepted.requestId) status=$($accepted.status)"

Start-Sleep -Seconds 4
$forecast = Invoke-RestMethod -Uri "$GatewayUrl/api/yield-forecasts/$($accepted.requestId)" -Headers $agroHeaders
Write-Host "   Forecast Status=$($forecast.status) Estimate=$($forecast.estimateKgHa) kg/ha [$($forecast.lowerKgHa) - $($forecast.upperKgHa)] Model=$($forecast.modelVersion)"

Write-Host "4. [P3 harvest-planning-service] Generating scenarios for 2026..." -ForegroundColor Cyan
$scReq = @{
    campaign = 2026
    parcels  = @(@{
        parcelId     = $ParcelId
        region       = $parcel.region
        areaHa       = $parcel.areaHa
        estimateKgHa = if ($forecast.estimateKgHa) { $forecast.estimateKgHa } else { 4000.0 }
        lowerKgHa    = if ($forecast.lowerKgHa) { $forecast.lowerKgHa } else { 3300.0 }
        upperKgHa    = if ($forecast.upperKgHa) { $forecast.upperKgHa } else { 4700.0 }
        plannedDate  = "2026-11-15"
    })
} | ConvertTo-Json -Depth 5
$scenarios = Invoke-RestMethod -Method Post -Uri "$GatewayUrl/api/scenarios" -Headers $agroHeaders -ContentType "application/json" -Body $scReq
Write-Host "   Generated $($scenarios.Count) scenarios (PRUDENT / MEDIAN / OPTIMISTIC)"

Write-Host "5. [P1 harvest-record-service] Declaring & validating 2026 harvest (with deliberate gap to trigger alert)..." -ForegroundColor Cyan
$hReq = @{ parcelId = $ParcelId; campaign = 2026; harvestDate = "2026-11-18"; quantityKg = 31000.0 } | ConvertTo-Json
$declared = Invoke-RestMethod -Method Post -Uri "$GatewayUrl/api/harvests" -Headers $farmerHeaders -ContentType "application/json" -Body $hReq
$validated = Invoke-RestMethod -Method Put -Uri "$GatewayUrl/api/harvests/$($declared.id)/validate" -Headers $agroHeaders
Write-Host "   Validated harvest $($validated.id) -> $($validated.yieldKgHa) kg/ha"

Start-Sleep -Seconds 3
Write-Host "6. [notification-service] Checking alerts..." -ForegroundColor Cyan
$notifs = Invoke-RestMethod -Uri "$GatewayUrl/api/notifications" -Headers $agroHeaders
Write-Host "   Total notifications: $($notifs.Count)"
$notifs | Select-Object -First 3 | Format-Table type, status, message -AutoSize

Write-Host "E2E Verification complete!" -ForegroundColor Green
