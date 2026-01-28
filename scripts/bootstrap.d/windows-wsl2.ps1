# ProxGuard Bootstrap: Windows (WSL2) Helper
# Run this as Administrator in PowerShell

Write-Host "[ProxGuard] Windows Setup Helper" -ForegroundColor Cyan

# 1. Check WSL
$wslStatus = Get-WindowsOptionalFeature -Online -FeatureName Microsoft-Windows-Subsystem-Linux
if ($wslStatus.State -ne "Enabled") {
    Write-Host "WSL is not enabled. Enabling..."
    Enable-WindowsOptionalFeature -Online -FeatureName Microsoft-Windows-Subsystem-Linux -AppNoRestart
    Write-Host "Please restart your computer and run this script again." -ForegroundColor Yellow
    exit
}

# 2. Check Docker Desktop
if (-not (Get-Command "docker" -ErrorAction SilentlyContinue)) {
    Write-Host "Docker Desktop not found."
    Write-Host "Please install Docker Desktop for Windows: https://docs.docker.com/desktop/install/windows-install/"
    exit
}

Write-Host "Prerequisites look good!" -ForegroundColor Green
Write-Host "To Start ProxGuard Agent:"
Write-Host "1. Open WSL Terminal (e.g. Ubuntu)"
Write-Host "2. Run: curl -O https://your-server/init.sh && sudo bash init.sh"
Write-Host ""
Write-Host "Note: Ensure Docker Desktop integration is enabled for your WSL distro."
