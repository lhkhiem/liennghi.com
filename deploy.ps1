# Script Tự động Deploy Next.js lên VPS cho Windows
# Bạn chỉ cần chạy lệnh: .\deploy.ps1 trên PowerShell

$ErrorActionPreference = "Stop"
$IP_VPS = "14.225.211.85"
$USER_DEV = "dev"
$USER_APP = "app"
$PATH_VPS = "/var/www/liennghi"
$PM2_APP = "liennghi"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "🚀 BẮT ĐẦU QUÁ TRÌNH DEPLOY LÊN VPS 🚀" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

# 1. Nén code cục bộ (Bỏ qua node_modules, .next, .git và .env)
Write-Host "`n[1/4] Đang nén mã nguồn (Bỏ qua các file rác)..." -ForegroundColor Yellow
if (Test-Path "deploy.tar.gz") { Remove-Item "deploy.tar.gz" }
# Dùng tar tích hợp sẵn của Windows 10/11
tar.exe -czvf deploy.tar.gz --exclude=node_modules --exclude=.next --exclude=.git --exclude=.env --exclude=public/uploads --exclude=deploy.tar.gz --exclude=deploy.zip --exclude=uploads.zip --exclude=deploy.ps1 .

# 2. Upload file nén lên VPS
Write-Host "`n[2/4] Đang Upload file lên VPS (Vui lòng nhập mật khẩu user dev nếu được hỏi)..." -ForegroundColor Yellow
scp -o PubkeyAuthentication=no deploy.tar.gz ${USER_DEV}@${IP_VPS}:${PATH_VPS}/
Write-Host "Giữ nguyên file .env production hiện có trên VPS." -ForegroundColor Yellow

# 3. Giải nén, cài đặt và build trực tiếp trên VPS
Write-Host "`n[3/4 & 4/4] Đang giải nén, Build mã nguồn và Khởi động lại PM2..." -ForegroundColor Yellow
$SSH_COMMAND = "cd $PATH_VPS && tar -xzf deploy.tar.gz && pnpm install --frozen-lockfile && pnpm run build && mkdir -p public/uploads && sudo -u $USER_APP env PM2_HOME=/home/$USER_APP/.pm2 HOME=/home/$USER_APP pm2 startOrReload ecosystem.config.js --only $PM2_APP --env production --update-env && sudo -u $USER_APP env PM2_HOME=/home/$USER_APP/.pm2 HOME=/home/$USER_APP pm2 save"
ssh -o PubkeyAuthentication=no ${USER_DEV}@${IP_VPS} $SSH_COMMAND



# Xoá file rác local
if (Test-Path "deploy.tar.gz") { Remove-Item "deploy.tar.gz" }

Write-Host "`n==========================================" -ForegroundColor Green
Write-Host "✅ DEPLOY THÀNH CÔNG! TRANG WEB ĐÃ ĐƯỢC CẬP NHẬT ✅" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Green
