# PowerShell скрипт за стартиране на сървър
Write-Host "Стартиране на локален сървър..." -ForegroundColor Green
Write-Host ""
Write-Host "Намерете IP адреса на компютъра си:" -ForegroundColor Yellow
$ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object {$_.InterfaceAlias -notlike "*Loopback*"}).IPAddress
Write-Host "IP адрес: $ip" -ForegroundColor Cyan
Write-Host ""
Write-Host "Отворете на телефона: http://$ip:8000" -ForegroundColor Green
Write-Host ""
Write-Host "Натиснете Ctrl+C за спиране на сървъра" -ForegroundColor Yellow
Write-Host ""

# Проверка за Python
if (Get-Command python -ErrorAction SilentlyContinue) {
    python -m http.server 8000
} elseif (Get-Command python3 -ErrorAction SilentlyContinue) {
    python3 -m http.server 8000
} else {
    Write-Host "Грешка: Python не е инсталиран!" -ForegroundColor Red
    Write-Host "Инсталирайте Python от https://www.python.org/" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Алтернативно, използвайте Node.js:" -ForegroundColor Yellow
    Write-Host "npx http-server -p 8000" -ForegroundColor Cyan
    pause
}

