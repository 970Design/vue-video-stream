<script setup>
// Renders VueVideoStream's transcript cues as a real text transcript (WCAG 1.2.3). Kept
// as a separate component because VueVideoStream must stay a single-root <video> element
// for consumers' scoped CSS to keep working.
defineProps({
  cues: { type: Array, default: () => [] },
  heading: { type: String, default: 'Video Transcript' },
});
</script>

<template>
  <div class="sr-only" v-if="cues && cues.length">
    <h3>{{ heading }}</h3>
    <p>{{ cues.map((cue) => cue.text).join(' ') }}</p>
  </div>
</template>
