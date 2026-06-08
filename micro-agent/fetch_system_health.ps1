try {
    $cpu = (Get-WmiObject Win32_Processor | Measure-Object -Property LoadPercentage -Average).Average
    if ($null -eq $cpu) { $cpu = 0 }

    $mem = Get-WmiObject Win32_OperatingSystem
    $totalMem = $mem.TotalVisibleMemorySize
    $freeMem = $mem.FreePhysicalMemory
    $usedMemPercent = [Math]::Round((($totalMem - $freeMem) / $totalMem) * 100, 2)

    $disk = Get-WmiObject Win32_LogicalDisk -Filter "DeviceID='C:'"
    $totalDisk = $disk.Size
    $freeDisk = $disk.FreeSpace
    $usedDiskPercent = [Math]::Round((($totalDisk - $freeDisk) / $totalDisk) * 100, 2)

    $uptime = (Get-Date) - [Management.ManagementDateTimeConverter]::ToDateTime($mem.LastBootUpTime)
    $uptimeStr = "{0}d {1}h {2}m" -f $uptime.Days, $uptime.Hours, $uptime.Minutes

    $result = @{
        cpuUsage = [Math]::Round($cpu, 2)
        ramUsage = $usedMemPercent
        diskUsage = $usedDiskPercent
        uptime = $uptimeStr
        timestamp = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
    }

    $result | ConvertTo-Json
} catch {
    Write-Error $_.Exception.Message
    exit 1
}
