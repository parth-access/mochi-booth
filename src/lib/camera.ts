import { useCallback, useEffect, useRef, useState } from 'react'
import { makeCanvas } from './filters'

export type CamStatus = 'idle' | 'starting' | 'live' | 'denied' | 'notfound' | 'busy' | 'lost' | 'insecure' | 'unsupported' | 'error'

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [status, setStatus] = useState<CamStatus>('idle')
  const [facing, setFacing] = useState<'user' | 'environment'>('user')
  const [hasMultiple, setHasMultiple] = useState(false)

  // Every start()/stop() bumps this. A getUserMedia call that resolves after a newer start() or a
  // stop() (e.g. the user left the booth while the permission prompt was open, or double-tapped
  // "switch camera") is stale: its stream is shut down at once instead of leaving the camera light on.
  const reqRef = useRef(0)

  const stop = useCallback(() => {
    reqRef.current++
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
  }, [])

  const start = useCallback(
    async (mode: 'user' | 'environment' = facing) => {
      if (!window.isSecureContext) return setStatus('insecure')
      if (!navigator.mediaDevices?.getUserMedia) return setStatus('unsupported')
      setStatus('starting')
      stop()
      const req = reqRef.current
      const stale = () => req !== reqRef.current
      try {
        let stream: MediaStream
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { facingMode: { ideal: mode }, width: { ideal: 1920 }, height: { ideal: 1440 } },
          })
        } catch (e) {
          // Some laptops reject the size hints; retry with the bare minimum.
          if (stale()) return
          if ((e as DOMException).name === 'OverconstrainedError') stream = await navigator.mediaDevices.getUserMedia({ video: true })
          else throw e
        }
        if (stale()) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        // Unplugged, permission withdrawn, or taken by the system. Our own stop() does not fire this.
        stream.getVideoTracks()[0]?.addEventListener('ended', () => {
          if (stale()) return
          stop()
          setStatus('lost')
        })
        const v = videoRef.current
        if (v) {
          v.srcObject = stream
          v.muted = true
          v.playsInline = true
          await v.play().catch(() => {})
        }
        if (stale()) return
        setFacing(mode)
        setStatus('live')
        navigator.mediaDevices
          .enumerateDevices()
          .then((d) => setHasMultiple(d.filter((x) => x.kind === 'videoinput').length > 1))
          .catch(() => {})
      } catch (e) {
        if (stale()) return
        const name = (e as DOMException).name
        if (name === 'NotAllowedError' || name === 'SecurityError') setStatus('denied')
        else if (name === 'NotFoundError' || name === 'OverconstrainedError') setStatus('notfound')
        else if (name === 'NotReadableError' || name === 'AbortError') setStatus('busy')
        else if (name === 'NotSupportedError') setStatus('unsupported')
        else setStatus('error')
      }
    },
    [facing, stop],
  )

  useEffect(() => stop, [stop])

  // iOS pauses the video when the tab is hidden; resume when we come back.
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'visible' && streamRef.current && videoRef.current?.paused) videoRef.current.play().catch(() => {})
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  /** Grab the current frame, un-mirrored. */
  const capture = useCallback((): HTMLCanvasElement | null => {
    const v = videoRef.current
    if (!v || !v.videoWidth) return null
    // A stopped or interrupted camera (a phone call, say) hands over black or frozen frames.
    const track = streamRef.current?.getVideoTracks()[0]
    if (!track || track.readyState !== 'live' || track.muted) return null
    // 1800 px is more than any layout prints, and it keeps eight photos inside an iPhone's canvas budget.
    const s = Math.min(1, 1800 / Math.max(v.videoWidth, v.videoHeight))
    const c = makeCanvas(v.videoWidth * s, v.videoHeight * s)
    const ctx = c.getContext('2d')!
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(v, 0, 0, c.width, c.height)
    return c
  }, [])

  /** A small copy of the current frame, for moving strips. */
  const peek = useCallback((): HTMLCanvasElement | null => {
    const v = videoRef.current
    if (!v || !v.videoWidth) return null
    const s = 360 / Math.max(v.videoWidth, v.videoHeight)
    const c = makeCanvas(v.videoWidth * s, v.videoHeight * s)
    c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height)
    return c
  }, [])

  return { videoRef, status, facing, hasMultiple, start, stop, capture, peek }
}

export async function fileToCanvas(file: File): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    await img.decode()
    const max = 2400
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
    const c = makeCanvas(img.naturalWidth * s, img.naturalHeight * s)
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    return c
  } finally {
    URL.revokeObjectURL(url)
  }
}
