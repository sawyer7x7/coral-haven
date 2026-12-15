// Only the game-owned composition canvas ever enters a stream. No cameras,
// microphone, screen capture, network connections or hardware permissions.
export function clipFormat() {
  if (!('MediaRecorder' in window) || typeof HTMLCanvasElement.prototype.captureStream !== 'function') return ''
  return (
    ['video/webm;codecs=vp8', 'video/webm;codecs=vp9', 'video/webm', 'video/mp4'].find((type) =>
      MediaRecorder.isTypeSupported(type)
    ) ?? ''
  )
}

export class Clip {
  readonly output = document.createElement('canvas')
  private recorder?: MediaRecorder
  private stream?: MediaStream
  private parts: Blob[] = []
  private timer = 0
  private startTime = 0
  private saving = true
  private ended = false
  duration = 10
  get left() {
    return Math.max(0, this.duration - (performance.now() - this.startTime) / 1000)
  }
  start(seconds: number, format: string, finish: (file: Blob | null, error?: boolean) => void) {
    this.duration = seconds
    const release = (file: Blob | null, error = false) => {
      clearTimeout(this.timer)
      this.stream?.getTracks().forEach((t) => t.stop())
      this.output.width = this.output.height = 0
      this.stream = undefined
      this.recorder = undefined
      this.parts = []
      if (!this.ended) {
        this.ended = true
        finish(file, error)
      }
    }
    try {
      this.stream = this.output.captureStream(24)
      const r = (this.recorder = new MediaRecorder(this.stream, {
        mimeType: format,
        videoBitsPerSecond: 5500000
      }))
      r.ondataavailable = (e) => {
        if (!this.ended && e.data.size) this.parts.push(e.data)
      }
      r.onerror = () => release(null, true)
      r.onstop = () => {
        if (!this.saving) {
          release(null)
          return
        }
        if (!this.parts.length) {
          release(null, true)
          return
        }
        release(new Blob(this.parts, { type: this.parts[0].type || format }))
      }
      r.start(1000)
      this.startTime = performance.now()
      this.timer = window.setTimeout(() => this.finish(true), seconds * 1000)
    } catch {
      release(null, true)
    }
  }
  finish(save: boolean) {
    this.saving = save
    if (this.recorder && this.recorder.state !== 'inactive') this.recorder.stop()
  }
}
