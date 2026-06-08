param (
    [string]$Username,
    [string]$Password,
    [string]$Type, # "OU", "Group", "GPO"
    [int]$Hours = 24
)

try {
    $basePath = "LDAP://192.168.101.10/DC=ad,DC=khaiacademy,DC=com"
    if ($Username -and $Password) {
        $root = New-Object System.DirectoryServices.DirectoryEntry($basePath, $Username, $Password)
    } else {
        $root = New-Object System.DirectoryServices.DirectoryEntry($basePath)
    }

    $searcher = New-Object System.DirectoryServices.DirectorySearcher($root)
    $searcher.PageSize = 1000

    if ($Type -eq "OU") {
        $searcher.Filter = "(objectClass=organizationalUnit)"
        # Explicitly request attributes to ensure gPLink is included
        [void]$searcher.PropertiesToLoad.Add("name")
        [void]$searcher.PropertiesToLoad.Add("distinguishedname")
        [void]$searcher.PropertiesToLoad.Add("description")
        [void]$searcher.PropertiesToLoad.Add("gplink")
        
        $results = $searcher.FindAll()
        $data = foreach ($res in $results) {
            $p = $res.Properties
            
            $links = @()
            if ($p.Contains("gplink")) {
                $rawLink = [string]$p["gplink"][0]
                $matches = [regex]::Matches($rawLink, "CN=({[a-fA-F0-9-]+}),CN=Policies", [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)
                foreach ($m in $matches) {
                    $links += $m.Groups[1].Value
                }
            }

            $dn = if ($p["distinguishedname"].Count -gt 0) { [string]$p["distinguishedname"][0] } else { "" }
            $isSystem = $dn -like "*CN=System*" -or $dn -like "*CN=Builtin*" -or $dn -like "*CN=Infrastructure*" -or $dn -like "*CN=LostAndFound*" -or $dn -like "*CN=Program Data*" -or $dn -like "*CN=Keys*"
            $category = if ($isSystem) { "System" } else { "User" }

            [PSCustomObject]@{
                Name = if ($p["name"].Count -gt 0) { [string]$p["name"][0] } else { "Unknown OU" }
                DistinguishedName = $dn
                Description = if ($p["description"].Count -gt 0) { [string]$p["description"][0] } else { "" }
                LinkedGPOs = $links
                Category = $category
            }
        }
    }
    elseif ($Type -eq "Group") {
        $searcher.Filter = "(objectClass=group)"
        $results = $searcher.FindAll()
        $data = foreach ($res in $results) {
            $p = $res.Properties
            $gType = if ($p["grouptype"].Count -gt 0) { [int]$p["grouptype"][0] } else { 0 }
            $isSecurity = ($gType -band 0x80000000)
            [PSCustomObject]@{
                Name = if ($p["name"].Count -gt 0) { [string]$p["name"][0] } else { "Unknown Group" }
                DistinguishedName = if ($p["distinguishedname"].Count -gt 0) { [string]$p["distinguishedname"][0] } else { "" }
                Category = if ($isSecurity) { "Security" } else { "Distribution" }
                MembersCount = if ($p["member"].Count -gt 0) { $p["member"].Count } else { 0 }
            }
        }
    }
    elseif ($Type -eq "GPO") {
        $gpoPath = "LDAP://192.168.101.10/CN=Policies,CN=System,DC=ad,DC=khaiacademy,DC=com"
        $gpoRoot = if ($Username -and $Password) { New-Object System.DirectoryServices.DirectoryEntry($gpoPath, $Username, $Password) } else { New-Object System.DirectoryServices.DirectoryEntry($gpoPath) }
        $gpoSearcher = New-Object System.DirectoryServices.DirectorySearcher($gpoRoot)
        $gpoSearcher.Filter = "(objectClass=groupPolicyContainer)"
        $results = $gpoSearcher.FindAll()
        $data = foreach ($res in $results) {
            $p = $res.Properties
            [PSCustomObject]@{
                DisplayName = if ($p["displayname"].Count -gt 0) { [string]$p["displayname"][0] } else { "Unnamed Policy" }
                Guid = if ($p["name"].Count -gt 0) { [string]$p["name"][0] } else { "" }
                Status = if ($p["flags"].Count -gt 0) {
                    switch ([int]$p["flags"][0]) { 0 { "Enabled" } 1 { "User Disabled" } 2 { "Computer Disabled" } 3 { "All Disabled" } }
                } else { "Unknown" }
            }
        }
    }

    if (!$data) { Write-Output "[]" } else { $data | ConvertTo-Json }
} catch {
    Write-Error $_.Exception.Message
    exit 1
}
