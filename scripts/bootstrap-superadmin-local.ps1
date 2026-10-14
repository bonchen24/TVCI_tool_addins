$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
Set-StrictMode -Version Latest

function ConvertTo-CommandLineArgument {
    param([Parameter(Mandatory)][string]$Value)

    $builder = [System.Text.StringBuilder]::new()
    [void]$builder.Append('"')
    $slashes = 0
    foreach ($character in $Value.ToCharArray()) {
        if ($character -eq '\') {
            $slashes++
            continue
        }
        if ($character -eq '"') {
            [void]$builder.Append(('\' * ((2 * $slashes) + 1)))
            [void]$builder.Append('"')
        } else {
            if ($slashes -gt 0) { [void]$builder.Append(('\' * $slashes)) }
            [void]$builder.Append($character)
        }
        $slashes = 0
    }
    if ($slashes -gt 0) { [void]$builder.Append(('\' * (2 * $slashes))) }
    [void]$builder.Append('"')
    return $builder.ToString()
}

function Invoke-LocalProcess {
    param(
        [Parameter(Mandatory)][string]$FilePath,
        [Parameter(Mandatory)][string[]]$Arguments,
        [byte[]]$InputBytes,
        [int]$TimeoutMilliseconds = 120000
    )

    $startInfo = [System.Diagnostics.ProcessStartInfo]::new()
    $startInfo.FileName = $FilePath
    $startInfo.Arguments = (($Arguments | ForEach-Object { ConvertTo-CommandLineArgument -Value $_ }) -join ' ')
    $startInfo.UseShellExecute = $false
    $startInfo.CreateNoWindow = $true
    $startInfo.RedirectStandardInput = $true
    $startInfo.RedirectStandardOutput = $true
    $startInfo.RedirectStandardError = $true

    $process = [System.Diagnostics.Process]::new()
    $process.StartInfo = $startInfo
    try {
        if (-not $process.Start()) { throw 'process-start-failed' }
        $stdoutTask = $process.StandardOutput.ReadToEndAsync()
        $stderrTask = $process.StandardError.ReadToEndAsync()
        $inputFailed = $false
        try {
            if ($null -ne $InputBytes -and $InputBytes.Length -gt 0) {
                $process.StandardInput.BaseStream.Write($InputBytes, 0, $InputBytes.Length)
                $process.StandardInput.BaseStream.Flush()
            }
        } catch {
            $inputFailed = $true
        } finally {
            $process.StandardInput.Close()
        }

        if (-not $process.WaitForExit($TimeoutMilliseconds)) {
            $process.Kill()
            [void]$process.WaitForExit()
            return [pscustomobject]@{ ExitCode = -1; StdOut = ''; StdErr = '' }
        }
        $stdout = $stdoutTask.GetAwaiter().GetResult()
        $stderr = $stderrTask.GetAwaiter().GetResult()
        if ($inputFailed) { return [pscustomobject]@{ ExitCode = -2; StdOut = $stdout; StdErr = $stderr } }
        return [pscustomobject]@{ ExitCode = $process.ExitCode; StdOut = $stdout; StdErr = $stderr }
    } finally {
        $process.Dispose()
    }
}

function Invoke-Docker {
    param([Parameter(Mandatory)][string[]]$Arguments, [int]$TimeoutMilliseconds = 120000)
    return (Invoke-LocalProcess -FilePath $script:DockerPath -Arguments $Arguments -TimeoutMilliseconds $TimeoutMilliseconds)
}

function Get-SecureStringCharacters {
    param([Parameter(Mandatory)][System.Security.SecureString]$Value)

    $pointer = [IntPtr]::Zero
    $characters = $null
    try {
        $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($Value)
        $characters = [char[]]::new($Value.Length)
        for ($index = 0; $index -lt $characters.Length; $index++) {
            $unit = [Runtime.InteropServices.Marshal]::ReadInt16($pointer, $index * 2)
            $characters[$index] = [char]([int]$unit -band 0xFFFF)
        }
        return ,$characters
    } finally {
        if ($pointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
    }
}

function Convert-SecureStringToUtf8Bytes {
    param([Parameter(Mandatory)][System.Security.SecureString]$Value)

    $characters = Get-SecureStringCharacters -Value $Value
    try {
        $encoding = [System.Text.UTF8Encoding]::new($false, $true)
        $bytes = $encoding.GetBytes($characters)
        return ,$bytes
    } finally {
        if ($null -ne $characters -and $characters.Length -gt 0) {
            [Array]::Clear($characters, 0, $characters.Length)
        }
    }
}

function Test-SecureStringMatch {
    param(
        [Parameter(Mandatory)][System.Security.SecureString]$First,
        [Parameter(Mandatory)][System.Security.SecureString]$Second
    )

    $left = $null
    $right = $null
    try {
        $left = Get-SecureStringCharacters -Value $First
        $right = Get-SecureStringCharacters -Value $Second
        if ($left.Length -ne $right.Length) { return $false }
        $difference = 0
        for ($index = 0; $index -lt $left.Length; $index++) {
            $difference = $difference -bor ([int]$left[$index] -bxor [int]$right[$index])
        }
        return ($difference -eq 0)
    } finally {
        if ($null -ne $left -and $left.Length -gt 0) { [Array]::Clear($left, 0, $left.Length) }
        if ($null -ne $right -and $right.Length -gt 0) { [Array]::Clear($right, 0, $right.Length) }
    }
}

function Set-PrivateDirectoryAcl {
    param([Parameter(Mandatory)][string]$Path)

    $acl = [System.Security.AccessControl.DirectorySecurity]::new()
    $acl.SetAccessRuleProtection($true, $false)
    $currentSid = [Security.Principal.WindowsIdentity]::GetCurrent().User
    $acl.SetOwner($currentSid)
    $inheritance = [Security.AccessControl.InheritanceFlags]::ContainerInherit -bor [Security.AccessControl.InheritanceFlags]::ObjectInherit
    foreach ($sidText in @($currentSid.Value, 'S-1-5-18', 'S-1-5-32-544')) {
        $sid = [Security.Principal.SecurityIdentifier]::new($sidText)
        $rule = [Security.AccessControl.FileSystemAccessRule]::new(
            $sid,
            [Security.AccessControl.FileSystemRights]::FullControl,
            $inheritance,
            [Security.AccessControl.PropagationFlags]::None,
            [Security.AccessControl.AccessControlType]::Allow
        )
        [void]$acl.AddAccessRule($rule)
    }
    Set-Acl -LiteralPath $Path -AclObject $acl
}

$stage = 'identity'
$securePassword = $null
$secureConfirmation = $null
$secretBytes = $null
$containerBackupPath = $null
$backupToken = $null
$backupDirectory = $null
$transactionResult = $null
$scriptExitCode = 1
$script:DockerPath = $null
$desiredUsername = 'luongxuanhung'

try {
    if ($desiredUsername -notmatch '^[A-Za-z0-9_-]{3,32}$') { throw 'username-invalid' }
    if ($env:OS -ne 'Windows_NT' -or [Console]::IsInputRedirected) { throw 'interactive-windows-required' }
    $dockerCommand = Get-Command -Name 'docker.exe' -CommandType Application
    $script:DockerPath = $dockerCommand.Source

    $contextResult = Invoke-Docker -Arguments @('context', 'inspect', '--format', '{{ .Endpoints.docker.Host }}')
    if ($contextResult.ExitCode -ne 0 -or $contextResult.StdOut.Trim() -notmatch '^npipe:/{2,}\./pipe/dockerDesktopLinuxEngine$') {
        throw 'local-docker-desktop-required'
    }
    $infoResult = Invoke-Docker -Arguments @('info', '--format', '{{.OperatingSystem}}|{{.OSType}}')
    if ($infoResult.ExitCode -ne 0 -or $infoResult.StdOut.Trim() -notmatch '^Docker Desktop[^|]*\|linux$') {
        throw 'docker-desktop-engine-required'
    }

    $container = 'tvci-docmaster'
    $stateResult = Invoke-Docker -Arguments @('inspect', '--format', '{{.Name}}|{{.State.Running}}|{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}', $container)
    if ($stateResult.ExitCode -ne 0 -or $stateResult.StdOut.Trim() -ne '/tvci-docmaster|true|healthy') {
        throw 'container-state-mismatch'
    }
    $labelsResult = Invoke-Docker -Arguments @('inspect', '--format', '{{json .Config.Labels}}', $container)
    if ($labelsResult.ExitCode -ne 0) { throw 'container-labels-unavailable' }
    $labels = $labelsResult.StdOut | ConvertFrom-Json
    if ($labels.'com.docker.compose.service' -ne 'tvci-docmaster' -or [string]::IsNullOrWhiteSpace($labels.'com.docker.compose.project')) {
        throw 'container-compose-identity-mismatch'
    }

    $mountsResult = Invoke-Docker -Arguments @('inspect', '--format', '{{json .Mounts}}', $container)
    if ($mountsResult.ExitCode -ne 0) { throw 'container-mounts-unavailable' }
    $mounts = @($mountsResult.StdOut | ConvertFrom-Json)
    $dataMount = @($mounts | Where-Object { $_.Destination -eq '/app/data' })
    if ($dataMount.Count -ne 1 -or $dataMount[0].Type -ne 'volume' -or $dataMount[0].RW -ne $true -or $dataMount[0].Name -notmatch '(^|_)tvci_sqlite_data$') {
        throw 'database-volume-mismatch'
    }

    $volumeResult = Invoke-Docker -Arguments @('volume', 'inspect', '--format', '{{json .}}', [string]$dataMount[0].Name)
    if ($volumeResult.ExitCode -ne 0) { throw 'volume-inspect-failed' }
    $volume = $volumeResult.StdOut | ConvertFrom-Json
    $mountSource = ([string]$dataMount[0].Source).Replace('\', '/').TrimEnd('/')
    $volumeMountpoint = ([string]$volume.Mountpoint).Replace('\', '/').TrimEnd('/')
    if ($volume.Name -ne $dataMount[0].Name -or $volume.Driver -ne 'local' -or
        $volume.Labels.'com.docker.compose.volume' -ne 'tvci_sqlite_data' -or
        -not [string]::Equals($mountSource, $volumeMountpoint, [StringComparison]::OrdinalIgnoreCase)) {
        throw 'volume-identity-mismatch'
    }

    $portsResult = Invoke-Docker -Arguments @('inspect', '--format', '{{json .HostConfig.PortBindings}}', $container)
    if ($portsResult.ExitCode -ne 0) { throw 'port-mapping-unavailable' }
    $bindings = $portsResult.StdOut | ConvertFrom-Json
    $portBindings = @($bindings.'3000/tcp')
    $hasExpectedPort = $false
    foreach ($binding in $portBindings) {
        if ([string]$binding.HostPort -eq '2350' -and [string]$binding.HostIp -in @('', '0.0.0.0', '127.0.0.1', '::', '::1')) {
            $hasExpectedPort = $true
        }
    }
    if (-not $hasExpectedPort) { throw 'port-mapping-mismatch' }

    $stage = 'preflight'
    $preflightNode = @'
const fs=require('node:fs');const {DatabaseSync}=require('node:sqlite');const path='/app/data/tvci.db';let db=null;try{const stat=fs.lstatSync(path);if(!stat.isFile()||fs.realpathSync(path)!==path)throw new Error();db=new DatabaseSync(path,{readOnly:true});const check=db.prepare('PRAGMA quick_check').all();if(check.length!==1||check[0].quick_check!=='ok')throw new Error();db.prepare('SELECT id,username,password_hash,role,status,must_change_password,created_at,updated_at FROM users LIMIT 0').all();const admins=db.prepare("SELECT COUNT(*) AS n FROM users WHERE role='superadmin'").get().n;const named=db.prepare('SELECT 1 AS found FROM users WHERE username=? COLLATE NOCASE LIMIT 1').get('luongxuanhung');if(admins!==0||named){process.exitCode=20;}else{process.stdout.write('READY');}}catch{if(!process.exitCode)process.exitCode=30;}finally{if(db){try{db.close();}catch{process.exitCode=30;}}}
'@
    $preflightCode = $preflightNode.Replace([string][char]13, '').Replace([string][char]10, ' ')
    $preflightResult = Invoke-Docker -Arguments @('exec', $container, 'node', '-e', $preflightCode) -TimeoutMilliseconds 120000
    if ($preflightResult.ExitCode -eq 20) { throw 'precondition-not-met' }
    if ($preflightResult.ExitCode -ne 0 -or $preflightResult.StdOut -ne 'READY') { throw 'database-preflight-failed' }

    $stage = 'backup'
    $scriptDirectory = Split-Path -Parent $MyInvocation.MyCommand.Path
    $repositoryRoot = [System.IO.Directory]::GetParent($scriptDirectory).FullName.TrimEnd('\')
    if ([string]::IsNullOrWhiteSpace($env:LOCALAPPDATA)) { throw 'local-appdata-unavailable' }
    $backupRoot = [System.IO.Path]::GetFullPath((Join-Path $env:LOCALAPPDATA 'TVCI\bootstrap-backups'))
    if ([string]::Equals($backupRoot, $repositoryRoot, [StringComparison]::OrdinalIgnoreCase) -or
        $backupRoot.StartsWith($repositoryRoot + '\', [StringComparison]::OrdinalIgnoreCase)) {
        throw 'backup-location-inside-repository'
    }
    $backupName = (Get-Date).ToUniversalTime().ToString('yyyyMMdd-HHmmss-fff') + '-' + [guid]::NewGuid().ToString('N')
    $backupDirectory = Join-Path $backupRoot $backupName
    [void][System.IO.Directory]::CreateDirectory($backupDirectory)
    Set-PrivateDirectoryAcl -Path $backupDirectory
    $backupFile = Join-Path $backupDirectory 'tvci-sqlite-backup.db'

    $backupToken = [guid]::NewGuid().ToString('N')
    $containerBackupPath = '/tmp/tvci-bootstrap-' + $backupToken + '.db'
    $backupNode = @'
const fs=require('node:fs');const {createHash}=require('node:crypto');const {DatabaseSync}=require('node:sqlite');const sourcePath='/app/data/tvci.db';const token=process.argv[1];const target='/tmp/tvci-bootstrap-'+token+'.db';let source=null;let snapshot=null;const hashFile=path=>new Promise((resolve,reject)=>{const hash=createHash('sha256');const stream=fs.createReadStream(path);stream.on('data',chunk=>hash.update(chunk));stream.on('error',reject);stream.on('end',()=>resolve(hash.digest('hex')));});(async()=>{try{if(!/^[a-f0-9]{32}$/.test(token))throw new Error();const stat=fs.lstatSync(sourcePath);if(!stat.isFile()||fs.realpathSync(sourcePath)!==sourcePath||fs.existsSync(target))throw new Error();source=new DatabaseSync(sourcePath,{readOnly:true});source.exec("VACUUM INTO '"+target+"'");source.close();source=null;snapshot=new DatabaseSync(target,{readOnly:true});const integrity=snapshot.prepare('PRAGMA integrity_check').all();if(integrity.length!==1||integrity[0].integrity_check!=='ok')throw new Error();snapshot.prepare('SELECT id,username,password_hash,role,status,must_change_password,created_at,updated_at FROM users LIMIT 0').all();const admins=snapshot.prepare("SELECT COUNT(*) AS n FROM users WHERE role='superadmin'").get().n;const named=snapshot.prepare('SELECT 1 AS found FROM users WHERE username=? COLLATE NOCASE LIMIT 1').get('luongxuanhung');if(admins!==0||named){process.exitCode=20;return;}snapshot.close();snapshot=null;process.stdout.write(await hashFile(target));}catch{process.exitCode=30;}finally{if(snapshot){try{snapshot.close();}catch{process.exitCode=30;}}if(source){try{source.close();}catch{process.exitCode=30;}}}})();
'@
    $backupCode = $backupNode.Replace([string][char]13, '').Replace([string][char]10, ' ')
    $snapshotResult = Invoke-Docker -Arguments @('exec', $container, 'node', '-e', $backupCode, $backupToken) -TimeoutMilliseconds 600000
    if ($snapshotResult.ExitCode -eq 20) { throw 'precondition-changed-before-backup' }
    $containerHash = $snapshotResult.StdOut.Trim()
    if ($snapshotResult.ExitCode -ne 0 -or $containerHash -notmatch '^[a-f0-9]{64}$') { throw 'snapshot-create-or-verify-failed' }

    $copyResult = Invoke-Docker -Arguments @('cp', ($container + ':' + $containerBackupPath), $backupFile) -TimeoutMilliseconds 600000
    if ($copyResult.ExitCode -ne 0 -or -not (Test-Path -LiteralPath $backupFile -PathType Leaf)) { throw 'backup-copy-failed' }
    $hostHash = (Get-FileHash -LiteralPath $backupFile -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($hostHash -ne $containerHash) { throw 'backup-copy-verification-failed' }

    $cleanupNode = "const fs=require('node:fs');const token=process.argv[1];if(!/^[a-f0-9]{32}$/.test(token))process.exit(2);for(const suffix of ['.db','.db-wal','.db-shm','.db-journal'])fs.rmSync('/tmp/tvci-bootstrap-'+token+suffix,{force:true});if(fs.existsSync('/tmp/tvci-bootstrap-'+token+'.db'))process.exit(3);"
    $cleanupResult = Invoke-Docker -Arguments @('exec', $container, 'node', '-e', $cleanupNode, $backupToken)
    if ($cleanupResult.ExitCode -ne 0) { throw 'temporary-backup-cleanup-failed' }

    $stage = 'confirmation'
    $typedConfirmation = Read-Host -Prompt 'Type CREATE to add the initial superadmin account luongxuanhung'
    if ($typedConfirmation -cne 'CREATE') { throw 'confirmation-not-given' }
    $securePassword = Read-Host -AsSecureString -Prompt 'Enter the initial password (12 to 128 characters)'
    $secureConfirmation = Read-Host -AsSecureString -Prompt 'Re-enter the initial password'
    if ($securePassword.Length -lt 12 -or $securePassword.Length -gt 128 -or
        -not (Test-SecureStringMatch -First $securePassword -Second $secureConfirmation)) {
        throw 'password-validation-failed'
    }
    $secretBytes = Convert-SecureStringToUtf8Bytes -Value $securePassword

    $stage = 'outcome'
    $writeNode = @'
const fs=require('node:fs');const {randomBytes,randomUUID,scrypt}=require('node:crypto');const {DatabaseSync}=require('node:sqlite');const util=require('node:util');const scryptAsync=util.promisify(scrypt);const path='/app/data/tvci.db';let db=null;let inTransaction=false;let raw=null;let passwordText='';let salt=null;let derived=null;let passwordHash='';(async()=>{try{raw=fs.readFileSync(0);passwordText=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(raw);if(passwordText.length<12||passwordText.length>128){process.exitCode=21;return;}salt=randomBytes(16);derived=await scryptAsync(raw,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024});passwordHash='scrypt$32768$8$1$'+salt.toString('base64url')+'$'+derived.toString('base64url');db=new DatabaseSync(path);db.exec('BEGIN IMMEDIATE');inTransaction=true;const admins=db.prepare("SELECT COUNT(*) AS n FROM users WHERE role='superadmin'").get().n;const named=db.prepare('SELECT 1 AS found FROM users WHERE username=? COLLATE NOCASE LIMIT 1').get('luongxuanhung');if(admins!==0||named){db.exec('ROLLBACK');inTransaction=false;process.stdout.write('CONFLICT');process.exitCode=22;return;}const id=randomUUID();const timestamp=new Date().toISOString();const inserted=db.prepare("INSERT INTO users (id,username,password_hash,role,status,must_change_password,created_at,updated_at) VALUES (?,?,?,'superadmin','enabled',1,?,?)").run(id,'luongxuanhung',passwordHash,timestamp,timestamp);if(Number(inserted.changes)!==1)throw new Error();db.exec('COMMIT');inTransaction=false;try{db.close();db=null;}catch{}process.stdout.write('COMMITTED');}catch{if(db&&inTransaction){try{db.exec('ROLLBACK');}catch{}inTransaction=false;}process.exitCode=30;}finally{if(raw)raw.fill(0);if(salt)salt.fill(0);if(derived)derived.fill(0);passwordHash='';passwordText='';if(db){try{db.close();}catch{}}}})();
'@
    $writeCode = $writeNode.Replace([string][char]13, '').Replace([string][char]10, ' ')
    $transactionResult = Invoke-LocalProcess -FilePath $script:DockerPath -Arguments @('exec', '-i', $container, 'node', '-e', $writeCode) -InputBytes $secretBytes -TimeoutMilliseconds 600000
    if ($transactionResult.StdOut -eq 'COMMITTED') {
        Write-Host 'SUCCESS: The initial superadmin is ready. A verified backup is under your local app data in TVCI\bootstrap-backups. Sign in as luongxuanhung, change this temporary password at first login, and never paste a password into chat.'
        $scriptExitCode = 0
    } elseif ($transactionResult.StdOut -eq 'CONFLICT' -or $transactionResult.ExitCode -eq 22) {
        $stage = 'write'
        throw 'database-state-changed'
    } elseif ($transactionResult.ExitCode -eq 21) {
        $stage = 'confirmation'
        throw 'password-validation-failed'
    } else {
        $stage = 'outcome'
        throw 'write-outcome-not-confirmed'
    }
} catch {
    switch ($stage) {
        'identity' { Write-Host 'FAILURE: Local Docker Desktop, container, port, volume, or database checks did not match. No database changes were made.' }
        'preflight' { Write-Host 'FAILURE: The target account already exists or a superadmin is present, or the database could not be verified. No database changes were made.' }
        'backup' { Write-Host 'FAILURE: A verified local SQLite backup could not be created. No database changes were made.' }
        'confirmation' { Write-Host 'FAILURE: Confirmation or password validation failed. No database changes were made.' }
        'write' { Write-Host 'FAILURE: The database state changed before the transaction. No account was created by this operation.' }
        'outcome' { Write-Host 'FAILURE: The write outcome could not be confirmed. Have the owner check the account locally before rerunning.' }
        default { Write-Host 'FAILURE: The operation stopped safely. No database changes were made.' }
    }
} finally {
    if ($null -ne $secretBytes -and $secretBytes.Length -gt 0) { [Array]::Clear($secretBytes, 0, $secretBytes.Length) }
    if ($null -ne $securePassword) { $securePassword.Dispose() }
    if ($null -ne $secureConfirmation) { $secureConfirmation.Dispose() }
    if ($null -ne $backupToken -and $null -ne $script:DockerPath) {
        $finalCleanup = "const fs=require('node:fs');const token=process.argv[1];if(/^[a-f0-9]{32}$/.test(token))for(const suffix of ['.db','.db-wal','.db-shm','.db-journal'])fs.rmSync('/tmp/tvci-bootstrap-'+token+suffix,{force:true});"
        try { $null = Invoke-Docker -Arguments @('exec', 'tvci-docmaster', 'node', '-e', $finalCleanup, $backupToken) -TimeoutMilliseconds 30000 } catch { }
    }
}

exit $scriptExitCode
