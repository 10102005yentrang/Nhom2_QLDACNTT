// Đóng gói app Android. Bản thử: npm run android:build. Bản phát hành: npm run android:build -- release.
import { spawnSync } from 'node:child_process'
import { appServerUrl } from './app-server.js'

function stop(message) {
  console.error(message)
  process.exit(1)
}

function run(command, cwd) {
  if (spawnSync(command, { cwd, shell: true, stdio: 'inherit' }).status !== 0) stop(`Lệnh bị lỗi: ${command}`)
}

const release = process.argv[2] === 'release'
let server
try { server = appServerUrl() } catch (error) { stop(error.message) }
if (release && !server.startsWith('https:')) stop('Bản phát hành cần máy chủ https. Đặt APP_SERVER_URL=https://ten-may-chu rồi chạy lại.')
console.log(`Máy chủ của app: ${server}`)

run('npx vite build --mode app')
run('npx cap sync android')
run(`${process.platform === 'win32' ? '.\\gradlew.bat' : './gradlew'} assemble${release ? 'Release' : 'Debug'}`, 'android')
