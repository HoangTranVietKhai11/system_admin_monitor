param([Parameter(Mandatory)][string]$Username)
try {
    Import-Module ActiveDirectory -ErrorAction Stop
    Unlock-ADAccount -Identity $Username -ErrorAction Stop
    Set-ADUser -Identity $Username -Replace @{badPwdCount=0} -ErrorAction SilentlyContinue
    Write-Output "SUCCESS: Account $Username unlocked"
} catch {
    Write-Error "FAILED: $_"
    exit 1
}
