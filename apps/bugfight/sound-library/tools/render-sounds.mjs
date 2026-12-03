// Renders the candidates of the sound lab with an OfflineAudioContext in Chromium and writes WAV files (mono, 48 kHz).
// Usage: node render-sounds.mjs <out dir> [single|multi|varied] [regexp of "<name>-<candidate>"]
// single: one take with a fixed random. multi: 4 takes with random noise (for an average loudness). varied: 5 plays
// with variation. It needs the dev server of bugfight at http://localhost:$PORT (default 4421):
// pnpm --filter bugfight dev --port 4421
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const RATE = 48000;
const [out = "", mode = "single", pattern = "."] = process.argv.slice(2);
const filter = new RegExp(pattern);
const port = process.env.PORT ?? "4421";
mkdirSync(out, { recursive: true });

/** Writes 16-bit mono PCM as a WAV file and prints its length and peak. */
function writeWav(file, samples) {
  const data = Buffer.alloc(44 + samples.length * 2);
  data.write("RIFF", 0);
  data.writeUInt32LE(36 + samples.length * 2, 4);
  data.write("WAVE", 8);
  data.write("fmt ", 12);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(RATE, 24);
  data.writeUInt32LE(RATE * 2, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write("data", 36);
  data.writeUInt32LE(samples.length * 2, 40);
  let peak = 0;
  samples.forEach((sample, index) => {
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sample)) * 32767), 44 + index * 2);
    peak = Math.max(peak, Math.abs(sample));
  });
  writeFileSync(`${out}/${file}.wav`, data);
  const seconds = (samples.length / RATE).toFixed(2);
  console.log(`${file.padEnd(24)} ${seconds} s  peak ${(20 * Math.log10(peak)).toFixed(1)} dBFS`);
}

const browser = await chromium.launch();
const page = await browser.newPage();
// A page without the app: only the modules of the sounds load.
await page.goto(`http://localhost:${port}/src/audio/sound.ts`);
const list = await page.evaluate(async () => {
  const { SOUNDS } = await import("/src/content/sounds.ts");
  return Object.entries(SOUNDS).flatMap(([name, candidates]) =>
    Object.keys(candidates).map((key) => [name, key]),
  );
});

for (const [name, key] of list) {
  if (!filter.test(`${name}-${key}`)) continue;
  for (let take = 0; take < (mode === "multi" ? 4 : 1); take++) {
    // One evaluate per take: all takes at once are too much data for one answer of the page.
    const samples = await page.evaluate(
      async ({ name, key, mode, rate }) => {
        const { SOUNDS } = await import("/src/content/sounds.ts");
        const { createMixer, playSound, loadClips } = await import("/src/audio/synth.ts");
        const { vary } = await import("/src/audio/sound.ts");
        const { random: seeded } = await import("/src/sim/random.ts");
        // This function runs in the page: the browser has the audio API.
        const { OfflineAudioContext } = globalThis;
        const sound = SOUNDS[name][key];
        // A first context only decodes the clips, to know their length.
        const probe = createMixer(new OfflineAudioContext(1, rate, rate), 0.35, Math.random);
        await loadClips(probe, sound);
        const ends = sound.layers.map((layer) =>
          layer.kind === "clip"
            ? layer.start + probe.clips.get(layer.data).duration
            : layer.start + layer.attack + layer.decay,
        );
        const times = mode === "varied" ? 5 : 1;
        const seconds = Math.max(...ends) * 1.1 + 0.15 + (times - 1) * sound.gap;
        const context = new OfflineAudioContext(1, Math.ceil(seconds * rate), rate);
        const mixer = createMixer(context, 0.35, Math.random);
        await loadClips(mixer, sound);
        const fixed = { seed: 1 };
        const random = mode === "single" ? () => seeded(fixed) : Math.random;
        for (let index = 0; index < times; index++) {
          const played = mode === "varied" ? vary(sound, Math.random) : sound;
          playSound(mixer, played, 0.01 + index * sound.gap, random);
        }
        const buffer = await context.startRendering();
        return Array.from(buffer.getChannelData(0));
      },
      { name, key, mode, rate: RATE },
    );
    writeWav(mode === "multi" ? `${name}-${key}-${take}` : `${name}-${key}`, samples);
  }
}
await browser.close();
