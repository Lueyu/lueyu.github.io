$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$zip = Join-Path $root "fc-code.zip"
if (Test-Path $zip) { Remove-Item -Force $zip }
$sharedPresets = Join-Path $root "shared\presets.json"
$fcPresets = Join-Path $root "fc\presets.json"
if (Test-Path $sharedPresets) {
  Copy-Item -Force $sharedPresets $fcPresets
}
$sources = @("index.js")
if (Test-Path (Join-Path $root "fc\lib")) {
  $sources += "lib"
}
if (Test-Path $fcPresets) {
  $sources += "presets.json"
}
if (Test-Path (Join-Path $root "fc\public-repo-digests.json")) {
  $sources += "public-repo-digests.json"
}
# fc/snapshot 不纳入打包：快照内是 AIDR 第三方仓库代码与 lueyu-* 个人笔记等私有材料，
# 而 fc-code.zip 会部署到对公网开放的云函数——Git 忽略不等于不对外提供。
# 仅打包白名单公开摘要文件 public-repo-digests.json（公开仓库 README + ARCHITECTURE 索引），零私有泄漏。
tar -caf $zip -C (Join-Path $root "fc") @sources
Write-Output "packed: $zip"
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [System.IO.Compression.ZipFile]::OpenRead($zip)
$archive.Entries | ForEach-Object { Write-Output "entry: [$($_.FullName)]" }
$archive.Dispose()
Get-Item $zip | Select-Object Name, Length
