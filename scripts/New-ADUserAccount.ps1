param(
    [Parameter(Mandatory)][string]$Username,
    [Parameter(Mandatory)][string]$DisplayName,
    [Parameter(Mandatory)][string]$Password,
    [string]$Department = "",
    [string]$Email = ""
)
try {
    Import-Module ActiveDirectory -ErrorAction Stop
    $securePass = ConvertTo-SecureString -AsPlainText $Password -Force
    New-ADUser -SamAccountName $Username `
               -Name $DisplayName `
               -DisplayName $DisplayName `
               -EmailAddress $Email `
               -Department $Department `
               -AccountPassword $securePass `
               -Enabled $true `
               -ErrorAction Stop
    Write-Output "SUCCESS: User $Username created"
} catch {
    Write-Error "FAILED: $_"
    exit 1
}
