<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import Hls from 'hls.js'

const props = defineProps({
  video: {
    type: Object,
    required: true,
  },
  // Passed through to the underlying hls.js instance, e.g. { maxBufferLength: 10 }
  hlsConfig: {
    type: Object,
    default: () => ({}),
  },
  // Defers loading until the video nears the viewport. Pass :lazy="false" for above-the-fold
  // video that should start loading immediately.
  lazy: {
    type: [Boolean, String, Number],
    default: true,
  },
});
// Emits caption cues for building a text transcript — the real accessibility mechanism
// for screen readers, since captions themselves are a visual-only aid.
const emit = defineEmits(['transcript-update']);
const videoRef = ref(null);
const play_scrolled_into_view = Boolean(Number(props.video.play_scrolled_into_view));
const muted = play_scrolled_into_view || Boolean(Number(props.video.muted));
const autoplay = Boolean(Number(props.video.autoplay));
const controls = Boolean(Number(props.video.controls));
const loop = Boolean(Number(props.video.loop));
const lazy = Boolean(Number(props.lazy));

function validateUrl(url) {
  if (!url) return null;
  try {
    new URL(url);
    return url;
  } catch {
    return null;
  }
}

const hls = validateUrl(props.video.hls);
const thumbnail = validateUrl(props.video.thumbnail);

function setupVideo(el) {
  if (!el) return;

  const source = hls;
  if (!source) return;

  let hlsInstance = null;
  let hasScrolledIn = false;
  let networkStopped = false;
  // Caption cue data always loads in the background. It's never shown automatically —
  // `controls` is the only way to reveal it, via the native CC menu.

  function isCaptionTrack(track) {
    return track.kind === 'subtitles' || track.kind === 'captions';
  }

  // Emits only when the cue count changes, since cues arrive asynchronously in small batches.
  let lastEmittedCueCount = -1;
  function emitTranscriptIfChanged() {
    for (let i = 0; i < el.textTracks.length; i++) {
      const track = el.textTracks[i];
      if (!isCaptionTrack(track) || !track.cues) continue;
      if (track.cues.length !== lastEmittedCueCount) {
        lastEmittedCueCount = track.cues.length;
        emit('transcript-update', Array.from(track.cues).map((cue) => ({
          text: cue.text,
          startTime: cue.startTime,
          endTime: cue.endTime,
        })));
      }
      break;
    }
  }

  // Native Safari HLS fallback (no hls.js instance). hls.js also fires this same 'addtrack'
  // event when creating its own native track, so the `!hlsInstance` check below keeps the
  // poll scoped to true native playback.
  let nativePollTimer = null;
  function onNativeTrackAdded() {
    for (let i = 0; i < el.textTracks.length; i++) {
      const track = el.textTracks[i];
      if (isCaptionTrack(track) && track.mode === 'disabled') {
        track.mode = 'hidden';
        break;
      }
    }
    if (hlsInstance) return; // hls.js path: SUBTITLE_FRAG_PROCESSED handles this instead
    // No native event exists for "cues arrived" — poll briefly (bounded, not indefinite)
    // until the track is populated.
    pollNativeTranscript(20);
  }

  function pollNativeTranscript(attemptsLeft) {
    emitTranscriptIfChanged();
    if (attemptsLeft <= 0) return;
    nativePollTimer = setTimeout(() => pollNativeTranscript(attemptsLeft - 1), 1000);
  }

  const onLoad = () => {
    if (autoplay && play_scrolled_into_view === false) el.play().catch(console.error);
  }

  el.addEventListener('loadeddata', onLoad);
  el.textTracks.addEventListener('addtrack', onNativeTrackAdded);

  function startStream() {
    if (hlsInstance || el.src) return;

    if (Hls.isSupported()) {
      hlsInstance = new Hls({
        enableWorker: false,
        // caps quality to the player's rendered size
        capLevelToPlayerSize: true,
        ...props.hlsConfig,
      });
      hlsInstance.loadSource(source);
      hlsInstance.attachMedia(el);

      hlsInstance.on(Hls.Events.ERROR, (event, data) => {
        console.error('HLS error:', data);
      });

      // `subtitleTrack` (not `.mode`) is what makes hls.js fetch cue data. subtitleDisplay
      // stays false so it loads hidden; the native CC menu is the only thing that shows it.
      hlsInstance.on(Hls.Events.SUBTITLE_TRACKS_UPDATED, (event, data) => {
        if (hlsInstance.subtitleTrack === -1 && data.subtitleTracks.length) {
          hlsInstance.subtitleDisplay = false;
          hlsInstance.subtitleTrack = 0;
        }
      });

      // Fires right after hls.js appends new cues — event-driven replacement for polling.
      hlsInstance.on(Hls.Events.SUBTITLE_FRAG_PROCESSED, () => emitTranscriptIfChanged());
    } else if (el.canPlayType('application/vnd.apple.mpegurl')) {
      el.src = source;
    }
  }

  // Single observer: handles the initial lazy load, then toggles playback/buffering on scroll.
  function handleIntersection(entries) {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        if (!hlsInstance && !el.src) {
          startStream();
        } else if (hlsInstance && networkStopped) {
          // resume buffering
          hlsInstance.startLoad();
          networkStopped = false;
        }

        if (play_scrolled_into_view) {
          if (!hasScrolledIn) {
            hasScrolledIn = true;
          } else {
            entry.target.play().catch(console.error);
          }
        } else if (autoplay) {
          // resume autoplay
          entry.target.play().catch(console.error);
        }
      } else {
        if (hlsInstance && !networkStopped) {
          // stop buffering offscreen
          hlsInstance.stopLoad();
          networkStopped = true;
        }

        if (play_scrolled_into_view) {
          entry.target.pause();
          hasScrolledIn = true;
        } else if (autoplay) {
          // pause offscreen to match stopLoad()
          entry.target.pause();
        }
      }
    });
  }

  const observer = new IntersectionObserver(handleIntersection, {
    root: null,
    rootMargin: lazy ? '200px' : '0px',
    threshold: play_scrolled_into_view ? 0.5 : 0,
  });

  if (lazy || play_scrolled_into_view) {
    observer.observe(el);
  }

  if (!lazy) {
    startStream();
  }

  el.controls = controls;

  return () => {
    el.removeEventListener('loadeddata', onLoad);
    el.textTracks.removeEventListener('addtrack', onNativeTrackAdded);
    clearTimeout(nativePollTimer);
    observer.disconnect();
    if (hlsInstance) {
      hlsInstance.destroy();
    }
  }
}

onMounted(() => {
  const cleanup = setupVideo(videoRef.value);
  if (cleanup) {
    onUnmounted(cleanup);
  }
});

</script>

<template>
  <video
      v-if="hls"
      ref="videoRef"
      class="vue-stream-video"
      :poster="thumbnail"
      :muted="muted"
      :loop="loop"
      playsinline
  ></video>
</template>