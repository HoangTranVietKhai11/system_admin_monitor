param([int]$Hours = 24)
try {
    $start = (Get-Date).AddHours(-$Hours)
    $events = Get-WinEvent -FilterHashtable @{
        LogName   = 'Security'
        Id        = 4625, 4740, 4624
        StartTime = $start
    } -ErrorAction Stop
    $result = $events | Select-Object @{N='TimeCreated';E={$_.TimeCreated.ToString('o')}},
                                       @{N='Id';E={$_.Id}},
                                       @{N='Message';E={$_.Message.Substring(0, [Math]::Min(500, $_.Message.Length))}}
    $result | ConvertTo-Json -Depth 2
} catch {
    Write-Error "Event log error: $_"
    exit 1
}
