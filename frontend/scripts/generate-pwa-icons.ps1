$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing
$directory = Join-Path $PSScriptRoot "../public/icons"
[System.IO.Directory]::CreateDirectory($directory) | Out-Null
$master = [System.Drawing.Bitmap]::new(1024, 1024)
$graphics = [System.Drawing.Graphics]::FromImage($master)
try {
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.ScaleTransform(2, 2)
    $graphics.Clear([System.Drawing.ColorTranslator]::FromHtml("#3e6252"))
    $pen = [System.Drawing.Pen]::new([System.Drawing.Color]::White, 34)
    $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
    $brush = [System.Drawing.SolidBrush]::new([System.Drawing.ColorTranslator]::FromHtml("#a5c3ae"))
    try {
        $points = [System.Drawing.Point[]]@([System.Drawing.Point]::new(185, 155), [System.Drawing.Point]::new(185, 350), [System.Drawing.Point]::new(330, 350))
        $graphics.DrawLines($pen, $points)
        $graphics.FillEllipse($brush, 317, 146, 36, 36)
    } finally {
        $pen.Dispose()
        $brush.Dispose()
    }
} finally {
    $graphics.Dispose()
}
try {
    foreach ($icon in @(@{ Size = 180; Name = "apple-touch-icon.png" }, @{ Size = 192; Name = "lifeos-192.png" }, @{ Size = 512; Name = "lifeos-512.png" })) {
        $bitmap = [System.Drawing.Bitmap]::new($icon.Size, $icon.Size)
        $resize = [System.Drawing.Graphics]::FromImage($bitmap)
        try {
            $resize.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
            $resize.DrawImage($master, 0, 0, $icon.Size, $icon.Size)
            $bitmap.Save((Join-Path $directory $icon.Name), [System.Drawing.Imaging.ImageFormat]::Png)
        } finally {
            $resize.Dispose()
            $bitmap.Dispose()
        }
    }
} finally {
    $master.Dispose()
}
