import { useCallback, useEffect, useRef, useState } from 'react'
import { makeCanvas } from './filters'

export type CamStatus = 'idle' | 'starting' | 'live' | 'denied' | 'notfound' | 'busy' | 'insecure' | 'unsupported' | 'error'

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [status, setStatus] = useState<CamStatus>('idle')
  const [facing, setFacing] = useState<'user' | 'environment'>('user')
  const [hasMultiple, setHasMultiple] = useState(false)

  const stop = useCallback(() => {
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
      try {
        let stream: MediaStream
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { facingMode: { ideal: mode }, width: { ideal: 1920 }, height: { ideal: 1440 } },
          })
        } catch (e) {
          // Some laptops reject the size hints; retry with the bare minimum.
          if ((e as DOMException).name === 'OverconstrainedError') stream = await navigator.mediaDevices.getUserMedia({ video: true })
          else throw e
        }
        streamRef.current = stream
        const v = videoRef.current
        if (v) {
          v.srcObject = stream
          v.muted = true
          v.playsInline = true
          await v.play().catch(() => {})
        }
        setFacing(mode)
        setStatus('live')
        navigator.mediaDevices
          .enumerateDevices()
          .then((d) => setHasMultiple(d.filter((x) => x.kind === 'videoinput').length > 1))
          .catch(() => {})
      } catch (e) {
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

  /** Grab the current frame at full camera resolution (un-mirrored). */
  const capture = useCallback((): HTMLCanvasElement | null => {
    const v = videoRef.current
    if (!v || !v.videoWidth) return null
    const c = makeCanvas(v.videoWidth, v.videoHeight)
    c.getContext('2d')!.drawImage(v, 0, 0)
    return c
  }, [])

  return { videoRef, status, facing, hasMultiple, start, stop, capture }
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
