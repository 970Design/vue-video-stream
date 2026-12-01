# Vue Video Stream

Vue Video Stream is a [Vue](https://vuejs.org/) 3 component that provides HLS (HTTP Live Streaming) video playback functionality using [hls.js](https://github.com/video-dev/hls.js).

## Features

- HLS video streaming support
- Fallback for native HLS support (Safari)
- Configurable video controls
- Thumbnail support
- Cloudflare Stream captions load in the background and are reachable via the native captions
  menu whenever `controls` is enabled
- Lazy loading: streams only start fetching once the video is near the viewport, and pause playback / stop buffering again once scrolled out of view
- Auto-cleanup on component unmount

## Installation

```bash
npm install @970design/vue-video-stream
```

## Usage
```vue
<script setup>
  import VueVideoStream from '@970design/vue-video-stream';
</script>
<template>
  <VueVideoStream
    :video="{
      hls: 'https://example.com/stream.m3u8',
      thumbnail: 'https://example.com/thumbnail.jpg',
      muted: '1',
      autoplay: '1',
      controls: '1',
      loop: '0'
    }"
  />
</template>
```

## Props

| Property    | Type     | Description                           | Format    |
|------------|----------|---------------------------------------|-----------|
| hls        | String   | URL to HLS stream                     | Valid URL |
| thumbnail  | String   | Video poster image URL                | Valid URL |
| muted      | String   | Mute video playback ('0' or '1')     | '0'/'1'   |
| autoplay   | String   | Enable autoplay ('0' or '1')         | '0'/'1'   |
| controls   | String   | Show video controls ('0' or '1')      | '0'/'1'   |
| loop       | String   | Enable video loop ('0' or '1')        | '0'/'1'   |
| play_scrolled_into_view | String | Force muted and only play while scrolled into view (pauses when scrolled out, resumes on re-entry) ('0' or '1') | '0'/'1' |

These are passed as a single `video` object prop.

### lazy

By default, the stream doesn't start fetching until the video is within ~200px of the
viewport, and playback pauses / segment loading stops again once it scrolls back out
(resuming on re-entry). This keeps on-screen video from competing for bandwidth with
off-screen video, which otherwise forces hls.js's bandwidth estimator to split
throughput across every player and settle on a low-quality rendition for all of them.

Pass `:lazy="false"` to opt a video out of this and have it start loading immediately
on mount — useful for above-the-fold video, such as a hero.

```vue
<VueVideoStream
  :video="video"
  :lazy="false"
/>
```

### hls-config

An optional second prop, `hls-config`, is merged over the component's hls.js defaults
(`enableWorker: false`, `capLevelToPlayerSize: true`) and passed to the `Hls`
constructor. Use it to tune playback for a specific context — any
[hls.js config option](https://github.com/video-dev/hls.js/blob/master/docs/API.md#fine-tuning)
is accepted. For example, an ambient looping background video can be kept to a small
buffer and a low starting rendition so it doesn't compete with the rest of the page:

```vue
<VueVideoStream
  :video="video"
  :hls-config="{
    maxBufferLength: 8,
    maxMaxBufferLength: 15,
    startLevel: 0
  }"
/>
```

### Captions

Cloudflare Stream captions (generated via its AI speech-to-text, or manually uploaded)
always load their cue data in the background, regardless of `controls` or `muted` —
they're never shown by default. The only way a viewer can turn them on is the native
captions menu, which only exists when `controls` is enabled. A video with `controls`
off has no way to show captions at all; that's intentional, not a limitation to work
around.

Note that captions are a visual aid for deaf/hard-of-hearing viewers and muted/silent
playback — they aren't announced by screen readers. A text transcript is the correct
mechanism for blind/screen-reader users; see the `transcript-update` event below.

### transcript-update event

Emits the caption track's cues whenever they change, as a plain array of
`{ text, startTime, endTime }` objects — the basis for rendering a real, readable text
transcript (the correct accessibility mechanism for blind/screen-reader users, since
captions themselves are a visual-only aid). Fires once cue data has loaded, independent
of `controls`/`muted`, and whether or not captions are ever visually shown.

Pair it with the companion `VideoTranscript` component, which renders the cues as a
`.sr-only` (visually hidden, screen-reader-only) transcript block. It's kept as a
separate component — rather than built into `VueVideoStream` itself — because
`VueVideoStream`'s template must stay a single root `<video>` element; assumes a
site-wide `sr-only` utility class is already defined.

```vue
<script setup>
import { ref } from 'vue';
import VueVideoStream, { VideoTranscript } from '@970design/vue-video-stream';
const transcript = ref([]);
</script>

<template>
  <VueVideoStream
    :video="video"
    @transcript-update="transcript = $event"
  />

  <VideoTranscript :cues="transcript" />
</template>
```

Pass a `heading` prop to override the default `"Video Transcript"` heading text.

## Integrations

If you're using this package in a headless WordPress project with ACF, check out the companion [ACF Field Plugin](https://github.com/970Design/nsz-design-video-field) that makes it easy to integrate Cloudflare Stream videos with your Vue front-end.

## Browser Support

Works in all modern browsers that support HLS playback either natively or through hls.js.

## More Information

The development of this package is sponsored by [970 Design](https://970design.com), a creative agency based in Vail, Colorado.  If you need help with your headless WordPress project, please don't hesitate to [reach out](https://970design.com/reach-out/).