/**
 * A fake of the Web Audio API for unit tests: jsdom has none. It makes no sound. It records each node, each
 * connection, each start and stop, and each value that the code plans for a parameter. As in the real API, an
 * exponential ramp to 0 or below throws. It decodes a file into a buffer of 1 s, or it fails when `decodeFails` is
 * true.
 */

/** One planned value of a parameter: a jump, or the end of a linear or an exponential ramp. */
export type Planned = {
  kind: "set" | "linear" | "exponential" | "target";
  value: number;
  time: number;
};

export type FakeParam = {
  value: number;
  planned: Planned[];
  setValueAtTime: (value: number, time: number) => FakeParam;
  linearRampToValueAtTime: (value: number, time: number) => FakeParam;
  exponentialRampToValueAtTime: (value: number, time: number) => FakeParam;
  setTargetAtTime: (value: number, time: number, constant: number) => FakeParam;
  cancelScheduledValues: (time: number) => FakeParam;
};

function fakeParam(value: number): FakeParam {
  const param: FakeParam = {
    value,
    planned: [],
    setValueAtTime(next, time) {
      param.planned.push({ kind: "set", value: next, time });
      return param;
    },
    linearRampToValueAtTime(next, time) {
      param.planned.push({ kind: "linear", value: next, time });
      return param;
    },
    exponentialRampToValueAtTime(next, time) {
      if (next <= 0) throw new RangeError("An exponential ramp needs a value above 0.");
      param.planned.push({ kind: "exponential", value: next, time });
      return param;
    },
    setTargetAtTime(next, time) {
      param.planned.push({ kind: "target", value: next, time });
      return param;
    },
    cancelScheduledValues(time) {
      param.planned = param.planned.filter((event) => event.time < time);
      return param;
    },
  };
  return param;
}

/** The part of each node: the nodes and parameters that it connects to. */
type Connecting = { outputs: unknown[]; connect: (target: unknown) => unknown };

function connecting(): Connecting {
  const outputs: unknown[] = [];
  return {
    outputs,
    connect(target) {
      outputs.push(target);
      return target;
    },
  };
}

/** The part of a node that plays: an oscillator or a buffer source. */
type Playing = {
  starts: { time: number; offset: number }[];
  stops: number[];
  start: (time: number, offset?: number) => void;
  stop: (time: number) => void;
};

function playing(): Playing {
  const starts: Playing["starts"] = [];
  const stops: number[] = [];
  return {
    starts,
    stops,
    start(time, offset = 0) {
      starts.push({ time, offset });
    },
    stop(time) {
      stops.push(time);
    },
  };
}

type FakeBuffer = {
  duration: number;
  numberOfChannels: number;
  getChannelData: (channel: number) => Float32Array;
};

export function fakeAudioContext({ sampleRate = 100 } = {}) {
  const gains: (Connecting & { gain: FakeParam })[] = [];
  const oscillators: (Connecting & Playing & { type: string; frequency: FakeParam })[] = [];
  const sources: (Connecting &
    Playing & {
      buffer: FakeBuffer | null;
      loop: boolean;
      loopStart: number;
      loopEnd: number;
      playbackRate: FakeParam;
    })[] = [];
  const panners: (Connecting & { pan: FakeParam })[] = [];
  /** The bytes of each file that the code decoded. */
  const decoded: Uint8Array[] = [];
  const filters: (Connecting & { type: string; Q: FakeParam; frequency: FakeParam })[] = [];
  const compressor = {
    ...connecting(),
    threshold: fakeParam(-24),
    knee: fakeParam(30),
    ratio: fakeParam(12),
    attack: fakeParam(0.003),
    release: fakeParam(0.25),
  };
  const context = {
    currentTime: 0,
    sampleRate,
    resumed: 0,
    decodeFails: false,
    panners,
    decoded,
    destination: connecting(),
    gains,
    oscillators,
    sources,
    filters,
    compressor,
    resume() {
      context.resumed++;
      return Promise.resolve();
    },
    createGain() {
      const gain = { ...connecting(), gain: fakeParam(1) };
      gains.push(gain);
      return gain;
    },
    createDynamicsCompressor: () => compressor,
    decodeAudioData(data: ArrayBuffer): Promise<FakeBuffer> {
      decoded.push(new Uint8Array(data));
      if (context.decodeFails) return Promise.reject(new Error("The file is not audio."));
      return Promise.resolve(context.createBuffer(1, sampleRate, sampleRate));
    },
    createBuffer(channels: number, length: number, rate: number): FakeBuffer {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return {
        duration: length / rate,
        numberOfChannels: channels,
        getChannelData: (channel) => data[channel] ?? new Float32Array(0),
      };
    },
    createOscillator() {
      const oscillator = { ...connecting(), ...playing(), type: "sine", frequency: fakeParam(440) };
      oscillators.push(oscillator);
      return oscillator;
    },
    createBufferSource() {
      const source = {
        ...connecting(),
        ...playing(),
        buffer: null,
        loop: false,
        loopStart: 0,
        loopEnd: 0,
        playbackRate: fakeParam(1),
      };
      sources.push(source);
      return source;
    },
    createStereoPanner() {
      const panner = { ...connecting(), pan: fakeParam(0) };
      panners.push(panner);
      return panner;
    },
    createBiquadFilter() {
      const filter = {
        ...connecting(),
        type: "lowpass",
        Q: fakeParam(1),
        frequency: fakeParam(350),
      };
      filters.push(filter);
      return filter;
    },
  };
  return context;
}

export type FakeAudioContext = ReturnType<typeof fakeAudioContext>;
