# Serveur local de secours pour PLASMODE, quand Node.js n'est pas installé (Windows seul suffit).
# Lancé par Jouer.bat. Sert le dossier du jeu sur 127.0.0.1 et s'arrête seul 45 s après la fermeture du jeu.
param([int]$Port = 47821)
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$types = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.json' = 'application/json';
  '.webmanifest' = 'application/manifest+json'; '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.svg' = 'image/svg+xml'; '.ico' = 'image/x-icon' }
$l = [System.Net.HttpListener]::new()
$l.Prefixes.Add("http://127.0.0.1:$Port/")
try { $l.Start() } catch { exit 0 }   # port déjà pris : le jeu tourne déjà
$last = $null
while ($l.IsListening) {
  $task = $l.GetContextAsync()
  while (-not $task.AsyncWaitHandle.WaitOne(2000)) {
    if ($last -and ((Get-Date) - $last).TotalSeconds -gt 45) { $l.Stop(); exit 0 }
  }
  $ctx = $task.GetAwaiter().GetResult()
  $res = $ctx.Response
  try {
    $p = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath)
    if ($p -eq '/__alive') { $last = Get-Date; $res.StatusCode = 204; continue }
    if ($ctx.Request.HttpMethod -eq 'POST' -and $p -eq '/__capture') {
      $dir = Join-Path $root 'captures'; New-Item -ItemType Directory -Force $dir | Out-Null
      $name = 'plasmode-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.png'
      $fs = [IO.File]::Create((Join-Path $dir $name)); $ctx.Request.InputStream.CopyTo($fs); $fs.Close()
      $b = [Text.Encoding]::UTF8.GetBytes($name); $res.OutputStream.Write($b, 0, $b.Length); continue
    }
    if ($p -eq '/') { $p = '/index.html' }
    $file = [IO.Path]::GetFullPath((Join-Path $root $p.TrimStart('/')))
    if (-not $file.StartsWith($root) -or -not (Test-Path -LiteralPath $file -PathType Leaf)) { $res.StatusCode = 404; continue }
    $bytes = [IO.File]::ReadAllBytes($file)
    $ext = [IO.Path]::GetExtension($file).ToLower()
    $res.ContentType = if ($types.ContainsKey($ext)) { $types[$ext] } else { 'application/octet-stream' }
    $res.Headers.Add('Cache-Control', 'no-store')
    $res.ContentLength64 = $bytes.Length
    $res.OutputStream.Write($bytes, 0, $bytes.Length)
  } catch { } finally { try { $res.Close() } catch { } }
}
