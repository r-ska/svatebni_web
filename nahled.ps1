# Local preview of the wedding page. Prefer nahled.bat / nahled.py.
$ErrorActionPreference = "Stop"
$Root = (Resolve-Path (Split-Path -Parent $MyInvocation.MyCommand.Path)).Path
if (-not $Root.EndsWith("\")) { $Root = $Root + "\" }

function Start-Listener {
  for ($port = 5500; $port -le 5515; $port++) {
    foreach ($hostName in @("127.0.0.1", "localhost")) {
      $listener = New-Object System.Net.HttpListener
      $prefix = "http://${hostName}:$port/"
      $listener.Prefixes.Add($prefix)
      try {
        $listener.Start()
        return @{ Listener = $listener; Prefix = $prefix }
      } catch {
        $listener.Close()
      }
    }
  }
  return $null
}

$mime = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "text/javascript; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".webp" = "image/webp"
  ".ico"  = "image/x-icon"
  ".txt"  = "text/plain; charset=utf-8"
}

$started = Start-Listener
if (-not $started) {
  Write-Host "Local server could not start."
  Write-Host "Install Python from https://www.python.org/ and run nahled.bat again."
  exit 1
}

$listener = $started.Listener
$prefix = $started.Prefix
Write-Host "Nahled: $prefix"
Write-Host "Stop: Ctrl+C"
if ($env:NAHLED_OPEN -ne "0") {
  Start-Process $prefix | Out-Null
}

try {
  while ($listener.IsListening) {
    try {
      $ctx = $listener.GetContext()
    } catch {
      break
    }
    try {
      $raw = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath)
      if ([string]::IsNullOrWhiteSpace($raw) -or $raw -eq "/") { $raw = "/index.html" }
      $rel = $raw.TrimStart("/") -replace "/", [IO.Path]::DirectorySeparatorChar
      $full = [IO.Path]::GetFullPath((Join-Path $Root $rel))
      if (-not $full.StartsWith($Root, [StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -LiteralPath $full -PathType Leaf)) {
        $ctx.Response.StatusCode = 404
        $msg = [Text.Encoding]::UTF8.GetBytes("Nenalezeno")
        $ctx.Response.OutputStream.Write($msg, 0, $msg.Length)
        $ctx.Response.Close()
        continue
      }
      $ext = [IO.Path]::GetExtension($full).ToLowerInvariant()
      $ctx.Response.ContentType = $(if ($mime.ContainsKey($ext)) { $mime[$ext] } else { "application/octet-stream" })
      $ctx.Response.Headers["Cache-Control"] = "no-store"
      $bytes = [IO.File]::ReadAllBytes($full)
      $ctx.Response.ContentLength64 = $bytes.LongLength
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
      $ctx.Response.Close()
    } catch {
      try { $ctx.Response.Abort() } catch {}
    }
  }
} finally {
  if ($listener.IsListening) { $listener.Stop() }
  $listener.Close()
}
