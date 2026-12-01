function Token($u, $p) {
  $r = Invoke-RestMethod -Method Post -Uri "http://localhost:8081/realms/piedrazul/protocol/openid-connect/token" -ContentType "application/x-www-form-urlencoded" -Body "grant_type=password&client_id=piedrazul-web&username=$u&password=$p"
  return $r.access_token
}
$pac = Token "paciente" "paciente123"
$med = Token "medico" "medico123"
$adm = Token "admin" "admin123"

Write-Output "---- EMPTY DAY ----"
curl.exe -s -w "`nHTTP %{http_code}`n" -H "Authorization: Bearer $med" "http://localhost:8080/api/v1/appointments/doctor/1?date=2026-12-02"

$schedule = '{"documentNumber":"1234567890","doctorId":1,"slot":"2026-12-05T08:00:00","confirmed":true,"notes":"Control de presentacion"}'
Set-Content -Path "$env:TEMP\schedule.json" -Value $schedule -Encoding ascii
Write-Output "---- SCHEDULE ----"
curl.exe -s -w "`nHTTP %{http_code}`n" -H "Authorization: Bearer $pac" -H "Content-Type: application/json" --data-binary "@$env:TEMP\schedule.json" "http://localhost:8080/api/v1/appointments"

Write-Output "---- MINE ----"
curl.exe -s -H "Authorization: Bearer $pac" "http://localhost:8080/api/v1/appointments/mine"
Write-Output ""

Set-Content -Path "$env:TEMP\short.json" -Value '{"justification":"corta"}' -Encoding ascii
Set-Content -Path "$env:TEMP\ok.json" -Value '{"justification":"No podre asistir a la consulta programada"}' -Encoding ascii
Write-Output "---- CANCEL SHORT ON NEW ----"
curl.exe -s -w "`nHTTP %{http_code}`n" -H "Authorization: Bearer $pac" -H "Content-Type: application/json" --data-binary "@$env:TEMP\short.json" "http://localhost:8080/api/v1/appointments/8/cancel"
Write-Output "---- CANCEL OLD ----"
curl.exe -s -w "`nHTTP %{http_code}`n" -H "Authorization: Bearer $pac" -H "Content-Type: application/json" --data-binary "@$env:TEMP\ok.json" "http://localhost:8080/api/v1/appointments/1/cancel"
Write-Output "---- DOCTOR CANNOT CANCEL ----"
curl.exe -s -w "`nHTTP %{http_code}`n" -H "Authorization: Bearer $med" -H "Content-Type: application/json" --data-binary "@$env:TEMP\ok.json" "http://localhost:8080/api/v1/appointments/8/cancel"
Write-Output "---- PATIENT CANNOT ADMIN ----"
curl.exe -s -w "`nHTTP %{http_code}`n" -H "Authorization: Bearer $pac" "http://localhost:8080/api/v1/admin/doctors/1/scheduling-config"
Write-Output "---- CANCEL VALID ----"
curl.exe -s -w "`nHTTP %{http_code}`n" -H "Authorization: Bearer $pac" -H "Content-Type: application/json" --data-binary "@$env:TEMP\ok.json" "http://localhost:8080/api/v1/appointments/8/cancel"
Write-Output "---- SLOT FREED ----"
curl.exe -s -H "Authorization: Bearer $pac" "http://localhost:8080/api/v1/doctors/1/slots?date=2026-12-05"
Write-Output ""
