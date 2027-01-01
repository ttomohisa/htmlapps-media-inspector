# Media Inspector

[![GitHub Pages](https://github.com/ttomohisa/htmlapps-media-inspector/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/ttomohisa/htmlapps-media-inspector/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Single HTML](https://img.shields.io/badge/distribution-single%20HTML-0ea5e9)](https://ttomohisa.github.io/htmlapps-media-inspector/)

[日本語版 README](README.ja.md)

A privacy-focused, single-HTML app for inspecting video and audio files entirely in the browser. It reports the container, codecs, bitrate, frame rate, pixel format, HDR/color information, audio layout, metadata, chapters, subtitles, rotation, and more without uploading the selected file to a server.

For MP4 / MOV / M4V / M4A / MP3 / FLAC / WAV, Media Inspector can also create a **new cleaned copy with personal metadata removed**. Video/audio payloads are not re-encoded, the original file is left unchanged, and the cleaned copy is automatically re-inspected before download.

Media Inspector also includes **Media Doctor**, which combines the FFmpeg inspection result with signals from the browser you are currently using. It helps answer questions such as **“What is inside this file?”** and **“Why might this video fail to play in my browser?”** without turning the inspection core into a transcoder or repair tool.

## 🚀 Live demo

### [Open Media Inspector on GitHub Pages](https://ttomohisa.github.io/htmlapps-media-inspector/)

GitHub Pages delivers the initial HTML. After it loads, the selected media file is inspected locally with the embedded FFmpeg 9 WebAssembly core. The file contents, metadata, and generated inspection report are not uploaded by the app.

![English report showing the detected format, video resolution, frame rate and codec](assets/screenshot-en.png)

## Features

- Inspect video and audio files entirely in the browser
- Show container, file size, duration, total bitrate, stream count, chapter count, and probe score
- Show every detected Video, Audio, Subtitle, Data, and Attachment stream
- Video details: codec, FourCC/tag, profile, level, bitrate, resolution, FPS, pixel format, SAR, field order, and rotation
- Color/HDR details: color range, primaries, transfer function, color space, HDR classification, mastering-display metadata, MaxCLL / MaxFALL, Dolby Vision, and HDR10+ indicators when available
- Audio details: codec, profile, bitrate, sample rate, channel count, channel layout, sample format, and duration
- File-level and stream-level metadata
- Chapter list with start/end times and titles when present
- Subtitle classification, including text-based / bitmap-based information when available
- **Media Doctor** with browser-specific playback hints
- Combine FFmpeg data with `canPlayType()` and a local native `<video>` / `<audio>` load probe
- Warn about common compatibility factors such as HEVC, AV1, unusual containers, HDR, rotation metadata, or weak browser support signals
- **Remove personal metadata & save** for MP4 / MOV / M4V / M4A / MP3 / FLAC / WAV
- Remove common capture dates, location, device/software metadata tags, title, author, comment, cover-art and similar metadata without re-encoding audio/video
- Re-inspect the cleaned copy before download and warn when privacy-like metadata remains or verification fails
- Edit the output filename before saving; the default appends `_metadata-cleaned` to the source basename (for example, `sample_metadata-cleaned.mp4`)
- Copy the complete inspection report as JSON
- Save the complete inspection report as a `.json` file
- Confirm before replacing an existing report with another file
- Cancel inspection during preparation or processing, then inspect again or choose another file
- Japanese and English UI in the same HTML
- Responsive desktop and mobile layout
- Smartphone shortcuts for File, Doctor, Video, Audio and Clean & save after file selection
- Embedded SVG favicon
- WORKERFS input so the selected file is not copied wholesale into WASM memory
- Gzip-compressed embedded FFmpeg JavaScript and WebAssembly
- Runtime Content Security Policy with `connect-src 'none'`
- Build both `dist/index.html` and `dist/index.self-extract.html`

## Quick start

### Use the web demo

Just [open the demo](https://ttomohisa.github.io/htmlapps-media-inspector/). No installation or account is required.

### Download for offline use

Download either HTML file from the [latest GitHub Release](https://github.com/ttomohisa/htmlapps-media-inspector/releases/latest) and open it in a browser. The ZIP includes both HTML files, the documentation and build manifests. `SHA256SUMS.txt` lists the checksums for the two HTML files and the ZIP.

### Build from source on Windows

1. Download or clone this repository.
2. Run `build-standalone.bat` on Windows.
3. The first build downloads the exact FFmpeg WASM Builder v1.2.0 release assets pinned in `dependencies.json`.
4. The builder verifies the release archive against the published `SHA256SUMS.txt` before embedding it.
5. Copy the generated `dist/index.html` wherever you need it.
6. Open that single file later without an internet connection.

```powershell
.\build-standalone.bat
```

Python, Node.js, and a local web server are not required for the normal Windows build.

## Usage

1. Select **Open file** to inspect a video or audio file. On desktop you can also drop it beside the button. **Try a sample WAV** opens a three-second recording generated on your device.
2. **Overview** shows the detected container, duration, total bitrate, primary video and audio specifications, and Media Doctor. Expand **File details** for stream counts and detected format names.
3. **Tracks** lists detected streams. Album covers appear as cover art and are excluded from video FPS.
4. **Remove metadata** groups metadata candidates by category. Save a cleaned copy of a supported file to see which categories and counts were confirmed removed by re-inspection.
5. **Details** contains metadata, chapters and the complete JSON report. For a shareable UTF-8 text report, choose **Save technical summary** in Overview. The text contains technical facts only. Check the download filename before sharing.

Container labels follow the format detected by the inspector, even when a file has the wrong extension. Ambiguous families remain **MP4 / MOV** or **Matroska / WebM**; an unavailable format shows `—`.

Durations are rounded to milliseconds, including carries across minute/hour boundaries. Unavailable durations show `—`; exported JSON keeps the original values.

Copy JSON uses the report selected when you click it. If the report changes while copying is pending, the app skips that request's fallback and feedback; an already-started native clipboard write cannot be undone. Copy failure suggests **Save JSON**, and you can retry.

### What Media Inspector reports

| Section | Typical information |
| --- | --- |
| **Overview** | Container, file size, duration, total bitrate, start time, stream and chapter counts. The full JSON in Details includes the probe score when reported. |
| **Video** | Codec, FourCC, profile, level, bitrate, dimensions, FPS, pixel format, SAR, field order, rotation, color/HDR information |
| **Audio** | Codec, profile, bitrate, sample rate, channels, channel layout, sample format, bit depth, duration |
| **Subtitles & other** | Subtitle, data, attachment, and other stream types plus stream metadata |
| **Details** | File metadata, chapters, raw inspection JSON, FFmpeg / runner / dependency information |

Some details depend on the file and what the inspector can read without decoding frames. A dash (—) means the value is unavailable. “SDR or unknown” means the inspector cannot distinguish SDR from missing HDR information.

When a profile name is missing, Overview, Tracks and the technical summary can show a known H.264 or HEVC profile from its ID. If the audio sample format is missing, Tracks and the summary show the bit depth from Overview when available. These labels leave the JSON report unchanged. See Limitations for inferred audio layouts.


## Remove metadata & save

The cleaner is deliberately separate from the inspection-only FFmpeg WASM runner. It edits or omits metadata container regions in browser JavaScript and assembles a new `Blob`; it does not decode or re-encode video/audio frames.

| Format | What is removed | Media payload |
| --- | --- | --- |
| **MP4 / MOV / M4V / M4A** | movie/track/media creation times, container `meta` / user-data tags, recognized XMP-style metadata | `mdat` and playback-critical track/codec structures are preserved |
| **MP3** | leading ID3v2 and trailing ID3v1 / APEv2 tags | audio-frame region is copied unchanged |
| **FLAC** | Vorbis Comment and Picture metadata blocks | FLAC audio frames are copied unchanged |
| **WAV** | common RIFF metadata chunks such as LIST/INFO, BEXT, iXML, AXML, XMP, ID3, CART, DISP and EXIF | audio `data` chunk is copied unchanged |

After cleaning, the generated file is passed through the same embedded FFmpeg inspector again. If privacy-like metadata is still visible, Media Inspector shows a warning before allowing an unverified save. The output filename is editable. By default, `_metadata-cleaned` is appended to the source basename; if that basename contains a date, person, device name, or other private detail, it can be changed before saving.

**Important boundary:** chapter content, codec bitstreams, and dedicated Data / telemetry stream payloads are preserved because removing or rewriting those safely requires a different remux/stream-rewrite path. Chapter titles, codec-embedded encoder/device strings, GPS, or other device information stored inside those payloads can therefore remain. RF64 cleaning is also not enabled. The UI states this limitation and the original file is never modified.

## Media Doctor

Media Doctor is deliberately more than an `ffprobe`-style information screen. It turns the inspection result into browser-specific troubleshooting hints.

It uses three kinds of evidence:

1. **FFmpeg inspection data** — container, codec, profile, HDR information, rotation, and related technical properties.
2. **`canPlayType()`** — the current browser's support signal for an estimated MIME type and codec combination.
3. **A local native media-element probe** — the selected `File` is loaded into a local `<video>` or `<audio>` element through a Blob URL to see whether the current browser can at least read metadata or reach a playable state.

The result is a hint, not a universal compatibility guarantee. Playback can still depend on the exact browser build, operating-system codecs, hardware acceleration, device capabilities, and the encoded bitstream itself.

Typical guidance includes cases such as:

- HEVC / H.265 may not be available in every browser or OS combination
- High bit depth or 4:2:2 / 4:4:4 color sampling can limit hardware playback. If the pixel format is missing, profiles such as H.264 High 10 and HEVC Main 10 can prompt the same check.
- AV1 support can vary by browser version and hardware
- HDR playback depends on the browser, OS, GPU, display, and transfer-function support
- Rotation metadata can make coded dimensions differ from presentation orientation
- A container may be recognized by FFmpeg even when the browser cannot natively play it

Media Doctor does **not** upload the file and does **not** attempt to transcode or repair it.

## How inspection works

Media Inspector does not bundle the full FFmpeg command-line application. It uses a purpose-built `media-inspector` core from [FFmpeg WASM Builder](https://github.com/ttomohisa/htmlapps-ffmpeg-wasm-builder) v1.2.0.

1. The browser `File` is mounted into the Worker with Emscripten WORKERFS.
2. The lightweight FFmpeg runner opens the media container and reads stream information.
3. Public `libavformat`, `libavcodec`, and `libavutil` APIs extract format, codec, timing, metadata, chapter, color, HDR, rotation, and channel-layout information.
4. No frame decoder, encoder, filter, swscale, or swresample pipeline is included in the inspection core.
5. The runner writes only a small structured JSON report to MEMFS.
6. The browser UI renders that report into readable cards.
7. Media Doctor adds current-browser compatibility signals without changing the original report.
8. Metadata cleaning, when requested, is performed browser-side with `File.slice()` / `Blob` composition and the cleaned copy is re-inspected by the same WASM runner before download.

Because the input stays mounted as a browser `File`, the app avoids calling `File.arrayBuffer()` on the entire selected media file just to place it in WASM memory.

## Publish with GitHub Pages

The repository includes a workflow that builds the fully embedded HTML and deploys it to GitHub Pages automatically.

1. Push the repository to GitHub as `htmlapps-media-inspector`.
2. Open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. Push to `main`, or manually run the deployment workflow from the Actions tab.
4. After a successful deployment, the app is available at `https://ttomohisa.github.io/htmlapps-media-inspector/`.

If Pages is not enabled yet, the workflow still builds and verifies the standalone artifacts and skips only the deployment step. Enable GitHub Actions as the Pages source, then re-run the workflow.

Each push to `main` rebuilds the standalone HTML from the pinned FFmpeg release assets, runs the repository checks, uploads the build artifacts, and publishes `dist/` only after those checks pass.

When a merge increases the version in `app.config.json`, GitHub Actions also verifies and packages the merged commit, creates its `vX.Y.Z` tag and publishes the four release downloads. Pull requests run the checks and prepare the downloads for review. [Release procedure](CONTRIBUTING.md#releasing)

## Development and build layout

```text
.
├─ src/index.template.html            # Application template
├─ app.config.json                    # App metadata, version, and output settings
├─ dependencies.json                  # Pinned FFmpeg WASM Builder release
├─ build-standalone.bat               # Windows build entry point
├─ build-standalone.ps1               # Single-HTML builder
├─ components/
│  ├─ confirm-dialog.html             # Reusable confirmation dialog reference
│  └─ mobile-bottom-bar.html          # Reusable smartphone bottom-bar reference
├─ scripts/
│  ├─ check-repository.ps1            # Repository-wide build validation
│  ├─ verify-standalone.ps1           # Standard HTML verification
│  ├─ build-self-extract.ps1          # Gzip self-extracting HTML builder
│  └─ verify-self-extract.ps1         # Self-extract verification
├─ dist/
│  ├─ index.html                      # Generated standalone application
│  ├─ index.self-extract.html         # Generated gzip self-extracting variant
│  └─ dependency-manifest.json        # Verified dependency information
├─ media-inspector.html               # Generated root copy of dist/index.html
└─ .github/workflows/
   ├─ build-standalone.yml            # Pull-request build validation
   └─ deploy-pages.yml                # Automatic Pages deployment from main
```

Do not edit generated HTML directly. Edit `src/index.template.html` and rebuild.

### Update the FFmpeg dependency

The app currently pins FFmpeg WASM Builder v1.2.0 and its `media-inspector` release asset in `dependencies.json`.

After changing the pinned version, rebuild the app. To discard the local package cache and download the release again:

```powershell
.\build-standalone.bat -ForceDownload
```

The build process automatically:

- Downloads `SHA256SUMS.txt` from the pinned Builder release
- Downloads `ffmpeg-wasm-media-inspector-v1.2.0.zip`
- Verifies the binary release archive SHA-256 before using it
- Confirms the matching corresponding-source archive is listed in the release checksum file
- Embeds `ffmpeg.js.gz` and `ffmpeg.wasm.gz` into the single HTML
- Records resolved release, archive hash, corresponding-source hash, and source URL in `dist/dependency-manifest.json`
- Rejects unexpected runtime external script, stylesheet, frame, CSS URL, or module references
- Verifies `connect-src 'none'`
- Generates `media-inspector.html` as the repository-root distribution copy
- Generates `dist/index.self-extract.html`
- Verifies that the self-extracting payload restores the standard HTML byte-for-byte

## Privacy and runtime network protection

The generated HTML is designed so inspection does not depend on a runtime server.

- Content Security Policy contains `connect-src 'none'`
- FFmpeg JavaScript and WebAssembly are embedded in the HTML
- Embedded gzip assets are expanded locally with `DecompressionStream`
- The selected media file is mounted locally with WORKERFS
- Media Doctor uses local browser APIs and local Blob URLs
- The generated JSON report stays in the browser unless you explicitly copy or save it
- Metadata-cleaned output is assembled locally from the selected file and downloaded only when you request it
- No analytics, telemetry, login, cloud storage, or remote fonts are used by the app

The GitHub Pages version requires an initial HTML request, but the media file you select and the inspection result are not transmitted by the app.

For use with the network completely disconnected, open the generated `dist/index.html` locally.

## Limitations

- Inspection support is limited to the demuxers and parsers enabled in the FFmpeg WASM Builder `media-inspector` profile.
- Corrupt, encrypted, or unsupported containers may fail to open.
- Some fields are unavailable when the container or stream does not store them.
- The inspection core does not decode frames, so information that requires full decoding is intentionally outside the scope of this app.
- If a file reports only a two-channel count without an explicit channel layout, the UI can show FFmpeg's canonical default `stereo`; the JSON marks that fallback with `channelLayoutInferred: true` and keeps the originally reported layout separately.
- Media Doctor is specific to the browser/device running the app and is not a cross-platform playback guarantee.
- Native playback support may change with browser, OS, or hardware updates even when the file itself does not change.
- Metadata cleaning is limited to MP4 / MOV / M4V / M4A / MP3 / FLAC / WAV; other formats remain inspection-only.
- Chapter content, codec bitstreams, and dedicated Data / telemetry stream payloads are preserved and may still contain titles, GPS, or device-specific information.
- RF64 metadata cleaning is not supported.
- The app does not repair media, transcode codecs, normalize audio, or overwrite the original file.
- The standard HTML uses `DecompressionStream('gzip')`; a current Chrome, Edge, Firefox, or Safari release is recommended.

## Dependencies

| Component | Version | License | Purpose |
| --- | ---: | --- | --- |
| FFmpeg WASM Builder `media-inspector` core | 1.2.0 | Generated core: LGPL-2.1-or-later | Local container and stream inspection |

The application source is separate from the generated FFmpeg core. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for redistribution details, the corresponding-source archive, and dependency licensing information.

## Contributing

Bug reports and feature proposals are welcome through GitHub Issues. See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidance.

## License

Copyright © 2026 ttomohisa

Application source is licensed under the [MIT License](LICENSE). The embedded generated FFmpeg core is distributed under its separate LGPL terms described in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

### Lifecycle regression tests

With Node.js and Playwright available, run `node --test scripts/test-inspection-lifecycle.cjs` after building. Set `PLAYWRIGHT_MODULE` to a Playwright module path if it is not installed in the normal Node resolution path, and `PLAYWRIGHT_CHANNEL` to choose the installed browser (default: `msedge`). The tests use synthetic media and controlled runtime scheduling, plus actual embedded WASM inspection in the self-extract artifact; no media is uploaded.

### Report regression checks

The repository check requires Node.js 20+ as well as PowerShell. It runs `scripts/test-report-exports.cjs` against the source, readable release, root release and decoded self-extract payload. Run `node scripts/test-report-exports.cjs` for the source-only checks. The same suite also covers technical text exports, safe filenames, missing/zero values, metadata exclusion, report availability and detected container labels. These tests double browser/clipboard/download/media boundaries; native clipboard, browser focus and real-media behavior still need browser QA.

Help and confirmation dialogs support short and zoomed screens: scroll inside the content, then use Close, Esc, or the backdrop to dismiss. The background page stays still while a dialog is open.


### Safe processing and cancellation

Inspection stays cancellable through the device playback check. Metadata removal and its verification also have a Cancel button. Processing errors stay visible; Analyze again or select a locally saved file to retry. The original is never overwritten.

Cleaning uses the detected container, correcting a mismatched extension on the saved copy. All output names have bounded Unicode-safe stems. Very complex metadata, malformed container boundaries, more than 100,000 boxes/chunks, over 64 MiB of MP4 zero-fill edits, or operations exceeding 90 seconds stop without a download. These conservative limits can also reject unusual valid media; they do not guarantee a fixed memory ceiling for every file. Ambiguous Matroska/WebM files rely on the device probe rather than a guessed WebM MIME.

## Version and licensing

In Help, open **About this app** for the version, UTC build time, full app license and source address. This works even in a saved HTML file with no connection. **Copy version info** copies only public build details. Input and filenames stay out of the clipboard. Review the separate credits and licenses for bundled software or assets.

## v1.1.1

Improve the contrast of inactive navigation labels on small screens.

## v1.1.2

Hidden media used for processing is skipped by screen readers.
