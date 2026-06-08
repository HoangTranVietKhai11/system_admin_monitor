# System Admin Monitor

## Mục đích
System Admin Monitor là một hệ thống giám sát và quản lý hạ tầng nội bộ giúp thu thập thông tin hệ thống, sự kiện đăng nhập, người dùng AD và gửi cảnh báo/nhật ký cho quản trị viên.

## Chức năng chính
- Thu thập và hiển thị thông tin sức khỏe server (CPU, memory, disk).
- Lấy và quản lý danh sách người dùng Active Directory.
- Thu thập sự kiện đăng nhập/đăng xuất và cảnh báo khi có hành vi bất thường.
- Gửi thông báo (Telegram, notification service) cho quản trị viên.
- Terminal/remote command execution trên máy đích qua giao diện quản trị.

## Kiến trúc dự án
- `backend/`: API server, xử lý authentication, controllers, services, cơ sở dữ liệu và worker cảnh báo.
- `frontend/`: Giao diện web (React + Vite) cho quản trị viên.
- `micro-agent/`: Các script PowerShell và agent nhỏ để thu thập metadata từ hệ thống Windows/AD.

## Yêu cầu
- Node.js (>=16) và npm hoặc yarn
- Windows PowerShell (agent sử dụng PowerShell scripts)
- Quyền truy cập AD và quyền cần thiết trên các máy được giám sát

## Cài đặt & chạy (tổng quan)

1) Backend

 - Di chuyển vào thư mục backend và cài dependencies:

```bash
cd backend
npm install
```

 - Tạo file môi trường `.env` trong `backend/` (mẫu có thể được cung cấp trong repo). Cấu hình các biến như PORT, DB connection string, bot tokens, v.v.

 - Chạy seeder (nếu có) để tạo dữ liệu mẫu:

```bash
node src/database/seeder.js
```

 - Khởi động server:

```bash
npm start
```

2) Frontend

 - Di chuyển vào thư mục frontend và cài dependencies:

```bash
cd frontend
npm install
```

 - Chạy chế độ phát triển:

```bash
npm run dev
```

 - Hoặc build cho production:

```bash
npm run build
npm run preview
```

3) Micro-agent

 - Di chuyển vào `micro-agent/`, cấu hình các script PowerShell nếu cần (ví dụ: endpoint server, credentials). Cài dependencies nếu có:

```bash
cd micro-agent
npm install
```

 - Chạy agent hoặc thực thi script cụ thể (trên máy Windows có PowerShell):

```powershell
# chạy agent Node
node server.js

# hoặc chạy script PowerShell trực tiếp
powershell -ExecutionPolicy Bypass -File fetch_system_health.ps1
```

## Lưu ý cấu hình
- Đảm bảo các token/credentials không được commit vào git; lưu trong `backend/.env`.
- Cấp quyền phù hợp cho account sử dụng để đọc AD và các sự kiện đăng nhập.

## Phát triển & Góp ý
- Frontend: mã nguồn chính ở `frontend/src/` (components, pages, services).
- Backend: mã nguồn chính ở `backend/src/` (controllers, services, repositories).
- Scripts PowerShell: `scripts/` và `micro-agent/` chứa các script thu thập dữ liệu.


