import type { SeoFile } from './types';

/** Extra page text for the audio and video tools. Every line describes the tool as built: change it when the tool changes. */
export default {
  'audio-trimmer': { title: 'MP3 Cutter and Audio Trimmer' },
  'ringtone-maker': {
    about:
      'Drop a song and the loudest 30 seconds are picked for you, which is often the chorus. Move the selection on the waveform, or choose 15, 20, 25, 30 or 40 seconds. A one-second fade in and a two-second fade out are already set, so the tone does not start or stop with a jolt. Save an MP3 for Android. For an iPhone you need an .m4r file, which the optional ffmpeg encoder makes after a one-time download of about 31 MB.',
    steps: [
      'Drop a song. The loudest part is selected on the waveform.',
      'Drag the selection to the part you like, or type exact start and end times.',
      'Press Play selection to listen, and adjust the fades.',
      'Download the MP3 for Android, or press Make iPhone .m4r.',
    ],
  },
  'audio-volume': {
    title: 'Increase MP3 Volume or Make It Quieter',
    about:
      'A voice note recorded too far from the phone, or a song that is much louder than the rest of a playlist: move the slider and compare the original with the result. Volume is measured in decibels. +6 dB doubles the signal, −6 dB halves it, and the range goes from −30 to +30. When you turn a file up a lot, the loudest peaks have no room left. The soft limiter, on by default, holds them back so they do not crackle.',
    faq: [
      { q: 'How much can I raise the volume before it sounds bad?', a: 'Look at Peak before. If it says −9 dB, you can add about 9 dB with no side effects. Beyond that the limiter squeezes the loud parts, which gets audible with large boosts.' },
      { q: 'The noise gets louder too. Can I avoid that?', a: 'No. Turning up a recording raises the voice and the background hiss by the same amount.' },
      { q: 'How do I bring several files to the same loudness?', a: 'Use Normalize Audio on each file with the same LUFS target. A fixed number of decibels does not make different recordings match.' },
    ],
  },
  'audio-fade': {
    title: 'Fade In and Fade Out Audio',
    about:
      'Music cut from a longer track starts and ends suddenly. A fade makes it rise from silence and die away at the end. Set each one from 0 to 20 seconds. The shaded parts on the waveform show how long they last. The S-curve suits most music, linear is an even ramp, and the other two rise faster or slower at the start. For background music under a video, try 1 second in and 3 seconds out.',
    faq: [
      { q: 'Can I fade out only the end?', a: 'Yes. Set Fade in to 0 and leave Fade out at the length you want.' },
      { q: 'Can I fade one song into the next?', a: 'That is a crossfade and needs two files. Audio Joiner has a crossfade setting for it.' },
      { q: 'What happens if both fades are longer than the file?', a: 'They are shortened in proportion so that together they fill the file and do not overlap.' },
    ],
  },
  'normalize-audio': {
    title: 'Normalize Audio Volume (LUFS or Peak)',
    about:
      'Bring a recording to a known level. Loudness in LUFS follows how loud something sounds over its whole length, so it is the right choice for podcasts, lessons and music for streaming. Presets cover −14, −16 and −23 LUFS. Peak mode only sets the single loudest moment, for instance to −1 dB, and keeps the dynamics as they are. The figures before and after are shown for loudness, peak and RMS.',
    faq: [
      { q: 'LUFS or peak: which one should I use?', a: 'Use LUFS when files must sound equally loud one after the other. Use peak when you only want the full range without clipping, for example before editing.' },
      { q: 'Why does the result not reach my LUFS target exactly?', a: 'A limiter holds the peaks below the ceiling, −1 dB by default. If a quiet file with sharp peaks needs a big boost, the limiter takes some of it back.' },
      { q: 'Does this even out loud and quiet parts inside one file?', a: 'Not really. The whole file is turned up or down by one amount, and only the highest peaks are held back. Two speakers at different levels stay different.' },
    ],
  },
  'reverse-audio': {
    about:
      'Flip a recording so that it plays from the end to the beginning. People use it for sound effects, for a swelling cymbal or piano note that leads into a beat, for checking what a song seems to say backwards, or for the game of singing a phrase in reverse. The file is reversed as soon as you drop it. Play the original and the result, then save. Length, pitch and loudness stay the same.',
    faq: [
      { q: 'How does the reverse singing game work?', a: 'Record a phrase, reverse it, and learn to copy the strange sounds. Record yourself copying them and reverse that recording: if you did it well, the original phrase comes back.' },
      { q: 'Can I reverse only one part of a song?', a: 'Not in one step. Cut the part out with the Audio Trimmer, reverse it here, and put the pieces together with the Audio Joiner.' },
      { q: 'If I reverse it twice, do I get the original back?', a: 'Yes, the sound is the same. Save as WAV in between, because MP3 loses a little quality each time it is saved.' },
    ],
  },
  'remove-silence': {
    title: 'Remove Silence from Audio',
    about:
      'Shorten a lecture, interview or voice-over by cutting the pauses. Anything quieter than −45 dB for longer than 0.6 seconds counts as silence, and the parts that will go are shown in red on the waveform. A little silence, 0.15 seconds, is kept on each side of the speech so words do not run together. A two-second pause therefore shrinks to about 0.3 seconds. You can also trim only the start and end.',
    faq: [
      { q: 'It does not find my pauses. What should I change?', a: 'The room noise is probably louder than the threshold. Raise the threshold, for example from −45 to −35 dB, until the pauses turn red.' },
      { q: 'Words are being cut off. How do I stop that?', a: 'Lower the threshold, or raise Keep around speech to 0.25 seconds. Soft word endings are often taken for silence.' },
      { q: 'Does it remove background noise as well?', a: 'No. It removes stretches of time, not hiss or hum under the voice.' },
    ],
  },
  'stereo-to-mono': {
    about:
      'Voice recordings often need only one channel, and some phone systems and old devices accept nothing else. Mixing to mono blends left and right. If a microphone was plugged in wrongly and the voice is only in one ear, keep just that channel, or choose Mono to stereo to hear it on both sides. You can also swap left and right, or flip the phase of the right channel when a recording sounds hollow. Both channels are drawn so you can see the problem.',
    faq: [
      { q: 'The sound comes from one earphone only. How do I fix it?', a: 'See which channel shows a waveform. Keep left channel only, or right, gives you a mono file that plays in both ears.' },
      { q: 'Does mono make the file smaller?', a: 'A WAV becomes half the size. An MP3 at the same bitrate stays the same size, so choose a lower bitrate as well.' },
      { q: 'Why did part of the music get weaker in mono?', a: 'Some sounds are opposite in left and right and cancel out when mixed. Keep one channel only instead of the mix.' },
    ],
  },
  'vocal-remover': {
    title: 'Remove Vocals from a Song (Karaoke)',
    about:
      'Make a sing-along version of a song. In most studio mixes the lead singer sits exactly in the middle, so the tool compares left and right and takes away what is the same in both. It needs a true stereo file: a mono recording gives nothing to compare. Try the spectral mode first, then the classic one, and keep whichever sounds better. Lower Strength if the music turns watery. Isolate does the opposite and keeps the centre.',
    steps: [
      'Drop a stereo song. It is processed once with the default settings.',
      'Compare Play original and Play result.',
      'Try the other mode, a lower Strength, or a different Keep bass value, and press Process again.',
      'Save the version you like best as WAV or MP3.',
    ],
  },
  'audio-reverb': {
    title: 'Add Reverb or Echo to Audio',
    about:
      'Give a dry recording some space. Reverb imitates a room and blurs the sound together. Echo repeats it after a gap. Start with a preset such as Small room, Hall, Cathedral or Slapback, then set the reverb time or the delay and how much of the effect is mixed in. For speech, 10 to 20% is usually enough, since more makes words hard to follow. The file gets a little longer so the last sound can ring out.',
    faq: [
      { q: 'How do I make a slowed and reverb version of a song?', a: 'Use Change Audio Speed at about 0.85× and save as WAV. Then add the Hall preset here.' },
      { q: 'Can I remove echo from a recording with this?', a: 'No, it only adds the effect. Reverb that was recorded in a room cannot be taken out here.' },
      { q: 'How do I match an echo to the beat?', a: 'Divide 60,000 by the BPM to get one beat in milliseconds. At 120 BPM that is 500 ms, so set the delay to 500, or 250 for half a beat.' },
    ],
  },
  'audio-speed': {
    title: 'Speed Up or Slow Down Audio',
    about:
      'Speed and pitch move together here, like a record played at the wrong setting. Faster sounds higher, slower sounds deeper. That is the sound of nightcore edits (about 1.25×) and slowed songs (about 0.85×). The range is 0.25× to 4×. At 1.25× a four-minute track lasts 3:12 and rises by almost four semitones, and both numbers are shown next to the result. If the voice has to stay natural, use Change Tempo instead.',
    faq: [
      { q: 'How do I speed up a lecture without the chipmunk voice?', a: 'Use Change Tempo (Keep Pitch). It makes speech faster while the voice stays at its normal height.' },
      { q: 'What speed is nightcore or slowed?', a: 'There is no fixed rule. Nightcore is often between 1.2× and 1.3×, and slowed versions between 0.8× and 0.9×.' },
      { q: 'Can I undo the change later?', a: 'Roughly, by using the opposite speed: 0.8× undoes 1.25×. Some very high or low sounds may be lost, so keep the original file.' },
    ],
  },
  'audio-tempo': {
    title: 'Slow Down Music Without Changing Pitch',
    about:
      'Slow a guitar solo to 50% to learn it, stretch a song to a dance count, or speed up a long talk, all in the original key. Set the tempo as a percentage from 25 to 300, or type the original and target BPM. Going from 120 to 90 BPM is 75%, and a three-minute song then lasts four minutes. Small changes sound clean. Very slow settings add a slight flutter, mostly on drums and full mixes.',
    steps: [
      'Drop a song or recording.',
      'Set the tempo in percent, or switch to BPM and enter the original and target tempo.',
      'Press Apply tempo and listen to the result.',
      'Save as WAV or MP3.',
    ],
    faq: [
      { q: 'I do not know the BPM of my song. How do I find it?', a: 'Drop the song into the BPM Detector, or tap along with it there. You can also skip BPM and use the percentage.' },
      { q: 'Why does it sound grainy at 50%?', a: 'The tool overlaps short slices of sound to fill the extra time, and sharp hits such as drums can be heard twice. Settings from about 75% to 130% sound the most natural.' },
    ],
  },
  'audio-pitch': {
    title: 'Change the Key or Pitch of a Song',
    about:
      'Move a backing track to a key you can sing, or make a voice deeper or higher, without changing how long the file lasts. One semitone is the step from one piano key to the very next, or one fret on a guitar. The slider covers an octave in each direction, with fine tuning in cents. From C to D is +2, from G to E is −3. One to three steps usually sound natural. With larger shifts, voices take on a cartoon-like or giant-like tone.',
    faq: [
      { q: 'How many semitones is it from one key to another?', a: 'Count the steps in C, C#, D, D#, E, F, F#, G, G#, A, A#, B. From A to C is 3 up, or 9 down.' },
      { q: 'Can I tune a song to 432 Hz?', a: 'Yes. Set Semitones to 0 and Fine tune to −32 cents, which moves A from 440 Hz to about 432 Hz.' },
      { q: 'Why does the singer sound odd after a big shift?', a: 'Everything moves together, including the character of the voice. For a singer, try to stay within three semitones.' },
    ],
  },
  'audio-equalizer': {
    about:
      'Ten sliders, from 31 Hz to 16 kHz, each raise or lower one part of the sound by up to 12 dB while the music plays. Muddy speech gets clearer if you cut around 250 Hz and lift 2 to 4 kHz a little. A thin recording gains body around 125 Hz. Presets such as Bass boost, Vocal boost and Voice / podcast give a starting point. Tick Bypass to check that your version really is better than the original.',
    steps: [
      'Drop an audio file and press Play.',
      'Choose a preset, or drag the sliders while you listen. Double-click a slider to set it back to zero.',
      'Tick Bypass now and then to compare with the original.',
      'Choose WAV or MP3 and press Download.',
    ],
    faq: [
      { q: 'Which slider is bass and which is treble?', a: 'Bass is on the left, 31 to 125 Hz. Voices sit mostly between 250 Hz and 4 kHz. Treble is 8 and 16 kHz.' },
      { q: 'Why does boosting everything not sound better?', a: 'Raising all sliders only makes the file louder until the limiter steps in. Lowering what bothers you usually works better than raising the rest.' },
      { q: 'Why can I not hear the 31 Hz slider?', a: 'Phone and laptop speakers cannot play such low notes. Use headphones or larger speakers to judge the bass.' },
    ],
  },
  'audio-joiner': {
    title: 'Merge MP3 and Audio Files into One',
    about:
      'Put several recordings, songs or voice notes into one file. MP3, WAV, M4A and others can be mixed: everything is brought to the same sample rate first. Drag the rows into order, or use the arrows. Then decide how the parts meet, either cut straight, with up to 5 seconds of silence, or blended with a crossfade of up to 8 seconds. Match loudness is worth ticking when the files come from different phones or albums.',
    steps: [
      'Add two or more audio files.',
      'Drag the rows or use the arrows to set the order.',
      'Choose a crossfade or a gap, and tick Match loudness if some files are quieter.',
      'Press Join files, listen, and download the result.',
    ],
    faq: [
      { q: 'How do I put two songs on top of each other?', a: 'This tool plays them one after the other. To mix a voice over music, use Audio Mixer (Overlay).' },
      { q: 'How many files can I join?', a: 'There is no set number, but all of them are unpacked in memory. On a phone, join very long recordings in smaller groups.' },
      { q: 'Does joining MP3 files lose quality?', a: 'The files are decoded and saved again, so an MP3 result loses a little. Choose WAV, or MP3 at a high bitrate, if you plan to edit further.' },
    ],
  },
  'audio-converter': {
    about:
      'Convert a batch of recordings to MP3, WAV or Opus, all with the same settings. MP3 plays almost everywhere, WAV is for editing, and Opus sounds good at small sizes. As a guide, one minute of stereo at CD quality is about 10 MB as WAV and 1.4 MB as MP3 at 192 kbps. M4A, FLAC and OGG are offered too, through an optional engine that downloads about 31 MB once. For speech, mono and 16 kHz save a lot of space.',
    steps: [
      'Drop one or more audio files. Videos work too, and only their sound is used.',
      'Choose the format, then the bitrate for MP3 or the bit depth for WAV.',
      'Change sample rate and channels only if someone asked for them.',
      'Press Convert and download the files, or all of them as a ZIP.',
    ],
    faq: [
      { q: 'Does converting MP3 to WAV or FLAC improve the sound?', a: 'No. What MP3 threw away does not come back. The file gets much larger but sounds the same.' },
      { q: 'What does the 16 kHz sample rate do?', a: 'It keeps sound up to about 8 kHz, which is enough for clear speech and is what many speech recognition systems expect. Music sounds dull with it.' },
      { q: 'Why can my file not be read?', a: 'Your browser may not support its format. AMR call recordings and WMA files are common cases. Try another browser, or make the recording again in a common format.' },
    ],
  },
  'audio-to-mp3': {
    title: 'Convert WAV, M4A or FLAC to MP3',
    about:
      'Make MP3 files from WAV, M4A, FLAC, OGG, Opus or AIFF, one or many at a time. It helps when a car stereo, an older player or an upload form accepts nothing but MP3. Choose from 64 to 320 kbps. 128 is fine for speech, 192 suits most music, and 320 is for listening closely. An hour of audio at 128 kbps comes to about 58 MB. Several files download together as a ZIP.',
    faq: [
      { q: 'Does M4A to MP3 lose quality?', a: 'A little, because both formats leave out detail and the sound is compressed a second time. At 192 kbps or more most people will not notice.' },
      { q: 'Are the song title and cover art kept?', a: 'No, the new MP3 has only the sound. Add title, artist and cover again with the MP3 Tag Editor.' },
      { q: 'Is a higher bitrate always better?', a: 'Not if the source is already small. A 96 kbps voice note saved at 320 kbps only becomes a bigger file.' },
    ],
  },
  'video-to-mp3': {
    title: 'MP4 to MP3: Video to MP3 Converter',
    about:
      'Keep just the sound of a video: a recorded lecture to hear on the way to work, a song from a family function, or an interview to type out. Drop one or several MP4, WebM or MOV files and choose the bitrate. For talks, set Channels to Mono and 64 or 96 kbps, and an hour takes 29 or 43 MB. The whole soundtrack is converted. If you want only a part of it, use Extract Audio from Video.',
    faq: [
      { q: 'Can I paste a link to an online video?', a: 'No. It works with video files you have on your device, not with web addresses.' },
      { q: 'It says the audio could not be decoded. What can I do?', a: 'The video may have no sound, or use a sound format your browser cannot read, which happens with some MKV and AVI files. Extract Audio from Video has a second method that records the sound while the video plays.' },
      { q: 'How large can the video be?', a: 'Files over 1.5 GB are refused, because the whole file has to fit in memory. Phones run out earlier, so trim very long videos first.' },
    ],
  },
  'audio-inspector': {
    title: 'Check Audio Bitrate, Codec and ID3 Tags',
    about:
      'Find out what an audio file really is before you upload, print or complain about it. The report lists format, codec, length, sample rate, channels, bit depth and bitrate, plus title, artist and cover art when the file has them. It also measures the sound: peak, loudness in LUFS, clipped samples and silence at the start and end. That tells you quickly whether a recording is too quiet or distorted. The cover can be saved as a picture.',
    faq: [
      { q: 'How can I tell if a WAV or FLAC was made from an MP3?', a: 'Not from the listed format, which only shows the current container. Open the file in Audio Spectrogram: a sharp cut-off around 16 to 20 kHz is a hint that it was compressed before.' },
      { q: 'What are clipped samples?', a: 'Moments where the sound hit the maximum level and was cut flat. A handful is harmless, thousands usually mean audible distortion.' },
      { q: 'Can I edit the tags here?', a: 'No, this page only reads them. Use the MP3 Tag Editor to change title, artist or cover.' },
    ],
  },
  'audio-waveform': {
    title: 'Audio Waveform Image Maker (PNG, SVG)',
    about:
      'Turn a song, a voice message or the first word of a child into a picture of its sound wave. Choose bars, a mirrored shape or the classic look, set the colours, and export a PNG with a transparent background or an SVG that can be printed at any size. To draw only a short part, zoom in on the waveform and set Range to Current zoomed view. Seconds of speech make a more distinct shape than a full song.',
    steps: [
      'Drop an audio file. Its waveform appears and can be played.',
      'Zoom in if you want a picture of only one part, and set Range to Current zoomed view.',
      'Choose the style, colours and size. The picture below updates by itself.',
      'Press PNG for a picture or SVG for a file that scales without blur.',
    ],
    faq: [
      { q: 'What size should I use for printing?', a: 'SVG has no fixed size, so it is the best choice for posters, engraving and cutting. For PNG, 4000 pixels wide is enough for a print of about 34 cm at 300 DPI.' },
      { q: 'Can I get a moving waveform for a video?', a: 'This tool makes still pictures. Audio Visualizer creates a video with a moving waveform or bars.' },
      { q: 'Why does my song look like a solid block?', a: 'Many modern songs are loud from start to end. Zoom in to a few seconds, or use wider bars with a gap.' },
    ],
  },
  'audio-spectrogram': {
    about:
      'A spectrogram shows which frequencies are present at each moment: time runs from left to right, pitch from bottom to top, and brighter means louder. Use it to look at bird calls or speech, to find a hum or whistle in a recording, or to see at what frequency a music file stops. A small FFT size shows sharp clicks in time, a large one separates close notes. The picture, with or without axes, can be saved as PNG.',
    faq: [
      { q: 'Which scale should I choose: log, mel or linear?', a: 'Log gives music and low notes enough room. Mel is close to how we hear and suits speech. Linear is best for spotting where high frequencies are cut off.' },
      { q: 'What does a horizontal line across the picture mean?', a: 'A steady tone, such as mains hum near 50 or 60 Hz, or a whistle from electronics. Read its height on the axis to get the frequency.' },
      { q: 'The picture is almost black. What can I do?', a: 'The recording is quiet. Raise Dynamic range to show weaker sounds, or normalize the audio first.' },
    ],
  },
  'bpm-detector': {
    title: 'BPM Finder: Detect the Tempo of a Song',
    about:
      'Drop a song to get its tempo in beats per minute, to match two tracks, plan a run or a dance, or set a metronome. The tool listens for regular hits, so music with drums works best. Tick the click track and press Play: clicks on the beat confirm the result. In long songs, only the middle two and a half minutes are analysed. Next to it is a tap button for live music or songs you cannot open as a file.',
    steps: [
      'Drop a song and wait for the analysis.',
      'Press Play with the click track on. The clicks should land on the beat.',
      'If they feel twice as fast or half as fast, choose the matching BPM below the number.',
      'No file at hand? Press the Tap button at least 4 times in time with the music.',
    ],
    faq: [
      { q: 'Why does it show 70 when the song is 140 BPM?', a: 'Both numbers fit the same pattern of beats, and even people disagree on which to count. Pick the one that matches how you would clap.' },
      { q: 'Does it work with slow songs or classical music?', a: 'Less well. Without steady drums, or when the tempo drifts, the confidence is low. Tapping along gives a better number there.' },
    ],
  },
  'tone-generator': {
    title: 'Frequency and Tone Generator (Hz)',
    about:
      'Play one steady tone between 1 Hz and 22,000 Hz. Type a number, drag the slider or pick a note: 440 Hz is the A used for tuning, 1,000 Hz is a common test tone. A sine wave is the purest sound, while square and sawtooth buzz. The balance control sends the tone to one ear, which helps when testing headphones. Any tone can be saved as a WAV or MP3 of up to 10 minutes. Start with the volume low.',
    steps: [
      'Turn your device volume down before you begin.',
      'Type a frequency, drag the slider or choose a musical note.',
      'Pick sine, square, sawtooth or triangle and press Play.',
      'To keep the tone, enter a duration and download it as WAV or MP3.',
    ],
    faq: [
      { q: 'Why can I not hear 17,000 Hz?', a: 'Hearing of high tones fades with age, and many small speakers barely play them. If you hear nothing, do not turn the volume up: the sound may still be loud for others and for animals.' },
      { q: 'Can I use this as a hearing test?', a: 'Only out of curiosity. Speakers and headphones differ too much for a real result, so see an audiologist if you are worried.' },
      { q: 'Why does the tone on my phone disappear below 200 Hz?', a: 'Phone speakers are too small for low notes. Use headphones or a larger speaker.' },
    ],
  },
  'noise-generator': {
    title: 'White Noise Generator: Pink, Brown, Blue',
    about:
      'Steady noise covers sounds that would wake or distract you, such as traffic, voices or a neighbour’s TV. White is a bright hiss. Pink is softer, like steady rain. Brown is a deep rumble. Blue and violet are sharp and mostly used for testing. Set the volume and a sleep timer from 5 minutes to 8 hours. The noise fades in when it starts and fades out when the time is up. You can also save up to 30 minutes as a file.',
    steps: [
      'Pick a colour of noise and press Play.',
      'Set the volume just high enough to cover the sound that bothers you.',
      'Choose a sleep timer if it should stop by itself.',
      'To use it without this page, enter a length and download an MP3 or WAV.',
    ],
    faq: [
      { q: 'Which noise is best for sleep?', a: 'That is a matter of taste. Many people find pink or brown noise more pleasant than white because it hisses less. Try each for a few minutes.' },
      { q: 'Will it keep playing when my phone locks?', a: 'That depends on the phone and browser, and some stop pages in the background. Download an MP3 and play it in your music app to be sure.' },
      { q: 'Is it safe for a baby’s room?', a: 'Keep it quiet, place the device well away from the cot, and use the timer. Ask your doctor if you are unsure.' },
    ],
  },
  'frequency-sweep': {
    title: 'Sine Sweep Generator: 20 Hz to 20 kHz',
    about:
      'A sweep glides from one frequency to another, and the current value is shown while it plays. With 20 Hz to 20 kHz you can hear where a speaker starts and stops working, and whether some notes jump out or make a shelf rattle. Presets cover the full range, bass only, high tones and the speech band. Logarithmic gives each octave the same time and suits listening. Linear is common for measurements. Save it as WAV to use with other equipment.',
    steps: [
      'Choose a preset, or type the start frequency, end frequency and duration.',
      'Leave the sweep on Logarithmic for listening tests.',
      'Press Play sweep at a low volume and watch the frequency counter.',
      'Download a WAV or MP3 if you need the sweep elsewhere.',
    ],
    faq: [
      { q: 'How do I find what rattles in my room or car?', a: 'Use the bass preset, 20 to 200 Hz over 15 seconds, and note the number when the buzz begins. Then hold that frequency with the Tone Generator while you look for the loose part.' },
      { q: 'Can a sweep damage my speakers?', a: 'Loud, very low or very high tones can. Keep the volume modest, above all with small speakers.' },
    ],
  },
  'binaural-beats': {
    about:
      'Each ear gets its own tone, and the small difference between them is heard as a slow pulse. With a carrier of 200 Hz and a beat of 6 Hz, the left ear gets 197 Hz and the right ear 203 Hz. Presets run from delta at 2 Hz to gamma at 40 Hz. Add pink or brown noise if the bare tones are tiring. The effects on sleep or focus differ from person to person and are not proven, so treat it as a sound to relax to.',
    steps: [
      'Put on stereo headphones and set a low volume.',
      'Choose a preset, or set the beat frequency and carrier tone yourself.',
      'Add background noise and a timer if you like, then press Play.',
      'Enter a length and download the file to listen elsewhere.',
    ],
    faq: [
      { q: 'Does it work with speakers?', a: 'No. Both tones mix in the air before they reach you, so you hear an ordinary wobble. Each ear needs its own tone, which only headphones provide.' },
      { q: 'Who should not use it?', a: 'Do not use it while driving or working with machines. If you have epilepsy or another health condition, ask a doctor first.' },
      { q: 'Should I save it as MP3 or WAV?', a: 'WAV keeps the two channels exact. MP3 at 192 kbps or more is fine for normal listening and far smaller.' },
    ],
  },
  'dtmf-generator': {
    title: 'Phone Keypad Tones (DTMF) Generator',
    about:
      'Every key on a phone makes two tones at once, one for its row and one for its column. The 5 is 770 Hz plus 1336 Hz. Press the keys here to hear them, or type a sequence and play it back with your own tone length and gap. A comma adds a pause, handy for menus that need a moment. The A, B, C and D keys, which normal phones lack, are included. Save the sequence as WAV or MP3 for testing a phone menu or for sound design.',
    steps: [
      'Press the keys on screen, or type digits, * and # into the Sequence box.',
      'Put a comma where a pause is needed.',
      'Set the tone length, the gap and the volume, then press Play sequence.',
      'Save the sequence as WAV or MP3.',
    ],
    faq: [
      { q: 'Can I dial a number by holding this to a phone?', a: 'It can work on landlines that accept tone dialling and in phone menus, if the speaker is clear and the room is quiet. Mobile phones do not dial from sound.' },
      { q: 'The menu does not recognise my tones. What can I change?', a: 'Raise the tone length and the gap to 200 ms or more and avoid distortion from a very high volume.' },
    ],
  },
  'speaker-test': {
    title: 'Left and Right Speaker Test',
    about:
      'Check new headphones, earbuds, a car system or a pair of speakers in a minute. Press Left and Right to hear whether each side works and whether they are swapped. The stereo sweep should move smoothly from one side to the other. The phase test tells you if one speaker is wired the wrong way round, a common reason for thin bass. A bass sweep from 20 to 200 Hz brings out rattles, and the full range shows where sound fades out.',
    steps: [
      'Set a comfortable volume on your device.',
      'Press Left, then Right, and check that each one comes from the correct side.',
      'Run the stereo sweep and compare the two phase tests.',
      'Finish with the bass sweep and listen for buzzing.',
    ],
    faq: [
      { q: 'Both sides play when I press Left. Why?', a: 'Your device is mixing the sound to mono. Look for a mono audio setting under accessibility, or for a phone or Bluetooth speaker that has only one channel.' },
      { q: 'What should the phase test sound like?', a: 'In phase should sound full and come from the middle. If the out of phase version sounds fuller, swap the plus and minus wires on one speaker.' },
      { q: 'I hear nothing at the start of the bass sweep. Is my speaker broken?', a: 'Probably not. Small speakers cannot play the lowest notes, and many only become audible around 80 Hz or higher.' },
    ],
  },
  'webcam-recorder': {
    about:
      'Record a short video message, a practice interview or a lesson with your webcam or phone camera. Pick the camera and microphone, choose 480p, 720p or 1080p, and pause whenever you need a break. Each take is listed below the preview, so you can try again and keep the best one. At the Good setting, 4 Mbps, a minute takes about 30 MB. Recordings are held in this tab only: download the ones you want before you close it.',
    steps: [
      'Press Turn on camera and allow access to the camera and microphone.',
      'Choose resolution, quality and format, and look at the level meter while you speak.',
      'Press Start recording. Use Pause and Resume as you like, then Stop.',
      'Play the take below and download it.',
    ],
    faq: [
      { q: 'Why is my video mirrored in the preview but not in the file?', a: 'A mirrored preview feels natural, like a mirror. The recording shows you the way others see you, so text on your shirt is readable. Untick Mirror preview to see it that way too.' },
      { q: 'Will I get an MP4 or a WebM file?', a: 'The Format list shows what your browser can record. WebM is chosen first when it is available, so pick MP4 if it is listed and you need it. Otherwise convert the file with the Video Converter.' },
      { q: 'How long can I record?', a: 'The recording is kept in memory until you download it, so the limit is your device. For long talks, stop now and then and save each part.' },
    ],
  },
  'webcam-photo': {
    title: 'Take a Photo with Your Webcam',
    about:
      'Take a quick profile picture, a photo of a document or a few silly ones with filters. Set a timer of 3, 5 or 10 seconds so you can sit back, or take up to 10 shots in a row and keep the best. The camera starts at 1280 × 720. Choose Full HD or Highest available for a larger picture, if your camera can do it. Mirror is on at first, which flips writing, so turn it off when you photograph a card or a page.',
    steps: [
      'Press Turn on camera and allow access.',
      'Choose a resolution, and a filter, timer or burst if you want one.',
      'Press Take photo, or use the space bar.',
      'Download single photos from the list, or all of them as a ZIP.',
    ],
    faq: [
      { q: 'Can I use it for a passport or exam photo?', a: 'You can take the picture here, but a webcam is often not sharp enough and the size rules are strict. Turn the mirror off, use even light and a plain wall, then set the exact size and KB with a passport photo tool.' },
      { q: 'Why is my picture dark or grainy?', a: 'Webcams need a lot of light. Face a window or lamp, and do not sit with the light behind you.' },
      { q: 'The camera does not start. What should I check?', a: 'Close other programs that may be using it, such as a video call. Then check that the browser is allowed to use the camera.' },
    ],
  },
  'mic-test': {
    title: 'Mic Test: Check Your Microphone Online',
    about:
      'Check your microphone before a call, an online exam or an interview. Press the button, say a few words and watch the level bar and the wave. Within seconds you read whether you can be heard, are too quiet or almost too loud. Then record five seconds and play them back to hear what others hear. If you have several microphones, the list shows which one the browser is using, the usual cause when nothing moves.',
    steps: [
      'Press Test my microphone and allow access.',
      'Speak normally and watch the bar. It should move into the green and stay out of the red.',
      'Press Record 5 seconds and play back to hear yourself.',
      'If nothing moves, choose another microphone from the list.',
    ],
    faq: [
      { q: 'The test works, but nobody hears me in my call. Why?', a: 'The call app is probably set to another microphone, or you are muted there. Pick the same device in the app’s audio settings.' },
      { q: 'Why does the bar not move at all?', a: 'Look for a mute switch on the headset, then check that the right input is selected and its level is not at zero in your system settings. Also check that the browser is allowed to use the microphone.' },
      { q: 'What do echo cancellation and noise suppression change?', a: 'They clean up the sound for calls. Turn them off to hear the raw microphone, or when music sounds choppy.' },
    ],
  },
  'webcam-test': {
    title: 'Camera Test: Check Your Webcam',
    about:
      'See whether your camera works and what it really delivers before an online class, exam or interview. Next to the live picture you find the resolution, the shape of the image, and the frame rate both as reported and as measured each second. Ask for 720p, 1080p or 4K to find out whether the camera can do it. The list on the side shows other abilities your browser reports, such as zoom, focus or a light. A snapshot can be saved too.',
    steps: [
      'Press Test my camera and allow access.',
      'Check the picture, then read the resolution and the measured frame rate.',
      'Choose a higher resolution to see if your camera supports it.',
      'Have more than one camera? Switch under Device.',
    ],
    faq: [
      { q: 'Why does it show 720p when I asked for 1080p?', a: 'The camera cannot do more, or another program is holding it at a lower setting. The page asks for a size and shows what the camera answers with.' },
      { q: 'Why is the measured frame rate only 15 fps?', a: 'Many webcams slow down in dim light to catch more of it. Turn on a lamp and see whether the number rises.' },
      { q: 'I see a black picture. What is wrong?', a: 'Check for a privacy cover over the lens, a camera key on a laptop, or another app that is using the camera.' },
    ],
  },
  'sound-meter': {
    title: 'Decibel Meter: Measure Noise in dB',
    about:
      'Use the microphone to get an idea of how loud a room, street or machine is. You see the current level, minimum, average and maximum, and a graph of the last 60 seconds. Phone and laptop microphones are not measuring instruments, and readings can be off by 5 to 10 dB. They are good for comparing, such as window open against window closed. If you can borrow a real meter, set the calibration offset so both show the same value.',
    steps: [
      'Press Start measuring and allow the microphone.',
      'Hold the device still, with nothing covering the microphone.',
      'Keep dB(A) for everyday noise. Choose Slow if the number jumps too much.',
      'Press Reset min / avg / max before each new measurement.',
    ],
    faq: [
      { q: 'Can I use the reading for a noise complaint?', a: 'Not as proof. It is an estimate from an uncalibrated microphone. It can help you note when it is loud, but an official measurement needs a certified meter.' },
      { q: 'What is the difference between dB(A) and dB(Z)?', a: 'dB(A) turns down very low and very high tones, much as our ears do, and is used for most noise limits. dB(Z) counts all frequencies the same, so bass and engine rumble read higher.' },
      { q: 'How loud is too loud?', a: 'Long exposure to levels of about 85 dB(A) and above can harm hearing. If you have to raise your voice to talk to someone next to you, it is probably near that.' },
    ],
  },
  'guitar-tuner': {
    title: 'Guitar Tuner: Also Bass, Ukulele, Violin',
    about:
      'Pluck one string and the needle shows whether it is flat or sharp, in cents, where 100 cents are one semitone. Within 5 cents the note turns green. Choose your instrument to see its strings, with several guitar tunings such as drop D and DADGAD, or use chromatic mode for any note. Click a string name to hear the pitch it should have. The reference for A can be moved from 440 Hz to anywhere between 400 and 480 Hz.',
    steps: [
      'Choose your instrument and tuning.',
      'Press Start tuner and allow the microphone.',
      'Play one string at a time and let it ring.',
      'Turn the peg until the needle is in the middle and In tune appears. Come up to the note from below.',
    ],
    faq: [
      { q: 'It shows the wrong string. Why?', a: 'With an instrument selected, it picks the nearest string. If yours is far off, first click the string name, listen, and bring it close by ear, or use Chromatic to see the note you are really playing.' },
      { q: 'Can I tune a sitar, tanpura or harmonium with it?', a: 'There are no presets for them, but Chromatic shows the note and cents for whatever you play between about 27 and 1500 Hz. Tune each string to your chosen Sa and its related notes.' },
      { q: 'Why does the needle jump around?', a: 'Other strings are ringing or the room is noisy. Mute the strings you are not tuning and move closer to the microphone.' },
    ],
  },
  'video-trim': { title: 'Video Cutter: Trim the Start and End' },
  'video-crop': {
    about:
      'Cut a wide video down to the part that matters, or change its shape for a phone screen. Pick 1:1, 9:16, 4:5, 16:9 or a free shape, then drag the frame over the picture. A 9:16 crop from a 1920 × 1080 video leaves a strip 608 pixels wide, so the result is much smaller than the original. The frame stays in one place for the whole video. If your subject moves out of it, add bars with Resize Video instead.',
    steps: [
      'Drop a video and wait for the preview.',
      'Choose an aspect ratio, then drag the frame or its corners over the part to keep.',
      'Check the output size below the picture and choose a format.',
      'Press Crop video and keep the tab open until it is done, about as long as the video lasts.',
    ],
    faq: [
      { q: 'How do I make a landscape video fit a vertical story without losing the sides?', a: 'Cropping always cuts something off. Use Resize Video with the 1080×1920 size and Fit inside, or Video Blur Background to fill the empty space.' },
      { q: 'Why is the cropped video less sharp?', a: 'Fewer pixels remain and they are enlarged on screen. Start from the highest resolution you have, such as 4K.' },
      { q: 'Can I shorten the video at the same time?', a: 'No, the full length is kept. Use Trim Video first, which also makes the crop finish sooner.' },
    ],
  },
  'video-compress': {
    title: 'Compress Video to a Smaller Size in MB',
    about:
      'Make a video small enough to send. Choose a quality level, or switch to Target size and type the megabytes you are allowed. The tool then works out how much data each second may use. Two minutes in 16 MB usually look fine at 720p. Ten minutes in 16 MB will look blocky at any size, so trim it or drop to 360p. Lowering the resolution and frame rate helps most. The estimated size is shown before you start.',
    steps: [
      'Drop a video and read its size below the picture.',
      'Choose a resolution, then a quality level, or Target size with the MB limit.',
      'Choose MP4 as the output format if it is listed and the file goes to a phone.',
      'Press Compress video, keep the tab open, and compare the new size with the old one.',
    ],
    faq: [
      { q: 'Why is the result a little above my target size?', a: 'The browser aims at an average and cannot hit the number exactly. Enter about 10% less than the real limit.' },
      { q: 'Why did the file get bigger?', a: 'The original was already strongly compressed. Choose a lower resolution or the Low quality level.' },
      { q: 'How long does it take?', a: 'About as long as the video plays, because browsers encode in real time. Leave the tab visible, since a hidden tab may be slowed down.' },
    ],
  },
  'video-resize': {
    about:
      'Change the pixel size of a video. Scale it to 1080, 720, 480 or 360 lines and the shape stays the same. Or ask for an exact size such as 1080 × 1080 or 1080 × 1920, and decide what happens when the shape differs: bars in a colour you choose, edges cut off, or a stretched picture. Making a video larger does not add detail, it only creates a bigger file. Going down from 4K to 1080p is the usual reason to use it.',
    steps: [
      'Drop a video.',
      'Choose a new size, or Custom and type width and height.',
      'If the shape differs, choose Fit inside, Fill or Stretch.',
      'Press Resize video and wait. It takes about as long as the video plays.',
    ],
    faq: [
      { q: 'What size do I need for a story or reel?', a: '1080 × 1920, which is 9:16. For a square post use 1080 × 1080, and 1920 × 1080 for a normal wide video.' },
      { q: 'How do I remove black bars that are already in the video?', a: 'Use Crop Video with the Free shape and draw the frame just inside the bars.' },
      { q: 'Does this also reduce the file size?', a: 'Usually, when you go to a smaller resolution. Compress Video gives you more control if the size in MB is what matters.' },
    ],
  },
  'mute-video': {
    about:
      'Take the sound out of a clip before you post it: wind noise, a private talk in the background, or music you may not use. With MP4 and MOV files the sound track is left out, so it takes a moment and the picture stays exactly as it was. WebM, MKV and other formats are recorded again without sound, which takes as long as the video plays. The optional ffmpeg engine avoids that, after a download of about 31 MB.',
    steps: [
      'Drop your video.',
      'Press Remove audio. MP4 and MOV files are ready almost at once.',
      'For other formats, wait while the video is recorded again, or tick the ffmpeg option first.',
      'Play the result to check it, then download.',
    ],
    faq: [
      { q: 'Can I remove the sound from only one part of the video?', a: 'Not here, the whole track goes. Split the video with Trim Video, mute one piece and join them with Video Merger.' },
      { q: 'Can the sound be brought back from the muted file?', a: 'No, it is no longer in the file. Keep the original if you may need it.' },
      { q: 'How do I put music on it instead?', a: 'Use Add Music to Video. It can replace the original sound, so you do not have to mute the video first.' },
    ],
  },
  'video-rotate': {
    about:
      'Fix a video that was filmed sideways or upside down, so it plays the right way up in every app. Turn it by 90° in either direction or by 180°. Flip horizontally mirrors the picture, which helps with selfie clips where writing reads backwards. When you turn by 90°, width and height change places: 1920 × 1080 becomes 1080 × 1920. The turned picture is recorded into a new file, so it does not depend on a rotation flag that some players ignore.',
    steps: [
      'Drop the video. The preview turns as you change the settings.',
      'Choose 90° right, 90° left or 180°, and a flip if you need it.',
      'Press Rotate video and wait for about the length of the video.',
      'Play the result before you delete the original.',
    ],
    faq: [
      { q: 'The video looks fine on my phone but sideways on the computer. Why?', a: 'Phones often store the picture sideways with a note to turn it, and some programs ignore that note. If the preview here is already upright, do not turn it again: run the file through the Video Converter with the browser engine, which saves the picture upright.' },
      { q: 'Does rotating lose quality?', a: 'A little, because the video is encoded again. Choose High quality under Output to keep the loss small.' },
    ],
  },
  'video-speed': {
    title: 'Speed Up or Slow Down a Video',
    about:
      'Turn a long recording into a quick overview, or show a cricket shot in slow motion. The range is 0.25× to 4×. At 2× a ten-minute video lasts five minutes. The sound can keep its natural pitch, follow the speed, or be removed. Slow motion stretches the frames that exist: a clip filmed at 30 frames per second shows only 15 new pictures each second at 0.5×, so film at 60 or more for smooth results.',
    steps: [
      'Drop a video.',
      'Set the speed. The new length is shown below the picture.',
      'Choose what happens to the sound.',
      'Press Change speed. Faster videos finish sooner, slow motion takes longer than the original.',
    ],
    faq: [
      { q: 'Can I speed up only one section?', a: 'No, the setting covers the full video. Trim out the section, change its speed and join the pieces with Video Merger.' },
      { q: 'How do I make a video faster than 4×?', a: 'Run the result through the tool again: 4× twice gives 16×. Remove the sound in the first round.' },
      { q: 'Does natural pitch work for music?', a: 'It is made for speech and works well up to about 1.5×. Music can sound rough at large changes, so consider removing it and adding a new track.' },
    ],
  },
  'video-converter': {
    about:
      'Change a video into a format that your phone, editor or upload form accepts. There are two engines. The built-in one uses your browser, plays the video once while recording it, and makes WebM, or MP4 where the browser can record it. The ffmpeg engine makes MP4, MOV, MKV, AVI and WebM, and may open files that the browser cannot play. It needs a download of about 31 MB the first time and is slow with long or large videos.',
    steps: [
      'Drop a video. If the browser cannot play it, switch Engine to ffmpeg.',
      'With the browser engine, choose the output format from the list. With ffmpeg, choose the target under Convert to.',
      'Press Convert video. Keep the tab open until it is done.',
      'Play the result and download it.',
    ],
    faq: [
      { q: 'Which format plays on most devices?', a: 'MP4 with H.264 video and AAC sound, which is the MP4 choice of the ffmpeg engine. WebM is good for websites, but some TVs, editors and older phones do not open it.' },
      { q: 'How do I convert MKV or AVI to MP4?', a: 'Choose the ffmpeg engine and MP4. Many browsers cannot play these files, so the built-in engine may not be able to use them.' },
      { q: 'Why does ffmpeg fail with my large file?', a: 'The video and the result must fit in the memory of the browser tab. Trim it into shorter pieces, or use a computer with more memory.' },
    ],
  },
  'video-frames': {
    title: 'Extract Frames from Video as JPG or PNG',
    about:
      'Save pictures out of a video: one frame you paused on, one every few seconds, a fixed number spread over the clip, or several per second. From a 30-second video, one frame every 2 seconds gives 15 pictures. Set From and To to work on one part only. Each file is named with its time in the video, and all of them can be downloaded as a ZIP. The limit is 1,000 frames in one go.',
    steps: [
      'Drop a video.',
      'Choose how to extract: the current frame, every N seconds, a number of frames, or frames per second.',
      'Set the range, format and size. The number of frames is shown before you start.',
      'Press Extract frames, then save single pictures or the ZIP.',
    ],
    faq: [
      { q: 'How do I get every single frame?', a: 'Choose N frames per second and enter the frame rate of the video, for example 30. That gives 30 pictures per second of video, so keep the range short.' },
      { q: 'Why are some frames blurry?', a: 'The camera or the subject was moving at that moment. Take several frames around it and keep the sharpest one.' },
      { q: 'PNG or JPG for frames?', a: 'PNG keeps every pixel but is large, which is right for editing. JPG at 92% looks nearly the same and saves a lot of space.' },
    ],
  },
  'video-thumbnails': {
    title: 'Video Contact Sheet Maker (Thumbnails)',
    about:
      'Show a whole video in one picture. The tool takes frames at even distances and puts them in a grid with the time on each, and a header with file name, size, resolution and length. It is useful for sorting old recordings, for a storyboard or to show a client what a clip contains. The standard 4 × 4 sheet has 16 frames and is 1,320 pixels wide. For an hour-long video, use more rows: 4 columns and 10 rows give a frame every 90 seconds.',
    steps: [
      'Drop a video. A first sheet with 16 frames is made straight away.',
      'Set columns, rows, thumbnail width and background colour.',
      'Type your own title, or switch off the header and the timestamps.',
      'Press Create sheet to update the picture, then Download as JPG or PNG.',
    ],
    faq: [
      { q: 'Can I choose which frames are shown?', a: 'No, they are spread evenly over the video. To pick your own moments, use the Video Frame Extractor.' },
      { q: 'Is this the thumbnail I need for a video platform?', a: 'No, that is one single picture, usually in 16:9. Use Video Screenshot to grab a good frame for it.' },
    ],
  },
  'video-inspector': {
    title: 'Check Video Codec, Bitrate and Resolution',
    about:
      'See why a video will not play, upload or import. The report shows the container, the length, the bitrate and every track inside: H.264, H.265 or VP9 for the picture, frame rate, rotation, and the audio codec and language. It also says whether this browser can play the file. Phone videos can include the date and even the GPS position where they were filmed, so it is worth a look before you share one. The whole report can be copied as text.',
    faq: [
      { q: 'My video has sound but no picture. What should I look for?', a: 'Look at the codec of the video track. H.265 / HEVC from newer phones is not supported everywhere, so convert the file to H.264.' },
      { q: 'What is the difference between MP4 and H.264?', a: 'MP4 is the box, H.264 is how the picture inside is packed. Two MP4 files can use different codecs, which is why one plays and the other does not.' },
      { q: 'How do I remove the GPS location?', a: 'This page only shows it. Many phones let you turn off location for the camera. A video saved again with the browser engine of the Video Converter is a new recording without the old details.' },
    ],
  },
  'video-merger': { title: 'Merge Videos: Join Clips into One' },
  'video-watermark': { title: 'Add Watermark to Video' },
  'gif-to-video': { title: 'GIF to MP4 or WebM Video' },
  'gif-compressor': { title: 'Compress GIF to a Smaller File Size' },
  'gif-speed': { title: 'Speed Up or Slow Down a GIF' },
  'image-slideshow-maker': { title: 'Photo Slideshow Video Maker with Music' },
  'subtitle-shifter': { title: 'Fix Subtitle Sync: Shift SRT Timing' },
  'subtitle-to-text': { title: 'SRT to Text: Subtitles to Transcript' },
  'burn-subtitles': { title: 'Add Subtitles to Video Permanently' },
  'video-brightness': { title: 'Brighten a Dark Video' },
  'video-blur-background': { title: 'Add Blurred Background to Vertical Video' },
  'video-screenshot': { title: 'Take a Screenshot from a Video' },
  'audio-silence-generator': { title: 'Silent MP3 and WAV File Generator' },
  'audio-splitter': { title: 'Split MP3 and Audio Files into Parts' },
  'audio-merger-overlay': { title: 'Mix Voice with Background Music' },
  'audio-metadata-editor': { title: 'Edit MP3 Tags and Album Art' },
  'white-noise-mixer': { title: 'Rain and Nature Sounds Mixer for Sleep' },
} satisfies SeoFile;
