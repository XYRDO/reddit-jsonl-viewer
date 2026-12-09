$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $PSScriptRoot
$DistDir = Join-Path $RootDir "dist"
$CscPath = Get-ChildItem "C:\Windows\Microsoft.NET\Framework64\v4*" | Sort-Object Name -Descending | Select-Object -First 1 | ForEach-Object { Join-Path $_.FullName "csc.exe" }

if (-not (Test-Path $CscPath)) {
    throw "Could not find .NET Framework csc.exe compiler."
}

New-Item -ItemType Directory -Force -Path $DistDir | Out-Null

$AppExe = Join-Path $DistDir "RedditJsonlViewer.exe"
$SetupExe = Join-Path $DistDir "RedditJsonlViewer-Setup.exe"

Write-Host "Building RedditJsonlViewer.exe..."
Push-Location $RootDir
try {
    & $CscPath /nologo /target:winexe /optimize+ /debug- `
        /out:$AppExe `
        /resource:index.html,index.html `
        /resource:style.css,style.css `
        /resource:app.js,app.js `
        /resource:studio.js,studio.js `
        installer\App.cs
    if ($LASTEXITCODE -ne 0) { throw "Failed to compile RedditJsonlViewer.exe" }

    Write-Host "Building RedditJsonlViewer-Setup.exe..."
    & $CscPath /nologo /target:winexe /optimize+ /debug- `
        /out:$SetupExe `
        /resource:$AppExe,RedditJsonlViewer.exe `
        /resource:README.md,README.md `
        installer\Installer.cs
    if ($LASTEXITCODE -ne 0) { throw "Failed to compile RedditJsonlViewer-Setup.exe" }
}
finally {
    Pop-Location
}

Write-Host "Built successfully:"
Get-Item $AppExe, $SetupExe | Select-Object Name, Length
