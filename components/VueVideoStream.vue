<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import Hls from 'hls.js'

const props = defineProps(['video', 'hlsConfig', 'lazy']);
const videoRef = ref(null);
const play_scrolled_into_view = Boolean(Number(props.video.play_scrolled_into_view));
const muted = play_scrolled_into_view || Boolean(Number(props.video.muted));
const autoplay = Boolean(Number(props.video.autoplay));
const controls = Boolean(Number(props.video.controls));
const loop = Boolean(Number(props.video.loop));
// Defer fetching/decoding the stream until the video nears the viewport. Opt out with :lazy="false"
// for above-the-fold video that should start loading immediately.
const lazy = props.lazy === undefined ? true : Boolean(Number(props.lazy));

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

  const onLoad = () => {
    if (autoplay && play_scrolled_into_view === false) el.play().catch(console.error);
  }

  el.addEventListener('loadeddata', onLoad);

  function startStream() {
    if (hlsInstance || el.src) return;

    if (Hls.isSupported()) {
      hlsInstance = new Hls({
        enableWorker: false,
        // keep ABR from reserving bandwidth for a resolution bigger than the rendered player
        capLevelToPlayerSize: true,
        ...props.hlsConfig,
      });
      hlsInstance.loadSource(source);
      hlsInstance.attachMedia(el);

      hlsInstance.on(Hls.Events.ERROR, (event, data) => {
        console.error('HLS error:', data);
      });
    } else if (el.canPlayType('application/vnd.apple.mpegurl')) {
      el.src = source;
    }
  }

  // Single observer: triggers the initial (lazy) load, then toggles playback and
  // segment buffering as the video scrolls in and out of view.
  function handleIntersection(entries) {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        if (!hlsInstance && !el.src) {
          startStream();
        } else if (hlsInstance && networkStopped) {
          // resume fetching segments once we're back near the viewport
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
          // resume playback for plain autoplay video re-entering the viewport
          entry.target.play().catch(console.error);
        }
      } else {
        if (hlsInstance && !networkStopped) {
          // stop buffering segments nobody is watching
          hlsInstance.stopLoad();
          networkStopped = true;
        }

        if (play_scrolled_into_view) {
          entry.target.pause();
          hasScrolledIn = true;
        } else if (autoplay) {
          // pause offscreen so decoding stops and the buffer isn't drained while stopLoad() is in effect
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

  // Cleanup function
  return () => {
    el.removeEventListener('loadeddata', onLoad);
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