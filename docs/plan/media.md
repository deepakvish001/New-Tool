# media — audio and video tools

Metadata: `src/tools/media/meta.ts`. Category `media`. Helpers `src/tools/media/_*.ts` (e.g. `_audio.ts`: decode via `AudioContext.decodeAudioData`, render via `OfflineAudioContext`, WAV encoder, waveform drawing; `_video.ts`: video element helpers, MediaRecorder + canvas.captureStream re-encoding).

Libraries: `@breezystack/lamejs` (MP3 encoding), gifenc (GIF encoding), `@ffmpeg/ffmpeg` + `@ffmpeg/util` (heavy; core files are loaded from a CDN at runtime — only use for things the browser can't do natively, lazy-load on user action, show a clear "downloads ~30 MB encoder once" notice, and handle failure gracefully). Prefer native: WebCodecs (VideoEncoder/AudioEncoder when available), MediaRecorder, canvas, Web Audio.
Browser support varies: always feature-detect and show a friendly notice when something is unsupported (e.g. MP4 recording support differs by browser).

## Reference tools (must build all)
- `audio-inspector` — format, duration, sample rate, channels, bitrate estimate, ID3 tags (parse ID3v2 yourself for MP3), waveform. [accepts: audio]
- `audio-trimmer` — select region on waveform (drag handles), preview, fade in/out, export WAV/MP3. popular, featured
- `video-frames` — Video Frame Extractor — frames at a time or interval, PNG/JPG, ZIP
- `audio-waveform` — Waveform Viewer — zoomable waveform, export PNG
- `video-inspector` — Video Metadata — duration, resolution, frame rate estimate, tracks (parse MP4 boxes `moov/trak/mdhd/stsd` for codec, or use what the browser exposes)
- `video-thumbnails` — thumbnail grid/contact sheet from a video
- `video-to-gif` — Video to GIF — time range, fps, width, gifenc. popular, featured
- `audio-spectrogram` — spectrogram image (FFT), color maps, export PNG
- `extract-audio` — Extract Audio from Video — WAV/MP3 (decodeAudioData works on many MP4/WebM files), trim & fade options. popular
- `audio-volume` — Change Audio Volume (gain in dB, normalize option)
- `audio-fade` — Audio Fade In / Out
- `video-trim` — Trim Video — real-time re-encode via MediaRecorder (canvas/captureStream + audio), or ffmpeg stream copy when user opts in. popular
- `video-crop` — Crop Video — 1:1, 9:16, 4:5, 16:9, custom rectangle
- `video-compress` — Compress Video — lower resolution/bitrate re-encode
- `video-resize` — Resize Video
- `mute-video` — Remove Audio from Video
- `screen-recorder` — Screen Recorder — getDisplayMedia + optional mic, WebM/MP4 (whatever MediaRecorder supports), pause/resume, preview & download [requires: screen capture]. popular, featured
- `webcam-recorder` — Webcam Recorder [requires: camera]
- `voice-recorder` — Voice Recorder — mic, level meter, WebM/M4A or WAV/MP3 export [requires: microphone]. popular
- `webcam-photo` — Webcam Photo — countdown, mirror, filters, burst, download [also: images] [requires: camera]
- `audio-speed` — Change Audio Speed (with pitch change)
- `audio-tempo` — Change Tempo, keep pitch (implement WSOLA/overlap-add time stretch in `_stretch.ts`)
- `audio-pitch` — Pitch Shifter (semitones, keeps length: time-stretch + resample)
- `reverse-audio`, `normalize-audio` (peak & loudness-ish RMS), `remove-silence` (threshold, min duration), `stereo-to-mono` (and mono→stereo, swap channels)
- `audio-converter` — Audio Converter — to WAV / MP3 (lamejs) / WebM-Opus (MediaRecorder) where supported
- `audio-joiner` — Audio Joiner — concatenate several files in order, crossfade option
- `tone-generator` — sine/square/saw/triangle, frequency, volume, duration, export WAV [also: utilities]
- `noise-generator` — White / Pink / Brown Noise — play & export [also: utilities]
- `frequency-sweep` — sweep from f1 to f2 (linear/log), export WAV
- `binaural-beats` — carrier + beat frequency, presets
- `dtmf-generator` — phone keypad tones, sequence to WAV
- `metronome` — BPM, time signature, accent, tap tempo, precise Web Audio scheduling [also: utilities]
- `video-rotate` — Rotate / Flip Video
- `video-speed` — Change Video Speed
- `video-converter` — Video Converter — WebM or MP4, whatever the browser can encode (feature-detect), ffmpeg option for more formats
- (gif-maker is owned by images-b; gif-frames by images-a)

## NEW tools (isNew: true)
- `audio-to-mp3` — Audio to MP3 (lamejs), bitrate choice, batch
- `video-to-mp3` — Video to MP3 — extract audio track as MP3
- `audio-equalizer` — 10-band EQ with presets (bass boost, vocal, treble), preview, export
- `vocal-remover` — Karaoke / Vocal Remover — center-channel cancellation (explain limitations)
- `bpm-detector` — BPM Detector — tempo estimate from a song + tap tempo
- `guitar-tuner` — Tuner — pitch detection from the mic (autocorrelation), note & cents [requires: microphone]
- `mic-test` — Microphone Test — level meter, playback, device list [requires: microphone]
- `webcam-test` — Webcam Test — resolution, frame rate, mirror [requires: camera]
- `speaker-test` — Speaker Test — left/right/stereo test tones
- `sound-meter` — Sound Level Meter — approximate dB from the mic (uncalibrated; say so) [requires: microphone]
- `ringtone-maker` — Ringtone Maker — cut ≤ 30–40 s with fades, export MP3/M4R-compatible notice
- `audio-reverb` — Reverb / Echo effects (ConvolverNode with generated impulse, delay)
