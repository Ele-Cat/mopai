$ErrorActionPreference = 'Stop'
# Use Windows DPAPI and stdin so signing secrets never appear in logs or CLI arguments.
$dir = Join-Path $HOME '.tauri\mopai'
$config = Get-Content -Raw -Encoding utf8 "$PSScriptRoot\..\src-tauri\tauri.conf.json" | ConvertFrom-Json
if ($config.plugins.updater.pubkey -cne (Get-Content -Raw "$dir\updater.key.pub").Trim()) {
  throw 'The signing key does not match the public key shipped by this checkout.'
}
$repo = 'Ele-Cat/mopai'
gh auth status --hostname github.com *> $null
if ($LASTEXITCODE) { throw 'Please authenticate with gh auth login first.' }
$names = gh secret list --repo $repo --app actions --json name --jq '.[].name'
if ($LASTEXITCODE) { throw 'Cannot list repository secrets.' }
if ($names -contains 'TAURI_SIGNING_PRIVATE_KEY' -or $names -contains 'TAURI_SIGNING_PRIVATE_KEY_PASSWORD') {
  throw 'A signing secret already exists. Refusing to overwrite it.'
}
# Write exact bytes: a PowerShell pipeline can append CRLF to the password.
function Set-SigningSecret([string]$name, [string]$value) {
  if (!$value) { throw "Empty signing value: $name" }
  $start = [System.Diagnostics.ProcessStartInfo]::new()
  $start.FileName = (Get-Command gh.exe -CommandType Application).Source
  $start.Arguments = "secret set $name --repo $repo --app actions"
  $start.UseShellExecute = $false
  $start.RedirectStandardInput = $true
  $proc = [System.Diagnostics.Process]::Start($start)
  try {
    $proc.StandardInput.Write($value)
    $proc.StandardInput.Close()
    $proc.WaitForExit()
    if ($proc.ExitCode) { throw "Could not upload $name. Check the repository secrets before retrying." }
  } finally { $proc.Dispose() }
}
$pass = Get-Content "$dir\password.dpapi" | ConvertTo-SecureString
try {
  $credential = [PSCredential]::new('signer', $pass)
  Set-SigningSecret 'TAURI_SIGNING_PRIVATE_KEY' (Get-Content -Raw "$dir\updater.key").Trim()
  Set-SigningSecret 'TAURI_SIGNING_PRIVATE_KEY_PASSWORD' $credential.GetNetworkCredential().Password
} finally { $pass.Dispose() }
