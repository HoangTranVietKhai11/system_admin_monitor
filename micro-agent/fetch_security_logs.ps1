param (
    [int]$Hours = 24,
    [string]$Username,
    [string]$Password
)

try {
    $startTime = (Get-Date).AddHours(-$Hours)
    
    # Sử dụng FilterHashtable với các khóa chuẩn
    $filter = @{
        LogName = 'Security'
        Id = 4624, 4625, 4740
        StartTime = $startTime
    }

    # Lấy sự kiện
    $events = Get-WinEvent -FilterHashtable $filter -ErrorAction SilentlyContinue
    
    if ($null -eq $events) {
        Write-Output "[]"
        exit
    }

    # Format lại dữ liệu để trả về JSON
    $result = $events | ForEach-Object {
        [PSCustomObject]@{
            Id          = $_.Id
            TimeCreated = $_.TimeCreated.ToString("yyyy-MM-dd HH:mm:ss")
            Message     = $_.Message
        }
    }

    $result | ConvertTo-Json
} catch {
    # Nếu lỗi, trả về mảng trống thay vì văng lỗi hệ thống
    Write-Output "[]"
    exit 0
}
