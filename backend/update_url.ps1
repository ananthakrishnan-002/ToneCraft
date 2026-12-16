$url = (Read-Host "https://ffb30127816382860d.gradio.live
").Trim().TrimEnd('/')
if (-not $url.StartsWith("https://")) {
    Write-Host "Invalid URL. Make sure it starts with https://" -ForegroundColor Red
    exit 1
}
$content = @(
    "VTON_GRADIO_URL=$url"
    "VTON_GRADIO_USER=tonecraft_api"
    "VTON_GRADIO_PASS=ToneCraft2026!"
)
[System.IO.File]::WriteAllLines("$PWD\.env", $content, (New-Object System.Text.UTF8Encoding($false)))
Write-Host "`nUpdated .env successfully:" -ForegroundColor Green
Get-Content .env
