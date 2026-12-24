# Refresh the web gallery thumbnails from the verified originals on Windows.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$art = Join-Path $PSScriptRoot artwork
$dest = Join-Path $art previews
New-Item -ItemType Directory -Force -Path $dest | Out-Null
foreach ($work in (Get-Content (Join-Path $art catalog.json) -Raw | ConvertFrom-Json)) {
    $path = Join-Path $art "$($work.id).jpg"
    if ((Get-FileHash $path).Hash -ne $work.sha256) { throw "Unexpected image $path" }
    $original = [System.Drawing.Image]::FromFile($path)
    $preview = [System.Drawing.Bitmap]::new(320,240)
    $graphics = [System.Drawing.Graphics]::FromImage($preview)
    try {
        $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $scale = [Math]::Max(320/$original.Width,240/$original.Height)
        $w = [Math]::Ceiling($scale*$original.Width)
        $h = [Math]::Ceiling($scale*$original.Height)
        $graphics.DrawImage($original,[int]((320-$w)/2),[int]((240-$h)/2),[int]$w,[int]$h)
        $preview.Save((Join-Path $dest "$($work.sha256).jpg"),[System.Drawing.Imaging.ImageFormat]::Jpeg)
    } finally {
        $graphics.Dispose()
        $preview.Dispose()
        $original.Dispose()
    }
}
