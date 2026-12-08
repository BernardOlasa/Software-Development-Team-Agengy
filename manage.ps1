#Requires -Version 7.0
[CmdletBinding()]
param(
    [ValidateSet('Verify', 'Install', 'Recover')]
    [string] $Action = 'Verify',
    [string] $AgentsDirectory,
    [string] $StateDirectory,
    [string] $CacheDirectory,
    [string] $PreviousCatalog,
    [string] $CodexCommand = 'codex'
)

$ErrorActionPreference = 'Stop'
$codexRoot = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path ([Environment]::GetFolderPath('UserProfile')) '.codex' }
if (!$AgentsDirectory) { $AgentsDirectory = Join-Path $codexRoot 'agents' }
if (!$StateDirectory) { $StateDirectory = Join-Path $codexRoot 'product-factory-installer' }
$pluginName = 'product-factory'
$catalogName = 'Software-Development-Team-Agengy'
$pluginId = "$pluginName@$catalogName"
$catalogFile = '.agents/plugins/marketplace.json'
$manifestFile = '.codex-plugin/plugin.json'
$profilesFolder = 'skills/lead-delivery/specialists'
if (!$CacheDirectory) { $CacheDirectory = Join-Path $codexRoot "plugins/cache/$catalogName/$pluginName" }

function ConvertTo-NormalPath([string] $Path) {
    if (!$Path) { return }
    if ($IsWindows -and $Path.StartsWith('\\?\UNC\', [StringComparison]::OrdinalIgnoreCase)) {
        $Path = '\\' + $Path.Substring(8)
    } elseif ($IsWindows -and $Path.StartsWith('\\?\')) {
        $Path = $Path.Substring(4)
    }
    [IO.Path]::TrimEndingDirectorySeparator([IO.Path]::GetFullPath($Path))
}

$AgentsDirectory = ConvertTo-NormalPath $AgentsDirectory
$StateDirectory = ConvertTo-NormalPath $StateDirectory
$CacheDirectory = ConvertTo-NormalPath $CacheDirectory
$journalFile = Join-Path $StateDirectory 'operation.json'

function Read-Json([string] $Path) {
    Get-Content -LiteralPath $Path -Raw | ConvertFrom-Json -AsHashtable
}

function Write-Json([string] $Path, $Value) {
    $temporary = "$Path.tmp"
    [IO.File]::WriteAllText($temporary, ($Value | ConvertTo-Json -Depth 20))
    [IO.File]::Move($temporary, $Path, $true)
}

function Invoke-Codex {
    $response = & $CodexCommand @args
    if ($LASTEXITCODE -ne 0) { throw "Codex failed (exit code $LASTEXITCODE): $($args -join ' ')" }
    $response -join "`n" | ConvertFrom-Json -AsHashtable
}

function Read-Catalog([string] $Root) {
    $resolvedRoot = ConvertTo-NormalPath (Resolve-Path -LiteralPath $Root).Path
    $catalog = Read-Json (Join-Path $resolvedRoot $catalogFile)
    $entry = @($catalog.plugins)[0]
    if ($catalog.name -cne $catalogName -or @($catalog.plugins).Count -ne 1 -or
        $entry.name -cne $pluginName -or $entry.source.source -cne 'local' -or
        $entry.source.path -cne "./plugins/$pluginName") {
        throw "Product Factory catalog not recognized in $resolvedRoot."
    }
    $package = Join-Path $resolvedRoot "plugins/$pluginName"
    $manifest = Read-Json (Join-Path $package $manifestFile)
    if ($manifest.name -cne $pluginName -or $manifest.version -cnotmatch '^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$') {
        throw "Invalid manifest in $package."
    }
    @{ root = $resolvedRoot; package = $package; version = $manifest.version }
}

function Get-CatalogLink {
    $listing = Invoke-Codex plugin marketplace list --json
    ConvertTo-NormalPath ($listing.marketplaces | Where-Object name -CEQ $catalogName | Select-Object -First 1).root
}

function Get-Installation {
    $listing = Invoke-Codex plugin list --marketplace $catalogName --json
    $listing.installed | Where-Object pluginId -CEQ $pluginId | Select-Object -First 1
}

function Get-Sha256([string] $Path) {
    if (Test-Path -LiteralPath $Path -PathType Leaf) { (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash }
}

function Get-Profiles([string] $Package) {
    $list = @{}
    foreach ($item in Get-ChildItem -LiteralPath (Join-Path $Package $profilesFolder) -File -Filter 'factory_*.toml') {
        if ($item.Name -cnotmatch '^factory_[a-z0-9_]+\.toml$') { throw "Invalid profile name: $($item.Name)" }
        $list.Add($item.Name, @{ source = $item.FullName; hash = Get-Sha256 $item.FullName })
    }
    if (!$list.Count) { throw "No Product Factory profiles in $Package." }
    $list
}

function Test-Node {
    if (!(Get-Command node -ErrorAction SilentlyContinue)) { return $false }
    $nodeVersion = & node --version
    $LASTEXITCODE -eq 0 -and $nodeVersion -match '^v(\d+)\.' -and [int]$Matches[1] -ge 22
}

function Measure-Installation($Catalog, $Profiles) {
    $plugin = Get-Installation
    $missing = @()
    $different = @()
    foreach ($name in ($Profiles.Keys | Sort-Object)) {
        $hash = Get-Sha256 (Join-Path $AgentsDirectory $name)
        if (!$hash) { $missing += $name }
        elseif ($hash -ne $Profiles[$name].hash) { $different += $name }
    }
    $nodeOk = Test-Node
    $cache = Compare-Cache $Catalog $plugin.version
    @{
        expectedVersion = $Catalog.version; installedVersion = $plugin.version
        enabled = [bool]$plugin.enabled; node22 = $nodeOk; expectedProfiles = $Profiles.Count
        missing = $missing; different = $different
        activeLink = Get-CatalogLink
        cache = $cache
        consistent = $plugin.version -ceq $Catalog.version -and $plugin.enabled -and
            $nodeOk -and $cache.matches -and !$missing.Count -and !$different.Count
    }
}

function Set-CatalogLink([string] $Target) {
    $current = Get-CatalogLink
    if ($current -and $current -eq $Target) { return }
    if ($current) {
        $null = Read-Catalog $current
        $null = Invoke-Codex plugin marketplace remove $catalogName --json
    }
    if ($Target) { $null = Invoke-Codex plugin marketplace add $Target --json }
}

function Find-Cache([string] $Version) {
    if ($Version -cnotmatch '^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$') { return }
    foreach ($subfolder in @($Version, 'local')) {
        $candidate = Join-Path $CacheDirectory $subfolder
        $manifest = Join-Path $candidate $manifestFile
        if (Test-Path -LiteralPath $manifest -PathType Leaf) {
            $previous = Read-Json $manifest
            if ($previous.name -ceq $pluginName -and $previous.version -ceq $Version) { return $candidate }
        }
    }
}

function Compare-Cache($Catalog, [string] $Version) {
    $cache = Find-Cache $Version
    if (!$cache) { return @{ found = $false; matches = $false } }
    $missing = @()
    $different = @()
    foreach ($item in Get-ChildItem -LiteralPath $Catalog.package -File -Recurse -Force) {
        $relative = [IO.Path]::GetRelativePath($Catalog.package, $item.FullName)
        $hash = Get-Sha256 (Join-Path $cache $relative)
        if (!$hash) { $missing += $relative }
        elseif ($hash -cne (Get-Sha256 $item.FullName)) { $different += $relative }
    }
    @{ found = $true; matches = !$missing.Count -and !$different.Count; missing = $missing; different = $different }
}

function Find-PreviousPackage($Plugin) {
    if ($PreviousCatalog) {
        $previous = Read-Catalog $PreviousCatalog
        if ($previous.version -cne $Plugin.version) { throw 'The previous catalog does not match the installed version.' }
        return $previous.package
    }
    $cache = Find-Cache $Plugin.version
    if ($cache) { return $cache }
    throw 'Backup of the installed version is unavailable. Provide -PreviousCatalog with the extracted catalog of that version.'
}

function Copy-Atomic([string] $Source, [string] $Target, [string] $CurrentHash) {
    if (($CurrentHash -and (Get-Sha256 $Target) -cne $CurrentHash) -or
        (!$CurrentHash -and (Test-Path -LiteralPath $Target))) {
        throw "Profile changed since verification: $Target"
    }
    $temporary = "$Target.$([Guid]::NewGuid().ToString('N')).tmp"
    try {
        [IO.File]::Copy($Source, $temporary, $false)
        if ($CurrentHash) {
            [IO.File]::Move($temporary, $Target, $true)
        } else {
            [IO.File]::Move($temporary, $Target, $false)
        }
    } finally {
        if ([IO.File]::Exists($temporary)) { [IO.File]::Delete($temporary) }
    }
}

function Install-Factory($Catalog, $Profiles) {
    if (!(Test-Node)) { throw 'Node.js 22 or later was not found in PATH.' }
    if (Test-Path -LiteralPath $journalFile) {
        $previous = Read-Json $journalFile
        if ($previous.status -in @('InProgress', 'Failed', 'Recovering', 'RecoveryFailed')) {
            throw "There is a pending operation in $journalFile. Run -Action Recover."
        }
    }

    $installed = Get-Installation
    $link = Get-CatalogLink
    if ($link) { $null = Read-Catalog $link }
    if ($installed -and !$installed.enabled) { throw 'Enable Product Factory in Codex before updating through the installer.' }
    $verification = Measure-Installation $Catalog $Profiles
    if ($verification.consistent -and $link -eq $Catalog.root) { return $verification }

    $previousPackage = $null
    $previousProfiles = @{}
    if ($installed) {
        $previousPackage = Find-PreviousPackage $installed
        $previousProfiles = Get-Profiles $previousPackage
    }
    $operation = @{ id = [Guid]::NewGuid().ToString('N'); status = 'InProgress'; agentsTarget = $AgentsDirectory
        cacheTarget = $CacheDirectory
        newRoot = $Catalog.root; newVersion = $Catalog.version; previousRoot = $link
        previousVersion = $installed.version; changes = @() }
    foreach ($name in ($Profiles.Keys | Sort-Object)) {
        $target = Join-Path $AgentsDirectory $name
        $currentHash = Get-Sha256 $target
        if ($currentHash -eq $Profiles[$name].hash) { continue }
        if (($currentHash -and $currentHash -ne $previousProfiles[$name].hash) -or
            (!$currentHash -and (Test-Path -LiteralPath $target))) {
            throw "Personal or unrecognized profile preserved: $target. Make a copy and move it manually to free the name."
        }
        $operation.changes += @{ name = $name; before = $currentHash; after = $Profiles[$name].hash }
    }

    $backup = Join-Path $StateDirectory $operation.id
    $profilesBackup = Join-Path $backup 'profiles'
    $null = [IO.Directory]::CreateDirectory($profilesBackup)
    foreach ($item in $operation.changes) {
        if (!$item.before) { continue }
        $copy = Join-Path $profilesBackup $item.name
        Copy-Item -LiteralPath (Join-Path $AgentsDirectory $item.name) -Destination $copy
        if ((Get-Sha256 $copy) -ne $item.before) { throw "Profile $($item.name) changed during the backup." }
    }
    if ($previousPackage) {
        $catalogBackup = Join-Path $backup 'catalog'
        $jsonBackup = Join-Path $catalogBackup $catalogFile
        $null = [IO.Directory]::CreateDirectory((Split-Path -Parent $jsonBackup))
        Copy-Item -LiteralPath (Join-Path $Catalog.root $catalogFile) -Destination $jsonBackup
        $pluginsBackup = [IO.Directory]::CreateDirectory((Join-Path $catalogBackup 'plugins')).FullName
        Copy-Item -LiteralPath $previousPackage -Destination (Join-Path $pluginsBackup $pluginName) -Recurse -Force
        $validated = Read-Catalog $catalogBackup
        if ($validated.version -ne $operation.previousVersion) { throw 'The backup does not contain the expected previous version.' }
    }
    Write-Json $journalFile $operation
    try {
        Set-CatalogLink $Catalog.root
        $activeVersion = (Get-Installation).version
        if ($activeVersion -cne $Catalog.version -or !(Compare-Cache $Catalog $activeVersion).matches) {
            $null = Invoke-Codex plugin add $pluginId --json
        }
        if ((Get-Installation).version -cne $Catalog.version) { throw 'Codex did not report the expected version after installation.' }
        $null = [IO.Directory]::CreateDirectory($AgentsDirectory)
        foreach ($item in $operation.changes) {
            $source = $Profiles[$item.name].source
            if ((Get-Sha256 $source) -ne $item.after) { throw "Source profile changed: $source" }
            Copy-Atomic $source (Join-Path $AgentsDirectory $item.name) $item.before
        }
        $result = Measure-Installation $Catalog $Profiles
        if (!$result.consistent) { throw 'The final verification found a partial installation.' }
        $operation.status = 'Installed'
        Write-Json $journalFile $operation
        $result
    } catch {
        $operation.status = 'Failed'
        Write-Json $journalFile $operation
        throw "Installation interrupted. Run -Action Recover with the same directories. $($_.Exception.Message)"
    }
}

function Restore-Factory {
    $operation = Read-Json $journalFile
    if ($operation.id -cnotmatch '^[a-f0-9]{32}$' -or $operation.agentsTarget -ne $AgentsDirectory -or
        $operation.cacheTarget -ne $CacheDirectory -or
        $operation.status -notin @('InProgress', 'Failed', 'Installed', 'Recovering', 'RecoveryFailed')) {
        throw 'The journal does not describe a recoverable operation in these directories.'
    }
    $backup = Join-Path $StateDirectory $operation.id
    $catalogBackup = Join-Path $backup 'catalog'
    if ($operation.previousVersion) {
        $previous = Read-Catalog $catalogBackup
        if ($previous.version -ne $operation.previousVersion) { throw 'The previous version backup does not match.' }
    }
    $link = Get-CatalogLink
    $current = Get-Installation
    if (($link -and $link -notin @($operation.previousRoot, $operation.newRoot, $catalogBackup)) -or
        ($current -and $current.version -notin @($operation.previousVersion, $operation.newVersion))) {
        throw 'Product Factory changed after the operation. Recovery will not replace another installation.'
    }
    foreach ($item in $operation.changes) {
        if ($item.name -cnotmatch '^factory_[a-z0-9_]+\.toml$') { throw 'Invalid name in the recovery journal.' }
        $target = Join-Path $AgentsDirectory $item.name
        $hash = Get-Sha256 $target
        if (($hash -and $hash -notin @($item.before, $item.after)) -or (!$hash -and (Test-Path -LiteralPath $target))) {
            throw "Profile edited after the update and preserved: $target. Move it out of the agents folder before retrying."
        }
        if ($item.before -and (Get-Sha256 (Join-Path $backup "profiles/$($item.name)")) -ne $item.before) {
            throw "Backup of profile $($item.name) does not match."
        }
    }

    $operation.status = 'Recovering'
    Write-Json $journalFile $operation
    try {
        if ($operation.previousVersion) {
            Set-CatalogLink $catalogBackup
            $activeVersion = (Get-Installation).version
            if ($activeVersion -cne $operation.previousVersion -or !(Compare-Cache $previous $activeVersion).matches) {
                $null = Invoke-Codex plugin add $pluginId --json
            }
            if ((Get-Installation).version -cne $operation.previousVersion -or !(Compare-Cache $previous $operation.previousVersion).matches) {
                throw 'Codex did not return to the previous version package.'
            }
        } else {
            if ($current) { $null = Invoke-Codex plugin remove $pluginId --json }
            Set-CatalogLink $operation.previousRoot
            if (Get-Installation) { throw 'The new installation still appears in Codex.' }
        }
        foreach ($item in $operation.changes) {
            $target = Join-Path $AgentsDirectory $item.name
            $hash = Get-Sha256 $target
            if ($hash -eq $item.before) { continue }
            if ($hash -and $hash -ne $item.after) { throw "Profile changed during recovery: $target" }
            if ($item.before) { Copy-Atomic (Join-Path $backup "profiles/$($item.name)") $target $hash }
            else { Remove-Item -LiteralPath $target }
        }
        $operation.status = 'Recovered'
        Write-Json $journalFile $operation
        @{ status = $operation.status; restoredVersion = $operation.previousVersion; activeLink = Get-CatalogLink }
    } catch {
        $operation.status = 'RecoveryFailed'
        Write-Json $journalFile $operation
        throw "Recovery interrupted. The backup remains in $backup. $($_.Exception.Message)"
    }
}

try {
    if ($Action -eq 'Verify') {
        $catalog = Read-Catalog $PSScriptRoot
        $result = Measure-Installation $catalog (Get-Profiles $catalog.package)
        $result | ConvertTo-Json -Depth 5
        if (!$result.consistent) { exit 2 }
        exit 0
    }

    $null = [IO.Directory]::CreateDirectory($StateDirectory)
    $lock = [IO.File]::Open((Join-Path $StateDirectory 'operation.lock'), 'OpenOrCreate', 'ReadWrite', 'None')
    try {
        if ($Action -eq 'Recover') { Restore-Factory | ConvertTo-Json -Depth 5 }
        else {
            $catalog = Read-Catalog $PSScriptRoot
            Install-Factory $catalog (Get-Profiles $catalog.package) | ConvertTo-Json -Depth 5
        }
    } finally {
        $lock.Dispose()
    }
} catch {
    [Console]::Error.WriteLine($_.Exception.Message)
    exit 1
}
