/**
 * ambientSoundEngine.js
 * Procedural Web Audio Ambient Sounds for Deep Focus Mode (Recall-me).
 * Generates Rain, Ocean Waves, Deep Brown Noise, Binaural Alpha Waves, and Lofi Chill Chords.
 * 100% Free, Client-side, zero latency, offline-ready without external audio files.
 */

export const AMBIENT_SOUNDS = [
  {
    id: 'rain',
    name: 'Gentle Rain',
    emoji: '🌧️',
    description: 'Calming rainfall with soft water droplets',
  },
  {
    id: 'waves',
    name: 'Ocean Waves',
    emoji: '🌊',
    description: 'Ebb and flow of deep ocean surf',
  },
  {
    id: 'brown',
    name: 'Deep Brown Noise',
    emoji: '☕',
    description: 'Warm low-frequency rumble for ADHD & deep concentration',
  },
  {
    id: 'binaural',
    name: 'Alpha Waves (10Hz)',
    emoji: '🧘',
    description: 'Binaural frequency for relaxed alertness & memory',
  },
  {
    id: 'lofi',
    name: 'Lofi Chill Chords',
    emoji: '🎹',
    description: 'Smooth relaxing electric piano chord progression',
  },
  {
    id: 'none',
    name: 'Silent Focus',
    emoji: '🔇',
    description: 'Zero ambient sound for pure quiet concentration',
  },
];

let audioCtx = null;
let masterGain = null;
let currentSound = 'none';
let currentNodes = [];
let lofiIntervalId = null;
let volumeLevel = 0.6; // Default volume

function getAudioContext() {
  if (!audioCtx || audioCtx.state === 'closed') {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  if (!masterGain) {
    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(volumeLevel, audioCtx.currentTime);
    masterGain.connect(audioCtx.destination);
  }
  return audioCtx;
}

/**
 * Generate 5 seconds of White Noise Buffer
 */
function createWhiteNoiseBuffer(ctx, seconds = 5) {
  const bufferSize = ctx.sampleRate * seconds;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/**
 * Generate 5 seconds of Brown Noise Buffer (Integrated White Noise)
 */
function createBrownNoiseBuffer(ctx, seconds = 5) {
  const bufferSize = ctx.sampleRate * seconds;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let lastOut = 0.0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    data[i] = (lastOut + 0.02 * white) / 1.02;
    lastOut = data[i];
    data[i] *= 3.5; // Gain compensation
  }
  return buffer;
}

/**
 * Stop all active ambient generator nodes
 */
export function stopAmbientSound() {
  if (lofiIntervalId) {
    clearInterval(lofiIntervalId);
    lofiIntervalId = null;
  }

  currentNodes.forEach((node) => {
    try {
      if (node.stop) node.stop();
      if (node.disconnect) node.disconnect();
    } catch {}
  });
  currentNodes = [];
  currentSound = 'none';
}

/**
 * Play a specific ambient sound
 */
export function playAmbientSound(soundId) {
  stopAmbientSound();

  if (!soundId || soundId === 'none') {
    currentSound = 'none';
    return;
  }

  try {
    const ctx = getAudioContext();
    currentSound = soundId;

    switch (soundId) {
      // 🌧️ 1. GENTLE RAIN
      case 'rain': {
        const whiteBuffer = createWhiteNoiseBuffer(ctx, 4);
        const source = ctx.createBufferSource();
        source.buffer = whiteBuffer;
        source.loop = true;

        const lowpass = ctx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.setValueAtTime(850, ctx.currentTime);

        const highpass = ctx.createBiquadFilter();
        highpass.type = 'highpass';
        highpass.frequency.setValueAtTime(200, ctx.currentTime);

        const gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(0.5, ctx.currentTime);

        source.connect(lowpass);
        lowpass.connect(highpass);
        highpass.connect(gainNode);
        gainNode.connect(masterGain);

        source.start();
        currentNodes.push(source, lowpass, highpass, gainNode);
        break;
      }

      // 🌊 2. OCEAN WAVES
      case 'waves': {
        const brownBuffer = createBrownNoiseBuffer(ctx, 5);
        const source = ctx.createBufferSource();
        source.buffer = brownBuffer;
        source.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(380, ctx.currentTime);

        const waveGain = ctx.createGain();
        waveGain.gain.setValueAtTime(0.3, ctx.currentTime);

        // LFO (Low Frequency Oscillator) to modulate waves swell every 8s
        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(0.125, ctx.currentTime); // 8s period

        const lfoGain = ctx.createGain();
        lfoGain.gain.setValueAtTime(0.35, ctx.currentTime);

        lfo.connect(lfoGain);
        lfoGain.connect(waveGain.gain);

        source.connect(filter);
        filter.connect(waveGain);
        waveGain.connect(masterGain);

        source.start();
        lfo.start();
        currentNodes.push(source, filter, waveGain, lfo, lfoGain);
        break;
      }

      // ☕ 3. DEEP BROWN NOISE
      case 'brown': {
        const brownBuffer = createBrownNoiseBuffer(ctx, 5);
        const source = ctx.createBufferSource();
        source.buffer = brownBuffer;
        source.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(320, ctx.currentTime);

        const gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(0.55, ctx.currentTime);

        source.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(masterGain);

        source.start();
        currentNodes.push(source, filter, gainNode);
        break;
      }

      // 🧘 4. BINAURAL ALPHA WAVES (10Hz difference)
      case 'binaural': {
        const baseFreq = 200; // Left ear 200Hz
        const beatFreq = 10;  // 10Hz Alpha brainwave frequency

        const oscL = ctx.createOscillator();
        oscL.type = 'sine';
        oscL.frequency.setValueAtTime(baseFreq, ctx.currentTime);

        const oscR = ctx.createOscillator();
        oscR.type = 'sine';
        oscR.frequency.setValueAtTime(baseFreq + beatFreq, ctx.currentTime); // 210Hz

        const merger = ctx.createChannelMerger(2);
        const gainL = ctx.createGain();
        const gainR = ctx.createGain();
        gainL.gain.setValueAtTime(0.18, ctx.currentTime);
        gainR.gain.setValueAtTime(0.18, ctx.currentTime);

        oscL.connect(gainL);
        gainL.connect(merger, 0, 0); // Left channel

        oscR.connect(gainR);
        gainR.connect(merger, 0, 1); // Right channel

        merger.connect(masterGain);

        oscL.start();
        oscR.start();
        currentNodes.push(oscL, oscR, gainL, gainR, merger);
        break;
      }

      // 🎹 5. LOFI CHILL CHORDS (Electric Piano progression)
      case 'lofi': {
        // Chord progressions in Hz (Dmaj7, Bm7, Em7, A7sus4)
        const chordLoop = [
          [185.0, 220.0, 277.18, 329.63], // F#3, A3, C#4, E4 (Dmaj7)
          [146.83, 220.0, 293.66, 369.99], // D3, A3, D4, F#4 (Bm7)
          [196.0, 246.94, 293.66, 392.0],  // G3, B3, D4, G4 (Em7)
          [174.61, 220.0, 293.66, 329.63], // F3, A3, D4, E4 (A7sus4)
        ];
        let chordIndex = 0;

        const playLofiChord = () => {
          if (currentSound !== 'lofi') return;
          const chord = chordLoop[chordIndex];
          chordIndex = (chordIndex + 1) % chordLoop.length;
          const now = ctx.currentTime;

          chord.forEach((freq) => {
            const osc = ctx.createOscillator();
            const noteGain = ctx.createGain();
            const filter = ctx.createBiquadFilter();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now);

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1100, now);

            noteGain.gain.setValueAtTime(0.001, now);
            noteGain.gain.linearRampToValueAtTime(0.12, now + 0.1);
            noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);

            osc.connect(filter);
            filter.connect(noteGain);
            noteGain.connect(masterGain);

            osc.start(now);
            osc.stop(now + 3.4);
          });
        };

        // Play first chord immediately
        playLofiChord();
        // Play every 3.5 seconds
        lofiIntervalId = setInterval(playLofiChord, 3500);
        break;
      }

      default:
        currentSound = 'none';
    }
  } catch (err) {
    console.warn('Ambient Sound failed to play:', err);
  }
}

/**
 * Adjust ambient volume level (0.0 to 1.0)
 */
export function setAmbientVolume(val) {
  volumeLevel = Math.max(0, Math.min(1, Number(val)));
  if (masterGain && audioCtx) {
    try {
      masterGain.gain.setValueAtTime(volumeLevel, audioCtx.currentTime);
    } catch {}
  }
}

export function getAmbientVolume() {
  return volumeLevel;
}

export function getCurrentAmbientSound() {
  return currentSound;
}
