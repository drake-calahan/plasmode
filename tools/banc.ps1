# Banc d'essai sur la vraie carte graphique (Windows) : sert le jeu, ouvre Chrome sans fenêtre, joue un script, range tout.
#   powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\fumee.mjs
#   options : -Page v2.html  -Requete "mute&touch"  -Largeur 823 -Hauteur 707  -Port 47831 -Cdp 9343
# Le script (voir tools/cdp.mjs) exporte default async (api) => {...} ; api.shot(nom) range une capture dans shots/.
param(
  [Parameter(Mandatory = $true)][string]$Script,
  [string]$Page = "",
  [string]$Requete = "mute",
  [int]$Port = 47831,
  [int]$Cdp = 9343,
  [int]$Largeur = 1280,
  [int]$Hauteur = 720,
  [int]$Attente = 5,
  [string]$Chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
)
$racine = Split-Path -Parent $PSScriptRoot
Set-Location $racine
$profil = Join-Path $racine ".profil-banc"
$env:PLASMODE_PORT = "$Port"
$env:CDP_PORT = "$Cdp"
$url = "http://127.0.0.1:$Port/$Page" + "?" + $Requete
$serveur = Start-Process -FilePath node -ArgumentList "server.js" -WindowStyle Hidden -PassThru
$arguments = @("--headless=new", "--remote-debugging-port=$Cdp", "--user-data-dir=`"$profil`"", "--window-size=$Largeur,$Hauteur", "--mute-audio", "--no-first-run", "--disable-extensions", $url)
Start-Process -FilePath $Chrome -ArgumentList $arguments | Out-Null
Start-Sleep -Seconds $Attente
try {
  node tools/cdp.mjs $Script
  $code = $LASTEXITCODE
} finally {
  Get-CimInstance Win32_Process -Filter "name='chrome.exe'" | Where-Object { $_.CommandLine -like "*.profil-banc*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  if ($serveur) { Stop-Process -Id $serveur.Id -Force -ErrorAction SilentlyContinue }
}
exit $code
