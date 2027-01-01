# Media Inspector — App Specification

## Goal

Inspect common video/audio files locally and present technical media facts in a way that is useful to non-experts. For supported containers, create a new copy with personal metadata removed while keeping the original file unchanged.

## Primary flow

- Treat video streams marked `disposition.attachedPicture` as cover art in the UI and text export. Keep their original stream indices and JSON. Exclude cover images from playback selection, video FPS, the video count and the mobile Video shortcut.
- When the report has no audio or moving video, skip both browser checks and show a neutral “not applicable” diagnosis.
- Show detected format, duration and bitrate above primary video and audio specifications in Overview. Keep the measured values and qualifiers available without opening Tracks. On phones, also place a compact summary below the selected filename.
- Count plain `date` tags, including WAV creation dates, among privacy candidates. Show localized category counts before cleaning and after verified removal, without exposing their values in the result message.

1. The opening screen has one file picker with the green local-processing note right-aligned immediately above it at every width. Below it, list the fields available for inspection, offer a three-second PCM WAV sample, and give the formats that support metadata removal. The picker accepts all file types so that media with an unfamiliar extension is selectable. The sample and its date tag are generated locally when requested.
2. The app automatically starts the compact FFmpeg WASM Media Inspector runner.
3. The browser `File` is mounted through WORKERFS; the app does not call `File.arrayBuffer()` for the whole inspection input.
4. The runner writes `/report.json` containing format, stream, HDR, metadata, subtitle, chapter and audio information.
5. The app runs browser-side playback hints (`canPlayType()` and a local native media probe).
6. New reports open on Overview. Four keyboard-accessible tabs switch between Overview (including Media Doctor), Tracks, Remove metadata and Details. Only detected stream groups appear in Tracks. Each file starts with Overview selected.
7. For MP4 / MOV / M4V / M4A / MP3 / FLAC / WAV, the user can create a cleaned copy without re-encoding the audio/video payload. On smartphones, the clean/save action is exposed directly in the fixed bottom action bar; the filename editor remains in the cleaner section.
8. Before download, the cleaned copy is re-inspected with the same FFmpeg WASM inspector. If privacy-like metadata is still detected, the app warns instead of claiming complete removal.
9. User can copy or save the structured JSON report, or save a localized technical text summary from Overview, independently of metadata cleaning.

## Inspection cancellation and replacement

Cancel also applies while the embedded runtime is expanding. Cancel, source replacement, and page exit invalidate pending runtime preparation, Worker callbacks, and browser probe results. A cancelled Worker Promise settles, and obsolete work cannot terminate the current Worker or publish a report for the new source. The selected source can be inspected again after Cancel.

## JSON export and duration display

- Copy JSON snapshots the complete report text at the time of the click. A delayed clipboard rejection must never substitute a newer report or empty text.
- Only the latest copy request for the still-current inspection report may use fallback copying or show feedback. Replacement, reanalysis, reset and page exit invalidate old follow-up work; cancelling the replacement confirmation retains the current report and copy.
- A native clipboard write already in progress cannot be undone. Late completion must not overwrite feedback for another report or newer copy request.
- Fallback copying counts as successful only when the browser reports success. Failure shows a Japanese/English message suggesting Save JSON; temporary controls are always removed and connected previous focus is restored. Users may retry.
- Overview, stream and chapter times round the total duration to milliseconds before splitting hours/minutes/seconds. Missing, blank, non-finite, negative or unrepresentably large values display `—`; zero remains valid. Raw copied/saved JSON values are unchanged.

## Technical summary and container labels

- Overview provides **Save technical summary** / **技術情報の要約を保存** only after the current successful inspection report has finished publishing. Reset, reanalysis, cancellation, failure and page exit cannot export an obsolete report; cancelling replacement keeps the existing result available.
- Save a synchronous, local UTF-8 `text/plain;charset=utf-8` download with localized labels and one final newline. Use a sanitized source stem plus `-inspection-summary.txt`; remove path, control and direction-control characters, trim trailing dots/spaces, bound the stem to 180 UTF-8 bytes without splitting characters, and fall back to `media`.
- Include container, detected format, size, duration, total bitrate, stream count, and every stream's index, type and codec. Video adds profile, resolution, frame rate, pixel format and HDR classification. Audio adds sample format or bit depth, sample rate, channel count/layout and an inferred-layout qualifier when reported by the inspector.
- Qualify a known positive bitrate only for the runner's `container` or `estimated-from-size-duration` provenance. Do not infer a source for an unknown bitrate.
- Preserve valid zero durations/counts/sizes. Missing, blank, non-finite, negative or invalid technical values remain `—`; do not coerce them to zero.
- Exclude arbitrary metadata values, chapter titles, source filenames within the text, and Media Doctor playback claims. The download filename still derives from the original name; remind users to check it before sharing.
- Derive shared container labels from the detected format, never from filename extensions. Keep `MP4 / MOV` and `Matroska / WebM` families explicit, retain unfamiliar reported names, and show `—` when no format is reported.
- Keep raw JSON, inspection/cleaning lifecycle, parser, WASM, WORKERFS and cleaner routing unchanged. Download errors show localized feedback and permit retry.

## Required information

- Use reported values first. In Overview, Tracks and the technical summary, resolve missing video profile names from known H.264 or HEVC profile IDs. A profile alone does not establish the exact pixel format, color information or HDR status. Show the inspector's `sdr-or-unknown` classification as “SDR or unknown” in Overview and Tracks.
- If the audio sample format is missing, show the same positive bit depth as Overview in Tracks and the technical summary. Prefer raw bits per sample over coded bits. For numeric audio tags such as `[1][0][0][0]`, show the reported hexadecimal tag when available.
- Leave unavailable details unknown and keep the inspection JSON unchanged.

### Format
- container name / long name
- file size
- duration / start time
- total bitrate and whether it was reported or estimated
- stream / chapter / program / stream-group counts
- container metadata

### Video
- codec name / long name / FourCC
- profile / level / bitrate
- width / height
- frame rate
- pixel format
- sample aspect ratio
- field order
- color range / primaries / transfer / space / chroma location
- rotation
- HDR classification and available mastering/content-light/Dolby Vision/HDR10+ flags
- stream metadata / disposition

### Audio
- codec / profile / FourCC / bitrate
- sample rate
- channel count and layout
- whether a display layout was inferred from channel count
- sample format / bit depth fields / padding where available
- stream metadata / disposition

### Other
- subtitles and whether they are text or bitmap based
- other/data streams
- chapters
- raw report JSON
- runner / FFmpeg / Builder information

## Metadata cleaner

The cleaner is intentionally conservative about encoded media payloads and does not use the inspection-only FFmpeg core as a transcoder.

Supported save formats:
- MP4 / MOV / M4V / M4A: preserve box sizes and media payloads, clear movie/track/media creation/modification times, remove `meta` / user-data metadata and XMP-style metadata where recognized, and preserve playback-critical structures such as track matrices and codec configuration.
- MP3: remove leading ID3v2 plus trailing ID3v1 / APEv2 tags when present.
- FLAC: rebuild the metadata-block chain without Vorbis Comment and Picture blocks; FLAC audio frames are copied unchanged.
- WAV: rebuild RIFF/WAVE without common metadata chunks (`LIST/INFO`, BEXT, iXML, AXML, XMP, ID3, CART, DISP, EXIF); the `data` chunk is copied unchanged. RF64 cleaning is not enabled.

Cleaning rules:
- Always create a new Blob/File; never overwrite the selected source.
- Provide an editable output filename. Default to the source basename plus `_metadata-cleaned` while keeping the output extension fixed to the supported media format.
- Do not transcode or decode media frames.
- Preserve playback-critical information such as MP4 rotation matrices, HDR/color configuration and codec configuration.
- Preserve chapter content, codec bitstreams, and dedicated data/telemetry stream payloads. Those areas can contain titles, GPS or other device-specific information that this cleaner cannot safely remove without remuxing or rewriting stream payloads.
- Re-inspect the generated copy before download and warn if privacy-candidate metadata remains or verification fails.

## Media Doctor

Media Doctor is advisory. It must not claim guaranteed compatibility. It combines FFmpeg facts with:
- `HTMLMediaElement.canPlayType()` using a best-effort MIME/codec string
- a native browser load test against a local Blob URL
- explanatory rules for HEVC, ProRes, AC-3/E-AC-3/DTS/TrueHD, HDR, high bit depth/chroma, MKV, and rotation metadata

Use the reported pixel format to flag high bit depth or 4:2:2 / 4:4:4. If it is missing, use the primary video's profile (for example H.264 High 10 or HEVC Main 10) as a compatibility hint. The 8-bit formats `nv12` and `yuv420p` alone do not trigger this warning.

## Privacy and runtime constraints

- Runtime CSP includes `connect-src 'none'`.
- No selected-media upload.
- No telemetry.
- No remote runtime dependencies.
- Direct `file://` usage is supported.
- Inspection input uses WORKERFS.
- FFmpeg core runs inside a Blob Worker.
- FFmpeg release JavaScript and WASM are gzip-compressed and embedded into the standalone HTML.
- Metadata-cleaning output is assembled browser-side from slices of the selected `File`; no runtime network request is needed.

## Drop area appearance

Align the header, main content and visible footer to the same content width and horizontal padding before and after inspection. Start the opening screen with the file picker. Beside the format list, explain that supported files can be saved as a copy with metadata tags removed. Desktop users can click the open-file button or drop a file within its dashed boundary. On narrow screens make the button full width. Preserve visible keyboard focus and drag feedback. Keep the opening screen and results legible in tall portrait windows that use a desktop layout width.

## Mobile UX

After selecting a file, at widths up to 600px, show a safe-area-aware five-item fixed bottom navigation:
- File
- Doctor
- Video
- Audio
- Clean & save

Doctor / Video / Audio / Clean & save start disabled and become available after successful inspection; Video/Audio remain disabled when that stream type does not exist; Clean & save remains disabled for unsupported detected containers.

## Languages

Japanese and English are included in the same HTML. Default is automatic based on browser language. The accessible names of both dialog close buttons and the mobile navigation follow language changes.

## Version

App: 1.1.2
FFmpeg WASM Builder dependency: 1.2.0 / `media-inspector` profile

## Header consistency (v1.0.1)

- The header shows the app name. The desktop footer shows the version from `app.config.json`, MIT License, and a link to the Media Inspector repository.
- Help includes a collapsed About this app section with the version, UTC build timestamp, full MIT license, and FFmpeg WebAssembly license and source information.
- Show `完全ローカル処理` in Japanese and `Fully local processing` in English; preserve the more detailed privacy explanations.
- The language button shows the target language: `EN` in Japanese UI and `JA` in English UI. Its accessible name and title describe that target in the current UI language.
- Keep Help accessible names and titles localized, without resetting work when switching languages.

## Dialog viewport behavior

Help and confirmation dialogs remain within the current viewport at narrow widths and browser zoom. Their content scrolls without moving the header or background page. Close, Esc and backdrop dismissal preserve native modal focus restoration; normal page scrolling resumes after dismissal.

The metadata removal confirmation shows the output filename on a separate line and allows it to wrap on narrow screens.


## Safety and result ownership (v1.0.5)

- Keep all previous results hidden until the new source inspection and native check finish. Cancel remains available during the native check, which is detached on cancel or replacement.
- Cleaning eligibility follows detected container names, never filename extensions. Unknown or unsupported detected containers remain inspection-only. A mismatched extension is called out and the cleaned copy gets a matching extension and MIME type. MP4/MOV-family filenames retain a supported family extension.
- The `matroska,webm` demuxer family is not a specific WebM signal. Keep MIME support unknown for that ambiguous family and show an informational family note; the native device probe still runs.
- A cleaning operation owns its source, report, cancellation, reads and verifier. Cancel, page exit and stale completion cannot download a copy or publish obsolete feedback. Failed/aborted work never modifies the selected File.
- Inspection has a 90-second budget including embedded runtime preparation; any active worker is terminated at the deadline. Cleaning has a 90-second computation budget, excluding the user's save decision. Browser/OS file reads already underway may finish internally; their late bytes are discarded.
- Reports are limited to 4 MiB before leaving the worker, and 4,194,304 characters on the page, 1,000 streams, 10,000 chapters, 10,000 metadata entries and 65,536 characters per metadata key/value. These are conservative UI bounds, not a claim that all hostile media can be parsed within a fixed amount of memory.
- Cleaning permits at most 100,000 visited boxes/chunks across a job and 64 MiB total MP4 zero-fill edits. Existing FLAC (1,000 blocks) and MP3 (four leading ID3 tags) limits remain. Exceeding bounds is an error, never an invitation to download unverified output.
- Reject malformed MP4 user-data containers instead of blanking the whole container, which may contain preserved chapters. WAV cleanup requires a matching RIFF length and complete padded chunk boundaries; opaque trailing data is not rewritten.
- All output stems share the 180-byte UTF-8, Unicode-safe sanitizer, including control and direction-control removal. JSON content is unchanged.
- Source inspection failures remain visible beside the file, with retry through Analyze again or Another file.

## Informational footer on smartphones

At the existing 600px smartphone navigation breakpoint, hide only the informational page footer. Keep the functional bottom navigation and its actions unchanged. The existing local-processing label remains `Fully local processing` in English.

## UI symbol consistency (v1.0.6)

- Replace the local-processing lock with a decorative shield, preserving the existing Japanese/English privacy text.

- Keep the header controls visible at 320px, 360px and 390px. The version remains available in Help at those widths.

## Offline application information

- Keep the app title, language switch and Help in the header. Use the desktop footer for the version, the app license and the configured GitHub link. At 820 CSS pixels or less hide the informational footer, preserving controls and operational notices.
- Finish Help with a collapsed **アプリ情報 / About this app** section. Show the same release version, a UTC build timestamp and the original license. Keep the source address readable offline. A repository link opens only at the user's request.
- Copy only the public app name, version, build time, variant and source revision when available. If clipboard access fails, offer the same text for manual copying. Never read the clipboard or include file paths or user input in this operation.
- Test both languages with a keyboard, a narrow viewport and a clean offline browser. Verify the last line of the license is reachable, Escape closes Help and keyboard focus returns to the trigger.
- Keep `src/app-info.json` aligned with `LICENSE`, the repository configuration and the actual distributed components. The builder reads these files locally through `scripts/expand-app-info.ps1`. Review the original attribution, license, notice, applicable source and distribution terms before changing a component or its recorded digest. Bundled text hashes use UTF-8 without BOM, trimmed and with LF line endings.

## v1.1.1 — Interaction requirements

Improve the contrast of inactive navigation labels on small screens.

## v1.1.2 — Interaction requirements

Hidden media used for processing is skipped by screen readers.
