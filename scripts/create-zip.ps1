Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$root = (Get-Location).Path
$zipName = "givelaurels-fullstack-updated.zip"
$zipPath = Join-Path $root $zipName

if (Test-Path $zipPath) {
    Remove-Item -Force $zipPath
}

$archive = [System.IO.Compression.ZipFile]::Open($zipPath, [System.IO.Compression.ZipArchiveMode]::Create)
$excludeDirs = @('node_modules', '.git', 'build', '.expo', 'dist')

$files = Get-ChildItem -Path $root -Recurse -File | Where-Object {
    $item = $_
    $skip = $false
    foreach ($d in $excludeDirs) {
        if ($item.FullName -match "[\\/]$d([\\/]|$)") {
            $skip = $true
            break
        }
    }
    if ($item.Extension -eq '.zip') { $skip = $true }
    -not $skip
}

foreach ($f in $files) {
    $rel = $f.FullName.Substring($root.Length + 1).Replace('\', '/')
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $f.FullName, $rel, [System.IO.Compression.CompressionLevel]::Optimal)
}

$archive.Dispose()
$zipInfo = Get-Item $zipPath
Write-Host "Successfully created: $($zipInfo.FullName)"
Write-Host "File count: $($files.Count) files"
Write-Host "Archive size: $([math]::Round($zipInfo.Length / 1MB, 2)) MB"
