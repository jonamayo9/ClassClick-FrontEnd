import { chromium } from 'playwright'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { execSync } from 'node:child_process'

const videoApi = 'http://127.0.0.1:8088'
const frontend = 'http://127.0.0.1:5174'
const secret = 'dev-only-change-me'
const compose = 'C:/Users/Jonathan Ezequiel/Desktop/Jony/Proyectos/ClassClick/ClassClick-Video-Backend/docker-compose.yml'

function base64url(buffer) {
  return Buffer.from(buffer).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')
}
function mint(companyId) {
  const claims = {
    iss: 'classclick-api', aud: 'classclick-video', sub: 'classclick-api',
    companyId, exp: Math.floor(Date.now() / 1000) + 120,
    jti: crypto.randomUUID().replace(/-/g, '')
  }
  const payload = base64url(JSON.stringify(claims))
  const sig = base64url(crypto.createHmac('sha256', secret).update(payload).digest())
  return `${payload}.${sig}`
}
async function internal(pathname, body, companyId, method = 'POST') {
  const response = await fetch(`${videoApi}${pathname}`, {
    method,
    headers: {
      Authorization: `Bearer ${mint(companyId)}`,
      'X-Company-Id': companyId,
      'Content-Type': 'application/json'
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  })
  const text = await response.text()
  if (!response.ok) throw new Error(`${method} ${pathname} -> ${response.status}: ${text}`)
  return text ? JSON.parse(text) : null
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const profile = process.env.PROFILE ?? 'Standard'
const recordSeconds = Number(process.env.RECORD_SECONDS ?? '32')
const companyId = crypto.randomUUID()
const teacherId = crypto.randomUUID()
const studentId = crypto.randomUUID()
const room = await internal('/internal/v1/rooms', {
  companyId, name: 'E2E grabaciÃ³n', createdByUserId: teacherId,
  maxParticipants: 10, recordingsEnabled: true, maxConcurrentRooms: 2
}, companyId)
await internal(`/internal/v1/rooms/${room.id}/grants`, { companyId, userId: teacherId, role: 'Teacher' }, companyId)
await internal(`/internal/v1/rooms/${room.id}/grants`, { companyId, userId: studentId, role: 'Student' }, companyId)
const teacher = await internal(`/internal/v1/rooms/${room.id}/join-token`, { companyId, userId: teacherId, role: 'Teacher' }, companyId)
const student = await internal(`/internal/v1/rooms/${room.id}/join-token`, { companyId, userId: studentId, role: 'Student' }, companyId)

const teacherBrowser = await chromium.launch({
  headless: true,
  args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
    '--use-file-for-fake-video-capture=C:/Users/Jonathan Ezequiel/Desktop/Jony/Proyectos/ClassClick/ClassClick-FrontEnd/e2e-media/teacher.y4m',
    '--use-file-for-fake-audio-capture=C:/Users/Jonathan Ezequiel/Desktop/Jony/Proyectos/ClassClick/ClassClick-FrontEnd/e2e-media/teacher.wav']
})
const studentBrowser = await chromium.launch({
  headless: true,
  args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
    '--use-file-for-fake-video-capture=C:/Users/Jonathan Ezequiel/Desktop/Jony/Proyectos/ClassClick/ClassClick-FrontEnd/e2e-media/student.y4m',
    '--use-file-for-fake-audio-capture=C:/Users/Jonathan Ezequiel/Desktop/Jony/Proyectos/ClassClick/ClassClick-FrontEnd/e2e-media/student.wav']
})
const contextOptions = { permissions: ['camera', 'microphone'] }
const teacherContext = await teacherBrowser.newContext(contextOptions)
const studentContext = await studentBrowser.newContext(contextOptions)
const teacherPage = await teacherContext.newPage()
const studentPage = await studentContext.newPage()
await teacherPage.goto(`${frontend}/video-test?token=${encodeURIComponent(teacher.token)}&ws=${encodeURIComponent(teacher.wsUrl)}`)
await studentPage.goto(`${frontend}/video-test?token=${encodeURIComponent(student.token)}&ws=${encodeURIComponent(student.wsUrl)}`)

await teacherPage.waitForFunction(() => window.__videoState?.remoteTracks >= 2, null, { timeout: 45000 })
await studentPage.waitForFunction(() => window.__videoState?.remoteTracks >= 2, null, { timeout: 45000 })
const teacherState = await teacherPage.evaluate(() => window.__videoState)
const studentState = await studentPage.evaluate(() => window.__videoState)

await teacherPage.evaluate(() => window.__sendChat?.('hola-e2e'))
await studentPage.waitForFunction(() => document.querySelector('#chat')?.textContent?.includes('hola-e2e'), null, { timeout: 10000 })

const recording = await internal(`/internal/v1/rooms/${room.id}/recordings`, {
  consentAcknowledged: true, retentionDays: 7, profile
}, companyId)

let active = false
for (let i = 0; i < 20; i++) {
  await sleep(3000)
  const sync = await internal(`/internal/v1/recordings/${recording.id}/sync`, undefined, companyId)
  if (sync.status === 2) { active = true; break }
  if (sync.status === 4) throw new Error(`Egress fallÃ³: ${sync.failureReason}`)
}
if (!active) throw new Error('Egress no alcanzÃ³ estado activo')
await sleep(recordSeconds * 1000)
await internal(`/internal/v1/recordings/${recording.id}/stop`, undefined, companyId)

let final
for (let i = 0; i < 30; i++) {
  await sleep(3000)
  final = await internal(`/internal/v1/recordings/${recording.id}/sync`, undefined, companyId)
  if (final.status === 3) break
  if (final.status === 4) throw new Error(`Egress fallÃ³ al cerrar: ${final.failureReason}`)
}
if (!final || final.status !== 3 || !final.storageKey) throw new Error(`GrabaciÃ³n no lista: ${JSON.stringify(final)}`)

const output = path.join(process.cwd(), 'test-results', 'video-e2e.mp4')
fs.mkdirSync(path.dirname(output), { recursive: true })
execSync(`docker run --rm --network classclick-video-backend_default -e AWS_ACCESS_KEY_ID=test -e AWS_SECRET_ACCESS_KEY=test -e AWS_DEFAULT_REGION=us-east-1 -v "${path.dirname(output)}:/out" amazon/aws-cli:latest --endpoint-url http://minio:9000 s3 cp s3://classclick-recordings/${final.storageKey} /out/video-e2e.mp4`, { encoding: 'utf8' })
const bytes = fs.readFileSync(output)
const ffprobe = execSync(`ffprobe -v error -show_entries format=duration,size,bit_rate:stream=codec_name,codec_type,width,height,avg_frame_rate -of json "${output}"`, { encoding: 'utf8' })

await teacherPage.evaluate(() => window.__videoRoom?.disconnect())
await studentPage.evaluate(() => window.__videoRoom?.disconnect())
await teacherBrowser.close(); await studentBrowser.close()

console.log(JSON.stringify({
  room: room.id,
  teacherRemoteTracks: teacherState.remoteTracks,
  studentRemoteTracks: studentState.remoteTracks,
  chatReceived: true,
  recordingStatus: final.status,
  storageKey: final.storageKey,
  fileBytes: bytes.length,
  ffprobe: JSON.parse(ffprobe)
}, null, 2))

