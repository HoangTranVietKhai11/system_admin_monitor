param([string]$Filter = "*")
try {
    $users = Get-ADUser -Filter $Filter -Properties DisplayName,EmailAddress,Department,Title,LockedOut,Enabled,LastLogonDate,BadLogonCount -ErrorAction Stop
    $result = $users | Select-Object @{N='SamAccountName';E={$_.SamAccountName}},
                                      @{N='DisplayName';E={$_.DisplayName}},
                                      @{N='EmailAddress';E={$_.EmailAddress}},
                                      @{N='Department';E={$_.Department}},
                                      @{N='Title';E={$_.Title}},
                                      @{N='LockedOut';E={$_.LockedOut}},
                                      @{N='Enabled';E={$_.Enabled}},
                                      @{N='LastLogonDate';E={$_.LastLogonDate}},
                                      @{N='BadLogonCount';E={$_.BadLogonCount}}
    $result | ConvertTo-Json -Depth 3
} catch {
    Write-Error "AD not available: $_"
    exit 1
}
