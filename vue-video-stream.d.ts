declare module '@970design/vue-video-stream' {
  import { DefineComponent } from 'vue'

  interface VideoStreamProps {
    hls: string
    thumbnail?: string
    autoplay?: boolean
    controls?: boolean
    muted?: boolean
    loop?: boolean
    playScrolledIntoView?: boolean
  }

  interface VueVideoStreamProps {
    video: VideoStreamProps
    /** Passed through to the underlying hls.js instance, e.g. `{ maxBufferLength: 10 }` */
    hlsConfig?: Record<string, unknown>
    /**
     * Defer fetching the stream until the video is within `rootMargin` of the viewport,
     * and pause playback / stop segment loading again once it scrolls back out. Defaults to `true`.
     * Set to `false` for above-the-fold video that should start loading immediately on mount.
     */
    lazy?: boolean
  }

  interface TranscriptCue {
    text: string
    startTime: number
    endTime: number
  }

  interface VideoTranscriptProps {
    /** Cues from VueVideoStream's `transcript-update` event. */
    cues?: TranscriptCue[]
    /** Heading rendered above the transcript text. Defaults to `'Video Transcript'`. */
    heading?: string
  }

  const VueVideoStream: DefineComponent<VueVideoStreamProps>
  const VideoTranscript: DefineComponent<VideoTranscriptProps>
  export default VueVideoStream
  export { VueVideoStream, VideoTranscript }
}