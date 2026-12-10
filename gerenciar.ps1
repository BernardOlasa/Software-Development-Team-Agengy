#Requires -Version 7.0
[CmdletBinding()]
param(
    [ValidateSet('Verificar', 'Instalar', 'Recuperar')]
    [string] $Acao = 'Verificar',
    [string] $DiretorioAgentes,
    [string] $DiretorioEstado,
    [string] $DiretorioCache,
    [string] $CatalogoAnterior,
    [string] $ComandoCodex = 'codex'
)

$ErrorActionPreference = 'Stop'
$raizCodex = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path ([Environment]::GetFolderPath('UserProfile')) '.codex' }
if (!$DiretorioAgentes) { $DiretorioAgentes = Join-Path $raizCodex 'agents' }
if (!$DiretorioEstado) { $DiretorioEstado = Join-Path $raizCodex 'fabrica-installer' }
$nomePlugin = 'fabrica-produto'
$nomeCatalogo = 'Software-Development-Team-Agengy'
$idPlugin = "$nomePlugin@$nomeCatalogo"
$arquivoCatalogo = '.agents/plugins/marketplace.json'
$arquivoManifesto = '.codex-plugin/plugin.json'
$pastaPerfis = 'skills/fabrica-conduzir/especialistas'
if (!$DiretorioCache) { $DiretorioCache = Join-Path $raizCodex "plugins/cache/$nomeCatalogo/$nomePlugin" }

function Normalizar-Caminho([string] $Caminho) {
    if (!$Caminho) { return }
    if ($IsWindows -and $Caminho.StartsWith('\\?\UNC\', [StringComparison]::OrdinalIgnoreCase)) {
        $Caminho = '\\' + $Caminho.Substring(8)
    } elseif ($IsWindows -and $Caminho.StartsWith('\\?\')) {
        $Caminho = $Caminho.Substring(4)
    }
    [IO.Path]::TrimEndingDirectorySeparator([IO.Path]::GetFullPath($Caminho))
}

$DiretorioAgentes = Normalizar-Caminho $DiretorioAgentes
$DiretorioEstado = Normalizar-Caminho $DiretorioEstado
$DiretorioCache = Normalizar-Caminho $DiretorioCache
$arquivoDiario = Join-Path $DiretorioEstado 'operacao.json'

function Ler-Json([string] $Caminho) {
    Get-Content -LiteralPath $Caminho -Raw | ConvertFrom-Json -AsHashtable
}

function Gravar-Json([string] $Caminho, $Valor) {
    $temporario = "$Caminho.tmp"
    [IO.File]::WriteAllText($temporario, ($Valor | ConvertTo-Json -Depth 20))
    [IO.File]::Move($temporario, $Caminho, $true)
}

function Rodar-Codex {
    $resposta = & $ComandoCodex @args
    if ($LASTEXITCODE -ne 0) { throw "Codex falhou (código $LASTEXITCODE): $($args -join ' ')" }
    $resposta -join "`n" | ConvertFrom-Json -AsHashtable
}

function Ler-Catalogo([string] $Raiz) {
    $raizResolvida = Normalizar-Caminho (Resolve-Path -LiteralPath $Raiz).Path
    $catalogo = Ler-Json (Join-Path $raizResolvida $arquivoCatalogo)
    $entrada = @($catalogo.plugins)[0]
    if ($catalogo.name -cne $nomeCatalogo -or @($catalogo.plugins).Count -ne 1 -or
        $entrada.name -cne $nomePlugin -or $entrada.source.source -cne 'local' -or
        $entrada.source.path -cne './plugins/fabrica-produto') {
        throw "Catálogo dedicado da Fábrica não reconhecido em $raizResolvida."
    }
    $pacote = Join-Path $raizResolvida 'plugins/fabrica-produto'
    $manifesto = Ler-Json (Join-Path $pacote $arquivoManifesto)
    if ($manifesto.name -cne $nomePlugin -or $manifesto.version -cnotmatch '^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$') {
        throw "Manifesto inválido em $pacote."
    }
    @{ raiz = $raizResolvida; pacote = $pacote; versao = $manifesto.version }
}

function Ler-Vinculo {
    $listagem = Rodar-Codex plugin marketplace list --json
    Normalizar-Caminho ($listagem.marketplaces | Where-Object name -CEQ $nomeCatalogo | Select-Object -First 1).root
}

function Ler-Instalacao {
    $listagem = Rodar-Codex plugin list --marketplace $nomeCatalogo --json
    $listagem.installed | Where-Object pluginId -CEQ $idPlugin | Select-Object -First 1
}

function Hash-Arquivo([string] $Caminho) {
    if (Test-Path -LiteralPath $Caminho -PathType Leaf) { (Get-FileHash -LiteralPath $Caminho -Algorithm SHA256).Hash }
}

function Ler-Perfis([string] $Pacote) {
    $lista = @{}
    foreach ($item in Get-ChildItem -LiteralPath (Join-Path $Pacote $pastaPerfis) -File -Filter 'fabrica_*.toml') {
        if ($item.Name -cnotmatch '^fabrica_[a-z0-9_]+\.toml$') { throw "Nome de perfil inválido: $($item.Name)" }
        $lista.Add($item.Name, @{ origem = $item.FullName; hash = Hash-Arquivo $item.FullName })
    }
    if (!$lista.Count) { throw "Nenhum perfil da Fábrica em $Pacote." }
    $lista
}

function Testar-Node {
    if (!(Get-Command node -ErrorAction SilentlyContinue)) { return $false }
    $versaoNode = & node --version
    $LASTEXITCODE -eq 0 -and $versaoNode -match '^v(\d+)\.' -and [int]$Matches[1] -ge 22
}

function Medir-Instalacao($Catalogo, $Perfis) {
    $plugin = Ler-Instalacao
    $faltantes = @()
    $diferentes = @()
    foreach ($nome in ($Perfis.Keys | Sort-Object)) {
        $hash = Hash-Arquivo (Join-Path $DiretorioAgentes $nome)
        if (!$hash) { $faltantes += $nome }
        elseif ($hash -ne $Perfis[$nome].hash) { $diferentes += $nome }
    }
    $nodeOk = Testar-Node
    $cache = Comparar-Cache $Catalogo $plugin.version
    @{
        versaoEsperada = $Catalogo.versao; versaoInstalada = $plugin.version
        habilitado = [bool]$plugin.enabled; node22 = $nodeOk; perfisEsperados = $Perfis.Count
        faltantes = $faltantes; diferentes = $diferentes
        vinculoAtivo = Ler-Vinculo
        cache = $cache
        consistente = $plugin.version -ceq $Catalogo.versao -and $plugin.enabled -and
            $nodeOk -and $cache.confere -and !$faltantes.Count -and !$diferentes.Count
    }
}

function Vincular-Catalogo([string] $Destino) {
    $atual = Ler-Vinculo
    if ($atual -and $atual -eq $Destino) { return }
    if ($atual) {
        $null = Ler-Catalogo $atual
        $null = Rodar-Codex plugin marketplace remove $nomeCatalogo --json
    }
    if ($Destino) { $null = Rodar-Codex plugin marketplace add $Destino --json }
}

function Localizar-Cache([string] $Versao) {
    if ($Versao -cnotmatch '^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$') { return }
    foreach ($subpasta in @($Versao, 'local')) {
        $candidato = Join-Path $DiretorioCache $subpasta
        $manifesto = Join-Path $candidato $arquivoManifesto
        if (Test-Path -LiteralPath $manifesto -PathType Leaf) {
            $anterior = Ler-Json $manifesto
            if ($anterior.name -ceq $nomePlugin -and $anterior.version -ceq $Versao) { return $candidato }
        }
    }
}

function Comparar-Cache($Catalogo, [string] $Versao) {
    $cache = Localizar-Cache $Versao
    if (!$cache) { return @{ localizado = $false; confere = $false } }
    $faltantes = @()
    $diferentes = @()
    foreach ($item in Get-ChildItem -LiteralPath $Catalogo.pacote -File -Recurse -Force) {
        $relativo = [IO.Path]::GetRelativePath($Catalogo.pacote, $item.FullName)
        $hash = Hash-Arquivo (Join-Path $cache $relativo)
        if (!$hash) { $faltantes += $relativo }
        elseif ($hash -cne (Hash-Arquivo $item.FullName)) { $diferentes += $relativo }
    }
    @{ localizado = $true; confere = !$faltantes.Count -and !$diferentes.Count; faltantes = $faltantes; diferentes = $diferentes }
}

function Localizar-Anterior($Plugin) {
    if ($CatalogoAnterior) {
        $anterior = Ler-Catalogo $CatalogoAnterior
        if ($anterior.versao -cne $Plugin.version) { throw 'O catálogo anterior não coincide com a versão instalada.' }
        return $anterior.pacote
    }
    $cache = Localizar-Cache $Plugin.version
    if ($cache) { return $cache }
    throw 'Backup da versão instalada indisponível. Forneça -CatalogoAnterior com o catálogo extraído dessa versão.'
}

function Copiar-Atomico([string] $Origem, [string] $Destino, [string] $HashAtual) {
    if (($HashAtual -and (Hash-Arquivo $Destino) -cne $HashAtual) -or
        (!$HashAtual -and (Test-Path -LiteralPath $Destino))) {
        throw "Perfil alterado desde a verificação: $Destino"
    }
    $temporario = "$Destino.$([Guid]::NewGuid().ToString('N')).tmp"
    try {
        [IO.File]::Copy($Origem, $temporario, $false)
        if ($HashAtual) {
            [IO.File]::Move($temporario, $Destino, $true)
        } else {
            [IO.File]::Move($temporario, $Destino, $false)
        }
    } finally {
        if ([IO.File]::Exists($temporario)) { [IO.File]::Delete($temporario) }
    }
}

function Instalar($Catalogo, $Perfis) {
    if (!(Testar-Node)) { throw 'Node.js 22 ou superior não encontrado no PATH.' }
    if (Test-Path -LiteralPath $arquivoDiario) {
        $anterior = Ler-Json $arquivoDiario
        if ($anterior.situacao -in @('EmCurso', 'Falha', 'Recuperando', 'FalhaRecuperacao')) {
            throw "Existe uma operação pendente em $arquivoDiario. Execute -Acao Recuperar."
        }
    }

    $instalado = Ler-Instalacao
    $vinculo = Ler-Vinculo
    if ($vinculo) { $null = Ler-Catalogo $vinculo }
    if ($instalado -and !$instalado.enabled) { throw 'Habilite a Fábrica no Codex antes de atualizar pelo instalador.' }
    $verificacao = Medir-Instalacao $Catalogo $Perfis
    if ($verificacao.consistente -and $vinculo -eq $Catalogo.raiz) { return $verificacao }

    $pacoteAnterior = $null
    $perfisAnteriores = @{}
    if ($instalado) {
        $pacoteAnterior = Localizar-Anterior $instalado
        $perfisAnteriores = Ler-Perfis $pacoteAnterior
    }
    $operacao = @{ id = [Guid]::NewGuid().ToString('N'); situacao = 'EmCurso'; destinoAgentes = $DiretorioAgentes
        destinoCache = $DiretorioCache
        raizNova = $Catalogo.raiz; versaoNova = $Catalogo.versao; raizAnterior = $vinculo
        versaoAnterior = $instalado.version; alteracoes = @() }
    foreach ($nome in ($Perfis.Keys | Sort-Object)) {
        $destino = Join-Path $DiretorioAgentes $nome
        $hashAtual = Hash-Arquivo $destino
        if ($hashAtual -eq $Perfis[$nome].hash) { continue }
        if (($hashAtual -and $hashAtual -ne $perfisAnteriores[$nome].hash) -or
            (!$hashAtual -and (Test-Path -LiteralPath $destino))) {
            throw "Perfil pessoal ou não reconhecido preservado: $destino. Faça uma cópia e mova-o manualmente para liberar o nome."
        }
        $operacao.alteracoes += @{ nome = $nome; antes = $hashAtual; depois = $Perfis[$nome].hash }
    }

    $backup = Join-Path $DiretorioEstado $operacao.id
    $backupPerfis = Join-Path $backup 'perfis'
    $null = [IO.Directory]::CreateDirectory($backupPerfis)
    foreach ($item in $operacao.alteracoes) {
        if (!$item.antes) { continue }
        $copia = Join-Path $backupPerfis $item.nome
        Copy-Item -LiteralPath (Join-Path $DiretorioAgentes $item.nome) -Destination $copia
        if ((Hash-Arquivo $copia) -ne $item.antes) { throw "O perfil $($item.nome) mudou durante o backup." }
    }
    if ($pacoteAnterior) {
        $catalogoBackup = Join-Path $backup 'catalogo'
        $jsonBackup = Join-Path $catalogoBackup $arquivoCatalogo
        $null = [IO.Directory]::CreateDirectory((Split-Path -Parent $jsonBackup))
        Copy-Item -LiteralPath (Join-Path $Catalogo.raiz $arquivoCatalogo) -Destination $jsonBackup
        $pastaBackup = [IO.Directory]::CreateDirectory((Join-Path $catalogoBackup 'plugins')).FullName
        Copy-Item -LiteralPath $pacoteAnterior -Destination (Join-Path $pastaBackup $nomePlugin) -Recurse -Force
        $validado = Ler-Catalogo $catalogoBackup
        if ($validado.versao -ne $operacao.versaoAnterior) { throw 'O backup não contém a versão anterior esperada.' }
    }
    Gravar-Json $arquivoDiario $operacao
    try {
        Vincular-Catalogo $Catalogo.raiz
        $versaoAtiva = (Ler-Instalacao).version
        if ($versaoAtiva -cne $Catalogo.versao -or !(Comparar-Cache $Catalogo $versaoAtiva).confere) {
            $null = Rodar-Codex plugin add $idPlugin --json
        }
        if ((Ler-Instalacao).version -cne $Catalogo.versao) { throw 'O Codex não reportou a versão esperada após a instalação.' }
        $null = [IO.Directory]::CreateDirectory($DiretorioAgentes)
        foreach ($item in $operacao.alteracoes) {
            $origem = $Perfis[$item.nome].origem
            if ((Hash-Arquivo $origem) -ne $item.depois) { throw "Perfil de origem mudou: $origem" }
            Copiar-Atomico $origem (Join-Path $DiretorioAgentes $item.nome) $item.antes
        }
        $resultado = Medir-Instalacao $Catalogo $Perfis
        if (!$resultado.consistente) { throw 'A verificação final encontrou uma instalação parcial.' }
        $operacao.situacao = 'Instalado'
        Gravar-Json $arquivoDiario $operacao
        $resultado
    } catch {
        $operacao.situacao = 'Falha'
        Gravar-Json $arquivoDiario $operacao
        throw "Instalação interrompida. Execute -Acao Recuperar com os mesmos diretórios. $($_.Exception.Message)"
    }
}

function Recuperar {
    $operacao = Ler-Json $arquivoDiario
    if ($operacao.id -cnotmatch '^[a-f0-9]{32}$' -or $operacao.destinoAgentes -ne $DiretorioAgentes -or
        $operacao.destinoCache -ne $DiretorioCache -or
        $operacao.situacao -notin @('EmCurso', 'Falha', 'Instalado', 'Recuperando', 'FalhaRecuperacao')) {
        throw 'O diário não representa uma operação recuperável nesses diretórios.'
    }
    $backup = Join-Path $DiretorioEstado $operacao.id
    $catalogoBackup = Join-Path $backup 'catalogo'
    if ($operacao.versaoAnterior) {
        $anterior = Ler-Catalogo $catalogoBackup
        if ($anterior.versao -ne $operacao.versaoAnterior) { throw 'Backup da versão anterior não confere.' }
    }
    $vinculo = Ler-Vinculo
    $atual = Ler-Instalacao
    if (($vinculo -and $vinculo -notin @($operacao.raizAnterior, $operacao.raizNova, $catalogoBackup)) -or
        ($atual -and $atual.version -notin @($operacao.versaoAnterior, $operacao.versaoNova))) {
        throw 'A Fábrica mudou após a operação. A recuperação não vai substituir outra instalação.'
    }
    foreach ($item in $operacao.alteracoes) {
        if ($item.nome -cnotmatch '^fabrica_[a-z0-9_]+\.toml$') { throw 'Nome inválido no diário de recuperação.' }
        $destino = Join-Path $DiretorioAgentes $item.nome
        $hash = Hash-Arquivo $destino
        if (($hash -and $hash -notin @($item.antes, $item.depois)) -or (!$hash -and (Test-Path -LiteralPath $destino))) {
            throw "Perfil editado após a atualização e preservado: $destino. Mova-o para fora da pasta de agentes antes de tentar novamente."
        }
        if ($item.antes -and (Hash-Arquivo (Join-Path $backup "perfis/$($item.nome)")) -ne $item.antes) {
            throw "Backup do perfil $($item.nome) não confere."
        }
    }

    $operacao.situacao = 'Recuperando'
    Gravar-Json $arquivoDiario $operacao
    try {
        if ($operacao.versaoAnterior) {
            Vincular-Catalogo $catalogoBackup
            $versaoAtiva = (Ler-Instalacao).version
            if ($versaoAtiva -cne $operacao.versaoAnterior -or !(Comparar-Cache $anterior $versaoAtiva).confere) {
                $null = Rodar-Codex plugin add $idPlugin --json
            }
            if ((Ler-Instalacao).version -cne $operacao.versaoAnterior -or !(Comparar-Cache $anterior $operacao.versaoAnterior).confere) {
                throw 'O Codex não voltou ao pacote da versão anterior.'
            }
        } else {
            if ($atual) { $null = Rodar-Codex plugin remove $idPlugin --json }
            Vincular-Catalogo $operacao.raizAnterior
            if (Ler-Instalacao) { throw 'A instalação nova ainda aparece no Codex.' }
        }
        foreach ($item in $operacao.alteracoes) {
            $destino = Join-Path $DiretorioAgentes $item.nome
            $hash = Hash-Arquivo $destino
            if ($hash -eq $item.antes) { continue }
            if ($hash -and $hash -ne $item.depois) { throw "Perfil mudou durante a recuperação: $destino" }
            if ($item.antes) { Copiar-Atomico (Join-Path $backup "perfis/$($item.nome)") $destino $hash }
            else { Remove-Item -LiteralPath $destino }
        }
        $operacao.situacao = 'Recuperado'
        Gravar-Json $arquivoDiario $operacao
        @{ situacao = $operacao.situacao; versaoRestaurada = $operacao.versaoAnterior; vinculoAtivo = Ler-Vinculo }
    } catch {
        $operacao.situacao = 'FalhaRecuperacao'
        Gravar-Json $arquivoDiario $operacao
        throw "Recuperação interrompida. O backup permanece em $backup. $($_.Exception.Message)"
    }
}

try {
    if ($Acao -eq 'Verificar') {
        $catalogo = Ler-Catalogo $PSScriptRoot
        $resultado = Medir-Instalacao $catalogo (Ler-Perfis $catalogo.pacote)
        $resultado | ConvertTo-Json -Depth 5
        if (!$resultado.consistente) { exit 2 }
        exit 0
    }

    $null = [IO.Directory]::CreateDirectory($DiretorioEstado)
    $trava = [IO.File]::Open((Join-Path $DiretorioEstado 'operacao.lock'), 'OpenOrCreate', 'ReadWrite', 'None')
    try {
        if ($Acao -eq 'Recuperar') { Recuperar | ConvertTo-Json -Depth 5 }
        else {
            $catalogo = Ler-Catalogo $PSScriptRoot
            Instalar $catalogo (Ler-Perfis $catalogo.pacote) | ConvertTo-Json -Depth 5
        }
    } finally {
        $trava.Dispose()
    }
} catch {
    [Console]::Error.WriteLine($_.Exception.Message)
    exit 1
}
