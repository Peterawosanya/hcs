$ErrorActionPreference = 'Stop'
$target = Join-Path $HOME '.heritage-mail.env'
$secret = Read-Host 'Paste your Resend sending key (hidden)' -AsSecureString
try {
    $value = [System.Net.NetworkCredential]::new('', $secret).Password.Trim()
    if ($value -cnotmatch '^re_[A-Za-z0-9_-]+$') { throw 'Invalid Resend key format.' }
    $stream = [IO.File]::Open($target, [IO.FileMode]::CreateNew)
    try {
        $writer = [IO.StreamWriter]::new($stream)
        $writer.WriteLine('RESEND_API_KEY=' + $value)
        $writer.Dispose()
    } finally { $stream.Dispose() }
    Write-Output 'Saved outside Git. Refresh the pilot page.'
} finally {
    $secret.Dispose()
    $value = $null
}