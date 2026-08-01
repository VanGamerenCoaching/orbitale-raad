window.GameFoundation = window.GameFoundation || {};

/**
 * Registers the sound module.
 */
function registerSoundModule(namespace) {
  /**
   * Plays small replaceable sound effects.
   */
  class SoundManager {
    /**
     * Creates a sound manager with default synth sounds.
     */
    constructor() {
      this.audioContext = null;
      this.masterGain = null;
      this.volume = 0.65;
      this.isMuted = false;
      this.sounds = this.createDefaultSounds();
    }

    /**
     * Creates the default sound map.
     */
    createDefaultSounds() {
      return {
        dice: [{ frequency: 220, duration: 0.06 }, { frequency: 440, duration: 0.08 }],
        button: [{ frequency: 520, duration: 0.05 }],
        win: [{ frequency: 440, duration: 0.12 }, { frequency: 660, duration: 0.16 }, { frequency: 880, duration: 0.24 }],
        card: [{ frequency: 330, duration: 0.08 }, { frequency: 620, duration: 0.12 }],
        hyperdrive: [{ frequency: 180, duration: 0.08 }, { frequency: 520, duration: 0.12 }, { frequency: 980, duration: 0.2 }]
      };
    }

    /**
     * Replaces one sound with a new tone sequence.
     */
    setSound(name, sequence) {
      if (Array.isArray(sequence)) {
        this.sounds[name] = sequence;
      }
    }

    /**
     * Toggles mute.
     */
    toggleMute() {
      this.setMuted(!this.isMuted);
      return this.isMuted;
    }

    /**
     * Sets mute state.
     */
    setMuted(isMuted) {
      this.isMuted = Boolean(isMuted);
      this.updateMasterGain();
    }

    /**
     * Sets volume between 0 and 1.
     */
    setVolume(value) {
      const nextVolume = Number(value);

      this.volume = Number.isFinite(nextVolume) ? Math.max(0, Math.min(1, nextVolume)) : this.volume;
      this.updateMasterGain();
    }

    /**
     * Plays a named sound.
     */
    play(name) {
      if (this.isMuted) return;

      const sequence = this.sounds[name];
      if (!sequence) return;

      this.ensureAudio();
      this.playSequence(sequence);
    }

    /**
     * Creates audio nodes after the first user gesture.
     */
    ensureAudio() {
      if (this.audioContext) {
        this.resumeAudio();
        return;
      }

      const AudioConstructor = window.AudioContext || window.webkitAudioContext;

      if (!AudioConstructor) return;

      this.audioContext = new AudioConstructor();
      this.masterGain = this.audioContext.createGain();
      this.masterGain.connect(this.audioContext.destination);
      this.updateMasterGain();
      this.resumeAudio();
    }

    /**
     * Resumes suspended audio when the browser allows it.
     */
    resumeAudio() {
      if (this.audioContext && this.audioContext.state === "suspended") {
        this.audioContext.resume();
      }
    }

    /**
     * Applies current mute and volume state to the master gain.
     */
    updateMasterGain() {
      if (this.masterGain) {
        this.masterGain.gain.value = this.isMuted ? 0 : this.volume;
      }
    }

    /**
     * Plays a sequence of tones.
     */
    playSequence(sequence) {
      let offset = 0;

      sequence.forEach((tone) => {
        this.playTone(tone, offset);
        offset += tone.duration + 0.025;
      });
    }

    /**
     * Plays one tone in a sequence.
     */
    playTone(tone, offset) {
      if (!this.audioContext || !this.masterGain) return;

      const oscillator = this.audioContext.createOscillator();
      const gain = this.audioContext.createGain();
      const startAt = this.audioContext.currentTime + offset;
      const endAt = startAt + tone.duration;

      oscillator.type = tone.type || "triangle";
      oscillator.frequency.setValueAtTime(tone.frequency, startAt);
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.22, startAt + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, endAt);
      oscillator.connect(gain);
      gain.connect(this.masterGain);
      oscillator.start(startAt);
      oscillator.stop(endAt + 0.03);
    }

    /**
     * Returns serializable sound settings.
     */
    toJSON() {
      return { volume: this.volume, isMuted: this.isMuted };
    }
  }

  namespace.SoundManager = SoundManager;
}

registerSoundModule(window.GameFoundation);
