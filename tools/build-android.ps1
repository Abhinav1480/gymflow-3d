[CmdletBinding()]
param(
    [string] $Architectures = 'arm64-v8a',
    [string] $OutputName = 'GYMFLOW-3D',
    [switch] $Bundle
)
$ErrorActionPreference = 'Stop'
if (-not $env:JAVA_HOME -or -not $env:ANDROID_HOME) {
    throw 'Set JAVA_HOME to JDK 17 and ANDROID_HOME to the Android SDK.'
}
$project = Split-Path $PSScriptRoot -Parent
$android = Join-Path $project 'mobile/android'
$destination = Join-Path $project 'releases'
$task = if ($Bundle) { ':app:bundleRelease' } else { ':app:assembleRelease' }
$extension = if ($Bundle) { 'aab' } else { 'apk' }
$source = if ($Bundle) { 'app/build/outputs/bundle/release/app-release.aab' } else { 'app/build/outputs/apk/release/app-release.apk' }
$previousEnvironment = @{}
$variables = 'NODE_ENV','GYMFLOW_KEYSTORE','GYMFLOW_KEY_ALIAS','GYMFLOW_KEY_PASSWORD','GYMFLOW_STORE_PASSWORD'
foreach ($name in $variables) { $previousEnvironment[$name] = [Environment]::GetEnvironmentVariable($name,'Process') }

if ($OutputName -notmatch '^[a-zA-Z0-9_.-]+$') { throw 'Use a simple artifact filename.' }
if ($env:APP_VARIANT -eq 'development') { throw 'Unset APP_VARIANT before building the release application.' }
& {
    Push-Location (Join-Path $project 'mobile')
    try {
        $appGradle = Join-Path $android 'app/build.gradle'
        $prebuildOptions = @('--platform','android','--no-install')
        if ((Test-Path $appGradle) -and (Select-String -LiteralPath $appGradle -Pattern 'applicationId\s+["'']app\.gymflow\.training\.dev["'']' -Quiet)) {
            $prebuildOptions += '--clean'
        }
        & .\node_modules\.bin\expo.cmd prebuild @prebuildOptions
        if ($LASTEXITCODE) { throw 'Android project generation failed.' }
    } finally { Pop-Location }
}

Push-Location $android
try {
    $env:NODE_ENV = 'production'
    if (-not $env:GYMFLOW_KEYSTORE) {
        $folder = Join-Path $env:LOCALAPPDATA 'GymFlow3D/signing'
        $certificate = Join-Path $folder 'preview.p12'
        $protectedPassword = Join-Path $folder 'preview.dpapi'
        if (!(Test-Path -LiteralPath $protectedPassword) -or !(Test-Path -LiteralPath $certificate)) {
            throw 'The original GymFlow key and its Windows DPAPI password are required for an install-over update.'
        }
        $secure = Get-Content -Raw -LiteralPath $protectedPassword
        $secure = ConvertTo-SecureString $secure.Trim()
        $credential = [PSCredential]::new('gymflow', $secure)
        $env:GYMFLOW_STORE_PASSWORD = $credential.GetNetworkCredential().Password
        $env:GYMFLOW_KEY_PASSWORD = $env:GYMFLOW_STORE_PASSWORD
        $env:GYMFLOW_KEY_ALIAS = 'gymflow-preview'
        $env:GYMFLOW_KEYSTORE = $certificate
    } elseif (-not $env:GYMFLOW_KEY_ALIAS -or -not $env:GYMFLOW_KEY_PASSWORD -or -not $env:GYMFLOW_STORE_PASSWORD) {
        throw 'Set GYMFLOW_KEY_ALIAS, GYMFLOW_STORE_PASSWORD and GYMFLOW_KEY_PASSWORD for your signing key.'
    }
    $expected = '61F265AF6EEFBafC524936ACB53A4C5791EE717C0BD949B4D76D576B5A7B4A32'
    $listed = & (Join-Path $env:JAVA_HOME 'bin/keytool.exe') '-J-Duser.language=en' -list -v -keystore $env:GYMFLOW_KEYSTORE -alias $env:GYMFLOW_KEY_ALIAS -storepass:env GYMFLOW_STORE_PASSWORD
    $fingerprint = $listed | Select-String 'SHA256:\s*([0-9A-F:]{95})' | Select-Object -First 1
    if ($LASTEXITCODE -ne 0 -or !$fingerprint -or $fingerprint.Matches[0].Groups[1].Value.Replace(':','') -ine $expected) {
        throw 'Android certificate differs from the original GYMFLOW app. Release stopped.'
    }
    # Expo SDK 54 omits the channel and native source bytes from the incremental task inputs.
    & .\gradlew.bat ':app:createReleaseUpdatesResources' --rerun ':app:createBundleReleaseJsAndAssets' --rerun $task "-PreactNativeArchitectures=$Architectures" '-PnewArchEnabled=false' --max-workers=3 --console=plain
    if ($LASTEXITCODE) { throw 'Android build failed.' }
    [void](New-Item -ItemType Directory -Force $destination)
    $output = Join-Path $destination "$OutputName.$extension"
    Copy-Item -LiteralPath $source -Destination $output -Force
    $hash = (Get-FileHash -Algorithm SHA256 -LiteralPath $output).Hash.ToLowerInvariant()
    "$hash  $OutputName.$extension" | Set-Content -Encoding ascii -LiteralPath "$output.sha256"
    Write-Output $output
} finally {
    Pop-Location
    foreach ($name in $variables) { [Environment]::SetEnvironmentVariable($name,$previousEnvironment[$name],'Process') }
}


