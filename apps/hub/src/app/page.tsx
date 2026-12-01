"use client";

import {
  CosmodromeAudioEngine,
  PetVoiceEngine,
  type VoiceStatus,
} from "@cosmodrome/audio-engine";
import {
  ISLANDS,
  type ArtifactId,
  type EdgeTelemetrySnapshot,
  type IslandId,
  type PassportSession,
  type QualityTier,
  type WorldMood,
} from "@cosmodrome/contracts";
import { CosmodromeShell } from "@cosmodrome/os-shell";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  bootstrapPassport,
  fetchEdgeTelemetry,
  rotatePassportSession,
} from "../lib/gatewayClient";

const CosmodromeCanvas = dynamic(
  () => import("../components/CosmodromeCanvas").then((mod) => mod.CosmodromeCanvas),
  { ssr: false },
);

export default function HubPage() {
  const [activeIsland, setActiveIsland] = useState<IslandId>("hub");
  const [isStoryMode, setIsStoryMode] = useState(false);
  const [guideEnabled, setGuideEnabled] = useState(true);
  const [chapterBanner, setChapterBanner] = useState<string | null>(null);

  const [petSpeechBubble, setPetSpeechBubble] = useState<string | null>(null);
  const [petVoiceEnabled, setPetVoiceEnabled] = useState(true);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>("idle");

  const [mood, setMood] = useState<WorldMood>("auto");
  const [quality, setQuality] = useState<QualityTier>("ultra");
  const [fps, setFps] = useState(60);
  const [session, setSession] = useState<PassportSession | null>(null);
  const [telemetry, setTelemetry] = useState<EdgeTelemetrySnapshot | null>(null);

  const [completedTasks, setCompletedTasks] = useState<string[]>([]);
  const [unlockedArtifacts, setUnlockedArtifacts] = useState<ArtifactId[]>(["explorer-compass"]);

  const [harborLit, setHarborLit] = useState(false);
  const [peelPercent, setPeelPercent] = useState(100);
  const [studioTint, setStudioTint] = useState("#ec4899");
  const [wheelSpinBoost, setWheelSpinBoost] = useState(0);
  const [ringGameActive, setRingGameActive] = useState(false);
  const [ringsCaught, setRingsCaught] = useState(0);
  const [stormSurge, setStormSurge] = useState(false);
  const [skyLanterns, setSkyLanterns] = useState<{ id: string; text: string; x: number; z: number }[]>([
    { id: "init-1", text: "Warm winds!", x: -1.8, z: -2.4 },
  ]);

  const audioEngine = useMemo(() => new CosmodromeAudioEngine(), []);
  const voiceEngine = useMemo(() => new PetVoiceEngine(), []);
  const audioEnergyRef = useRef(0);
  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reactionIdxRef = useRef(0);

  useEffect(() => {
    voiceEngine.onStatusChange(setVoiceStatus);
    const spectrum = new Uint8Array(16);
    let rafId = 0;

    const sample = () => {
      audioEnergyRef.current = audioEngine.sampleSpectrum(spectrum);
      rafId = requestAnimationFrame(sample);
    };
    rafId = requestAnimationFrame(sample);

    return () => {
      cancelAnimationFrame(rafId);
      audioEngine.dispose();
      voiceEngine.stopSpeaking();
      voiceEngine.stopListening();
    };
  }, [audioEngine, voiceEngine]);

  useEffect(() => {
    let active = true;
    let interval: ReturnType<typeof setInterval> | undefined;

    const init = async () => {
      const passport = await bootstrapPassport();
      if (!active) return;
      setSession(passport);

      if (passport.mode === "live-gateway") {
        const snap = await fetchEdgeTelemetry();
        if (active && snap) setTelemetry(snap);

        interval = setInterval(() => {
          void fetchEdgeTelemetry().then((nextSnap) => {
            if (active && nextSnap) setTelemetry(nextSnap);
          });
        }, 10_000);
      }
    };
    void init();

    return () => {
      active = false;
      if (interval) clearInterval(interval);
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
    };
  }, []);

  const showBanner = useCallback((label: string) => {
    setChapterBanner(label);
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = setTimeout(() => setChapterBanner(null), 2400);
  }, []);

  const petSay = useCallback(
    (islandId: IslandId, line: string, speakAloud = true, durationMs = 5200) => {
      setPetSpeechBubble(line);
      if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
      bubbleTimerRef.current = setTimeout(() => setPetSpeechBubble(null), durationMs);

      if (speakAloud && petVoiceEnabled) {
        const comp = ISLANDS[islandId].companion;
        voiceEngine.speak(line, { pitch: comp.voicePitch, rate: comp.voiceRate });
      }
    },
    [petVoiceEnabled, voiceEngine],
  );

  const completeTask = useCallback((taskId: string, artifactReward?: ArtifactId) => {
    setCompletedTasks((prev) => (prev.includes(taskId) ? prev : [...prev, taskId]));
    if (artifactReward) {
      setUnlockedArtifacts((prev) =>
        prev.includes(artifactReward) ? prev : [...prev, artifactReward],
      );
    }
  }, []);

  const handleSailToIsland = useCallback(
    (id: IslandId) => {
      setActiveIsland(id);
      setIsStoryMode(id !== "hub" || isStoryMode);
      audioEngine.setBiome(ISLANDS[id].audioBiome);
      audioEngine.playSfx("warp");
      showBanner(`${ISLANDS[id].chapterTitle} — ${ISLANDS[id].name}`);
      if (id !== "hub") {
        completeTask("hub-sail");
      }
      petSay(id, ISLANDS[id].companion.greeting, true, 6000);
    },
    [audioEngine, completeTask, isStoryMode, petSay, showBanner],
  );

  const handleReturnToOverworld = useCallback(() => {
    setIsStoryMode(false);
    setActiveIsland("hub");
    audioEngine.setBiome(ISLANDS.hub.audioBiome);
    showBanner("Open Sea Overworld — Sunlit Harbor");
    petSay("hub", "Back on the open sea! Pick any island to visit next.", true);
  }, [audioEngine, petSay, showBanner]);

  const handleUnlockExperience = useCallback(
    async (withAudio: boolean) => {
      await audioEngine.unlock(withAudio);
      audioEngine.setBiome(ISLANDS[activeIsland].audioBiome);
      if (withAudio) {
        audioEngine.playSfx("chime");
        setPetVoiceEnabled(true);
        petSay(activeIsland, ISLANDS[activeIsland].companion.greeting, true, 6500);
      } else {
        setPetVoiceEnabled(false);
        voiceEngine.setVoiceEnabled(false);
        petSay(activeIsland, ISLANDS[activeIsland].companion.greeting, false, 5200);
      }
    },
    [activeIsland, audioEngine, petSay, voiceEngine],
  );

  const handlePetTap = useCallback(() => {
    const island = ISLANDS[activeIsland];
    audioEngine.playSfx("chime");

    // In Guide Mode, tapping the pet alternates joyful pet reactions with the active quest hint!
    const nextTask = island.tasks.find((t) => !completedTasks.includes(t.id));
    if (guideEnabled && nextTask && reactionIdxRef.current % 2 === 1) {
      petSay(activeIsland, nextTask.spiritInstruction, true);
    } else {
      const reactions = island.companion.petReactions;
      const line = reactions[reactionIdxRef.current % reactions.length]!;
      petSay(activeIsland, line, true);
    }
    reactionIdxRef.current += 1;
  }, [activeIsland, audioEngine, completedTasks, guideEnabled, petSay]);

  const handlePetDragRelease = useCallback(() => {
    audioEngine.playSfx("warp");
    petSay(activeIsland, "Wheee! Smooth landing!", true, 3200);
  }, [activeIsland, audioEngine, petSay]);

  const handleReadCurrentStep = useCallback(() => {
    const island = ISLANDS[activeIsland];
    const nextTask = island.tasks.find((t) => !completedTasks.includes(t.id));
    const line = nextTask
      ? nextTask.spiritInstruction
      : `All quests in ${island.name} are complete! Ready to sail onward!`;
    petSay(activeIsland, line, true, 6000);
  }, [activeIsland, completedTasks, petSay]);

  const handleLightHarbor = useCallback(() => {
    setHarborLit(true);
    audioEngine.playSfx("chime");
    completeTask("hub-beacon");
    petSay("hub", ISLANDS.hub.tasks[0]!.completionNote, true);
  }, [audioEngine, completeTask, petSay]);

  const handleOpenChest = useCallback(() => {
    audioEngine.playSfx("chime");
    completeTask("hub-compass", "explorer-compass");
    petSay("hub", ISLANDS.hub.tasks[1]!.completionNote, true);
  }, [audioEngine, completeTask, petSay]);

  const handleSpinWheel = useCallback(() => {
    setWheelSpinBoost((n) => n + 1);
    audioEngine.playSfx("chime");
    completeTask("arcade-wheel");
    petSay("arcade", ISLANDS.arcade.tasks[0]!.completionNote, true);
  }, [audioEngine, completeTask, petSay]);

  const handleStartRingGame = useCallback(() => {
    setRingsCaught(0);
    setRingGameActive(true);
    audioEngine.playSfx("scanner");
    petSay("arcade", "Catch the 3 glowing golden rings floating above the arcade!", true);
  }, [audioEngine, petSay]);

  const handleCatchRing = useCallback(() => {
    audioEngine.playSfx("chime");
    setRingsCaught((prev) => {
      const next = prev + 1;
      if (next >= 3) {
        setRingGameActive(false);
        completeTask("arcade-rings", "ghost-lap-trophy");
        petSay("arcade", ISLANDS.arcade.tasks[1]!.completionNote, true);
      } else {
        petSay("arcade", `Nice catch! ${next} of 3 rings!`, true, 2500);
      }
      return next;
    });
  }, [audioEngine, completeTask, petSay]);

  const handleToggleStorm = useCallback(() => {
    setStormSurge((prev) => {
      const next = !prev;
      audioEngine.playSfx(next ? "scanner" : "chime");
      if (!next) {
        completeTask("foundry-storm");
        petSay("foundry", ISLANDS.foundry.tasks[1]!.completionNote, true);
      } else {
        petSay("foundry", "Whoa! Traffic storm surging! Hit Engage Breaker to stabilize!", true);
      }
      return next;
    });
  }, [audioEngine, completeTask, petSay]);

  const handleLaunchLantern = useCallback(
    (note: string) => {
      setSkyLanterns((prev) => [
        ...prev.slice(-6),
        {
          id: `l-${Date.now()}`,
          text: note,
          x: (Math.random() - 0.5) * 4.5,
          z: (Math.random() - 0.5) * 3.5,
        },
      ]);
      completeTask("signal-lantern");
      petSay("signal", ISLANDS.signal.tasks[2]!.completionNote, true);
    },
    [completeTask, petSay],
  );

  // Voice Command Router: player talks into mic -> pet replies aloud & executes action!
  const handleVoiceTranscript = useCallback(
    (transcript: string) => {
      const q = transcript.toLowerCase();

      if (q.includes("blossom") || q.includes("studio") || q.includes("garden") || q.includes("art")) {
        handleSailToIsland("studio");
        return;
      }
      if (q.includes("sunset") || q.includes("arcade") || q.includes("pier") || q.includes("game")) {
        handleSailToIsland("arcade");
        return;
      }
      if (q.includes("clockwork") || q.includes("foundry") || q.includes("mill") || q.includes("workshop")) {
        handleSailToIsland("foundry");
        return;
      }
      if (q.includes("lighthouse") || q.includes("signal") || q.includes("radio")) {
        handleSailToIsland("signal");
        return;
      }
      if (q.includes("open sea") || q.includes("harbor") || q.includes("home")) {
        handleReturnToOverworld();
        return;
      }
      if (q.includes("free roam") || q.includes("turn off guide") || q.includes("skip")) {
        setGuideEnabled(false);
        petSay(activeIsland, "Free roam unlocked! Enjoy exploring the open sea!", true);
        return;
      }
      if (q.includes("guide") || q.includes("walkthrough") || q.includes("help") || q.includes("next")) {
        setGuideEnabled(true);
        handleReadCurrentStep();
        return;
      }
      if (q.includes("light") || q.includes("fire") || q.includes("beacon")) {
        handleLightHarbor();
        return;
      }
      if (q.includes("spin") || q.includes("wheel")) {
        handleSpinWheel();
        return;
      }
      if (q.includes("backend") || q.includes("go") || q.includes("security") || q.includes("who")) {
        petSay(
          activeIsland,
          "Downstairs runs Siddharth's Go edge gateway with Redis rate limits and Ed25519 Passport auth!",
          true,
          6000,
        );
        return;
      }

      petSay(
        activeIsland,
        `I heard "${transcript}"! Try saying "guide me", "sail to Sunset Pier", or "free roam"!`,
        true,
        5500,
      );
    },
    [
      activeIsland,
      handleLightHarbor,
      handleReadCurrentStep,
      handleReturnToOverworld,
      handleSailToIsland,
      handleSpinWheel,
      petSay,
    ],
  );

  const handleStartVoiceTalk = useCallback(() => {
    if (voiceStatus === "listening") {
      voiceEngine.stopListening();
      return;
    }
    audioEngine.playSfx("scanner");
    voiceEngine.startListening(
      handleVoiceTranscript,
      (errMsg) => petSay(activeIsland, errMsg, false, 4500),
    );
  }, [activeIsland, audioEngine, handleVoiceTranscript, petSay, voiceEngine, voiceStatus]);

  const handleTogglePetVoice = useCallback(() => {
    setPetVoiceEnabled((prev) => {
      const next = !prev;
      voiceEngine.setVoiceEnabled(next);
      return next;
    });
  }, [voiceEngine]);

  const handleRotateSession = useCallback(async () => {
    const next = await rotatePassportSession();
    setSession(next);
    const snap = await fetchEdgeTelemetry();
    if (snap) setTelemetry(snap);
  }, []);

  return (
    <CosmodromeShell
      activeIsland={activeIsland}
      isStoryMode={isStoryMode}
      onSailToIsland={handleSailToIsland}
      onReturnToOverworld={handleReturnToOverworld}
      mood={mood}
      onChangeMood={setMood}
      quality={quality}
      onChangeQuality={setQuality}
      fps={fps}
      session={session}
      telemetry={telemetry}
      onRotateSession={handleRotateSession}
      unlockedArtifacts={unlockedArtifacts}
      completedTasks={completedTasks}
      onCompleteTask={completeTask}
      guideEnabled={guideEnabled}
      onToggleGuideEnabled={() => setGuideEnabled((g) => !g)}
      voiceStatus={voiceStatus}
      petVoiceEnabled={petVoiceEnabled}
      onTogglePetVoice={handleTogglePetVoice}
      onStartVoiceTalk={handleStartVoiceTalk}
      onReadCurrentStep={handleReadCurrentStep}
      onUnlockExperience={handleUnlockExperience}
      chapterBanner={chapterBanner}
      storyActions={{
        harborLit,
        onLightHarbor: handleLightHarbor,
        onOpenChest: handleOpenChest,
        peelPercent,
        onChangePeel: setPeelPercent,
        studioTint,
        onChangeStudioTint: setStudioTint,
        onSpinWheel: handleSpinWheel,
        ringGameActive,
        ringsCaught,
        onStartRingGame: handleStartRingGame,
        stormSurge,
        onToggleStorm: handleToggleStorm,
        onLaunchLantern: handleLaunchLantern,
      }}
      audioEngine={audioEngine}
    >
      <CosmodromeCanvas
        activeIsland={activeIsland}
        isStoryMode={isStoryMode}
        onSelectIsland={handleSailToIsland}
        onHoverIsland={() => audioEngine.playSfx("tick")}
        petSpeechBubble={petSpeechBubble}
        isPetSpeaking={voiceStatus === "speaking"}
        onPetTap={handlePetTap}
        onPetDragRelease={handlePetDragRelease}
        mood={mood}
        quality={quality}
        onFpsSample={setFps}
        audioEnergyRef={audioEnergyRef}
        storyState={{
          harborLit,
          peelPercent,
          studioTint,
          wheelSpinBoost,
          ringGameActive,
          ringsCaught,
          stormSurge,
          skyLanterns,
        }}
        onLightHarbor={handleLightHarbor}
        onOpenChest={handleOpenChest}
        onCatchRing={handleCatchRing}
        onSpinWheel={handleSpinWheel}
      />
    </CosmodromeShell>
  );
}
