const { spawnSync } = require('child_process')
const fs = require('fs')
const path = require('path')

const projectRoot = path.join(__dirname, '..')
const unpackedExe = path.join(projectRoot, 'dist', 'win-unpacked', 'WeRead-Thief.exe')
const installerIcon = path.join(__dirname, 'WeRead-Thief.ico')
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

if (!fs.existsSync(unpackedExe)) {
    console.error('未找到应用程序：' + unpackedExe)
    console.error('请先运行 npm run pack')
    process.exit(1)
}

if (!fs.existsSync(installerIcon)) {
    console.error('未找到安装图标：' + installerIcon)
    process.exit(1)
}

const iscc = findIscc()
if (!iscc) {
    console.error('未找到 Inno Setup 编译器 ISCC.exe')
    process.exit(1)
}

const result = spawnSync(iscc, [issPath], {
    cwd: projectRoot,
    stdio: 'inherit'
})

if (result.error) {
    console.error(result.error)
    process.exit(1)
}

process.exit(result.status === null ? 1 : result.status)
