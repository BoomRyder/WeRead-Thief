const { spawnSync } = require('child_process')
const fs = require('fs')
const path = require('path')
const { version } = require('../package.json')

const projectRoot = path.join(__dirname, '..')
const distDir = path.join(projectRoot, 'dist')
const unpackedExe = path.join(distDir, 'win-unpacked', 'WeRead-Thief.exe')
const installerIcon = path.join(distDir, 'WeRead-Thief.ico')
const issPath = path.join(__dirname, 'WeRead-Thief.iss')

function findIscc() {
  const candidates = [
    path.join('D:', 'Program Files', 'Inno Setup 7', 'ISCC.exe'),
    path.join(process.env['ProgramFiles(x86)'] || '', 'Inno Setup 6', 'ISCC.exe'),
    path.join(process.env.ProgramFiles || '', 'Inno Setup 6', 'ISCC.exe'),
    path.join(process.env['ProgramFiles(x86)'] || '', 'Inno Setup 7', 'ISCC.exe'),
    path.join(process.env.ProgramFiles || '', 'Inno Setup 7', 'ISCC.exe')
  ]
  return candidates.find(candidate => candidate && fs.existsSync(candidate))
}

// 把 PNG 直接封装成单尺寸 ICO，安装程序图标与应用图标保持一致。
function writeIcon(sourcePng, targetIco) {
  const png = fs.readFileSync(sourcePng)
  const header = Buffer.alloc(22)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(1, 4)
  header.writeUInt16LE(1, 10)
  header.writeUInt16LE(32, 12)
  header.writeUInt32LE(png.length, 14)
  header.writeUInt32LE(22, 18)
  fs.writeFileSync(targetIco, Buffer.concat([header, png]))
}

if (!fs.existsSync(unpackedExe)) {
  console.error('未找到应用程序：' + unpackedExe)
  console.error('请先运行 npm run pack')
  process.exit(1)
}

const iscc = findIscc()
if (!iscc) {
  console.error('未找到 Inno Setup 编译器 ISCC.exe')
  process.exit(1)
}

const resizedPng = path.join(distDir, 'icon-256.png')
const resize = spawnSync('powershell', [
  '-NoProfile',
  '-Command',
  `Add-Type -AssemblyName System.Drawing; $src = [System.Drawing.Image]::FromFile('${path.join(projectRoot, 'assets', 'icon.png')}'); $dst = New-Object System.Drawing.Bitmap 256, 256; $g = [System.Drawing.Graphics]::FromImage($dst); $g.InterpolationMode = 'HighQualityBicubic'; $g.DrawImage($src, 0, 0, 256, 256); $dst.Save('${resizedPng}', [System.Drawing.Imaging.ImageFormat]::Png); $g.Dispose(); $dst.Dispose(); $src.Dispose()`
], { stdio: 'inherit' })
if (resize.status !== 0) process.exit(1)
writeIcon(resizedPng, installerIcon)
fs.unlinkSync(resizedPng)

const result = spawnSync(iscc, ['/DMyAppVersion=' + version, issPath], {
  cwd: projectRoot,
  stdio: 'inherit'
})

if (result.error) {
  console.error(result.error)
  process.exit(1)
}

process.exit(result.status === null ? 1 : result.status)
