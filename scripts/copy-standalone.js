const fs = require('fs')
const path = require('path')

const rootDir = path.join(__dirname, '..')
const standaloneDir = path.join(rootDir, '.next', 'standalone')

if (!fs.existsSync(standaloneDir)) {
  throw new Error(`Không tìm thấy thư mục standalone: ${standaloneDir}`)
}

console.log('📦 Đang sao chép tài nguyên tĩnh vào bản standalone...')

const publicDir = path.join(rootDir, 'public')
const standalonePublic = path.join(standaloneDir, 'public')

if (fs.existsSync(publicDir)) {
  fs.cpSync(publicDir, standalonePublic, {
    recursive: true,
    filter: (source) => !source.includes(path.join('public', 'uploads')),
  })
}

const staticDir = path.join(rootDir, '.next', 'static')
const standaloneStatic = path.join(standaloneDir, '.next', 'static')

if (fs.existsSync(staticDir)) {
  fs.cpSync(staticDir, standaloneStatic, { recursive: true })
}

console.log('✅ Đã sao chép tài nguyên standalone thành công!')
