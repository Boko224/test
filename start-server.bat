@echo off
echo Стартиране на локален сървър...
echo.
echo Намерете IP адреса на компютъра си с командата: ipconfig
echo След това отворете на телефона: http://[IP-адрес]:8000
echo.
echo Натиснете Ctrl+C за спиране на сървъра
echo.
python -m http.server 8000
pause

