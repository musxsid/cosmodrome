export type VoiceStatus = "idle" | "listening" | "speaking" | "unsupported";

export interface PetVoiceTone {
  readonly pitch: number;
  readonly rate: number;
}

export interface SpeechCommandResult {
  readonly transcript: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

/**
 * Wraps Web Speech Synthesis (pet talks back aloud) and Web Speech Recognition
 * (player speaks voice commands to the pet) with graceful fallbacks.
 */
export class PetVoiceEngine {
  private voiceEnabled = true;
  private recognition: BrowserSpeechRecognition | null = null;
  private statusListener: ((status: VoiceStatus) => void) | null = null;

  public isSpeechOutputSupported(): boolean {
    return typeof window !== "undefined" && "speechSynthesis" in window;
  }

  public isSpeechInputSupported(): boolean {
    if (typeof window === "undefined") return false;
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
  }

  public setVoiceEnabled(enabled: boolean): void {
    this.voiceEnabled = enabled;
    if (!enabled) {
      this.stopSpeaking();
    }
  }

  public isVoiceEnabled(): boolean {
    return this.voiceEnabled;
  }

  public onStatusChange(cb: (status: VoiceStatus) => void): void {
    this.statusListener = cb;
  }

  public speak(text: string, tone: PetVoiceTone = { pitch: 1.15, rate: 1.02 }): void {
    if (!this.voiceEnabled || !this.isSpeechOutputSupported()) return;

    const synth = window.speechSynthesis;
    synth.cancel();

    const clean = text.replace(/`/g, "").replace(/—/g, ", ");
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.pitch = tone.pitch;
    utterance.rate = tone.rate;
    utterance.volume = 0.9;

    const voices = synth.getVoices();
    const preferred =
      voices.find((v) => v.lang.startsWith("en") && v.name.toLowerCase().includes("natural")) ??
      voices.find((v) => v.lang.startsWith("en"));
    if (preferred) {
      utterance.voice = preferred;
    }

    utterance.onstart = () => this.statusListener?.("speaking");
    utterance.onend = () => this.statusListener?.("idle");
    utterance.onerror = () => this.statusListener?.("idle");

    synth.speak(utterance);
  }

  public stopSpeaking(): void {
    if (this.isSpeechOutputSupported()) {
      window.speechSynthesis.cancel();
    }
    this.statusListener?.("idle");
  }

  public startListening(
    onTranscript: (transcript: string) => void,
    onError?: (reason: string) => void,
  ): boolean {
    if (typeof window === "undefined") return false;

    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const RecCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!RecCtor) {
      this.statusListener?.("unsupported");
      onError?.("Voice mic isn't supported in this browser — try Chrome or Edge!");
      return false;
    }

    this.stopSpeaking();
    this.stopListening();

    const rec = new RecCtor();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.continuous = false;

    rec.onresult = (event) => {
      const result = event.results[0]?.[0]?.transcript?.trim();
      if (result) {
        onTranscript(result);
      }
    };

    rec.onerror = (event) => {
      this.statusListener?.("idle");
      onError?.(
        event.error === "not-allowed"
          ? "Microphone permission denied—allow mic access to talk to your pet!"
          : "Didn't catch that—try speaking a bit closer!",
      );
    };

    rec.onend = () => {
      this.recognition = null;
      this.statusListener?.("idle");
    };

    this.recognition = rec;
    this.statusListener?.("listening");
    try {
      rec.start();
      return true;
    } catch {
      this.statusListener?.("idle");
      return false;
    }
  }

  public stopListening(): void {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {
        // Ignore stop errors if already ended
      }
      this.recognition = null;
    }
    this.statusListener?.("idle");
  }
}
