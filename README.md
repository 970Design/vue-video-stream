# Vue Video Stream

Vue Video Stream is a [Vue](https://vuejs.org/) 3 component that provides HLS (HTTP Live Streaming) video playback functionality using [hls.js](https://github.com/video-dev/hls.js).

## Features

- HLS video streaming support
- Fallback for native HLS support (Safari)
- Configurable video controls
- Thumbnail support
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

## Integrations

If you're using this package in a headless WordPress project with ACF, check out the companion [ACF Field Plugin](https://github.com/970Design/nsz-design-video-field) that makes it easy to integrate Cloudflare Stream videos with your Vue front-end.

## Browser Support

Works in all modern browsers that support HLS playback either natively or through hls.js.

## More Information

The development of this package is sponsored by [970 Design](https://970design.com), a creative agency based in Vail, Colorado.  If you need help with your headless WordPress project, please don't hesitate to [reach out](https://970design.com/reach-out/).