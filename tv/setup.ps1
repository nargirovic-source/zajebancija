# Philips Android TV - ADB setup (Windows PowerShell)
# Installs Android platform-tools if adb is missing, connects to the TV,
# and prints the TV model and Android version. Changes nothing on the TV.
#
# Run:  powershell -ExecutionPolicy Bypass -File .\setup.ps1

$ErrorActionPreference = 'Stop'
$TvIp = '192.168.50.132'

# 1. Find adb, or install platform-tools into %LOCALAPPDATA%\Android
$adbCmd = Get-Command adb -ErrorAction SilentlyContinue
if ($adbCmd) {
    $adb = $adbCmd.Source
    Write-Host "adb already installed: $adb"
} else {
    Write-Host "adb not found - downloading Android platform-tools..."
    $dest = Join-Path $env:LOCALAPPDATA 'Android'
    $zip  = Join-Path $env:TEMP 'platform-tools-latest-windows.zip'
    Invoke-WebRequest 'https://dl.google.com/android/repository/platform-tools-latest-windows.zip' -OutFile $zip
    New-Item -ItemType Directory -Force -Path $dest | Out-Null
    Expand-Archive $zip -DestinationPath $dest -Force
    Remove-Item $zip
    $pt = Join-Path $dest 'platform-tools'
    $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
    if ($userPath -notlike "*$pt*") {
        [Environment]::SetEnvironmentVariable('Path', "$userPath;$pt", 'User')
        Write-Host "Added $pt to your user PATH (new terminals will see 'adb')."
    }
    $env:Path += ";$pt"
    $adb = Join-Path $pt 'adb.exe'
}
& $adb version

# 2. Connect to the TV
Write-Host ""
Write-Host "Connecting to ${TvIp}:5555 ..."
& $adb connect "${TvIp}:5555"
Write-Host ""
Write-Host ">>> Look at the TV now: accept 'Allow USB debugging?' (tick 'Always allow from this computer')."
Read-Host "Press Enter after you accepted it on the TV"

# 3. Confirm and print device info
& $adb devices -l
$s = "${TvIp}:5555"
Write-Host ""
Write-Host ("Manufacturer : " + (& $adb -s $s shell getprop ro.product.manufacturer))
Write-Host ("Model        : " + (& $adb -s $s shell getprop ro.product.model))
Write-Host ("Device       : " + (& $adb -s $s shell getprop ro.product.device))
Write-Host ("Android      : " + (& $adb -s $s shell getprop ro.build.version.release) + " (SDK " + (& $adb -s $s shell getprop ro.build.version.sdk) + ")")
Write-Host ("Build        : " + (& $adb -s $s shell getprop ro.build.display.id))
