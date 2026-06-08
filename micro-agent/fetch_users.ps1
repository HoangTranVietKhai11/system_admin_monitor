param (
    [string]$Username,
    [string]$Password
)

try {
    $path = "LDAP://192.168.101.10/DC=ad,DC=khaiacademy,DC=com"
    
    # Khởi tạo kết nối với tài khoản Admin
    if ($Username -and $Password) {
        $root = New-Object System.DirectoryServices.DirectoryEntry($path, $Username, $Password)
    } else {
        $root = New-Object System.DirectoryServices.DirectoryEntry($path)
    }
    
    $searcher = New-Object System.DirectoryServices.DirectorySearcher($root)
    $searcher.Filter = "(objectClass=user)"
    $searcher.PageSize = 1000
    
    $results = $searcher.FindAll()
    if (!$results) { 
        Write-Output "[]"
        exit 
    }
    
    $users = New-Object System.Collections.Generic.List[PSCustomObject]
    
    foreach ($res in $results) {
        $props = $res.Properties
        
        # Lấy SamAccountName (Bắt buộc phải có)
        $sam = if ($props.Contains("samaccountname")) { [string]$props.samaccountname[0] } else { $null }
        if (!$sam -or $sam.EndsWith("$")) { continue }
        
        # Kiểm tra kỹ từng thuộc tính để tránh lỗi Null
        $userObj = [PSCustomObject]@{
            SamAccountName = $sam
            DisplayName    = if ($props.Contains("displayname")) { [string]$props.displayname[0] } else { "" }
            EmailAddress   = if ($props.Contains("mail")) { [string]$props.mail[0] } else { "" }
            Department     = if ($props.Contains("department")) { [string]$props.department[0] } else { "" }
            Title          = if ($props.Contains("title")) { [string]$props.title[0] } else { "" }
            Enabled        = if ($props.Contains("useraccountcontrol")) { !([int]$props.useraccountcontrol[0] -band 2) } else { $true }
            LockedOut      = if ($props.Contains("lockouttime")) { ([long]$props.lockouttime[0] -gt 0) } else { $false }
            LastLogonDate  = if ($props.Contains("lastlogon") -and $props.lastlogon[0] -gt 0) { [datetime]::FromFileTime($props.lastlogon[0]) } else { $null }
            BadLogonCount  = if ($props.Contains("badpwdcount")) { [int]$props.badpwdcount[0] } else { 0 }
        }
        $users.Add($userObj)
    }
    
    $users | ConvertTo-Json
} catch {
    Write-Error $_.Exception.Message
    exit 1
}
