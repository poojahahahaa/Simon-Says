import { useEffect, useRef } from 'react';
import { GardenSceneManager } from '../scene/GardenSceneManager';
import { GardenObjectId, GameScreenState, LevelId, VisualIntensity } from '../types/game';

interface GardenCanvasProps {
  screenState: GameScreenState;
  activeLevel: LevelId;
  visualIntensity: VisualIntensity;
  focusedObject: GardenObjectId | null;
  cueTarget: GardenObjectId | null;
  pulseSignal: { id: GardenObjectId; seq: number } | null;
  celebrationSignal: { targetId?: GardenObjectId; seq: number } | null;
  explorerListening: boolean;
  canDwellSelect: boolean;
  gazeDwellEnabled: boolean;
  gazeDwellMs: number;
  modalOpen: boolean;
  dwellRingRef: React.RefObject<SVGCircleElement | null>;
  onSelectObject: (id: GardenObjectId) => void;
  onHoverObject: (id: GardenObjectId | null) => void;
}

const RETICLE_CIRCUMFERENCE = 2 * Math.PI * 18;

export function GardenCanvas({
  screenState,
  activeLevel,
  visualIntensity,
  focusedObject,
  cueTarget,
  pulseSignal,
  celebrationSignal,
  explorerListening,
  canDwellSelect,
  gazeDwellEnabled,
  gazeDwellMs,
  modalOpen,
  dwellRingRef,
  onSelectObject,
  onHoverObject,
}: GardenCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const managerRef = useRef<GardenSceneManager | null>(null);
  const callbacksRef = useRef({ onSelectObject, onHoverObject, dwellRingRef });

  callbacksRef.current = { onSelectObject, onHoverObject, dwellRingRef };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const manager = new GardenSceneManager(container, {
      onSelectObject: (id) => callbacksRef.current.onSelectObject(id),
      onHoverObject: (id) => callbacksRef.current.onHoverObject(id),
      onDwellProgress: (progress) => {
        const ring = callbacksRef.current.dwellRingRef.current;
        if (!ring) return;
        const clamped = Math.max(0, Math.min(1, progress));
        ring.style.strokeDashoffset = String(RETICLE_CIRCUMFERENCE * (1 - clamped));
        ring.style.opacity = clamped > 0.02 ? '1' : '0';
      },
    });
    managerRef.current = manager;

    return () => {
      manager.dispose();
      managerRef.current = null;
    };
  }, []);

  useEffect(() => {
    managerRef.current?.setScreenState(screenState);
  }, [screenState]);

  useEffect(() => {
    managerRef.current?.setActiveLevel(activeLevel);
  }, [activeLevel]);

  useEffect(() => {
    managerRef.current?.setVisualIntensity(visualIntensity);
  }, [visualIntensity]);

  useEffect(() => {
    managerRef.current?.setFocusedObject(focusedObject);
  }, [focusedObject]);

  useEffect(() => {
    managerRef.current?.setCueHighlight(cueTarget);
  }, [cueTarget]);

  useEffect(() => {
    managerRef.current?.setExplorerListening(explorerListening);
  }, [explorerListening]);

  useEffect(() => {
    managerRef.current?.setModalOpen(modalOpen);
  }, [modalOpen]);

  useEffect(() => {
    managerRef.current?.setDwellConfig(canDwellSelect, gazeDwellEnabled, gazeDwellMs);
  }, [canDwellSelect, gazeDwellEnabled, gazeDwellMs]);

  useEffect(() => {
    if (pulseSignal) {
      managerRef.current?.triggerObjectPulse(pulseSignal.id);
    }
  }, [pulseSignal]);

  useEffect(() => {
    if (celebrationSignal) {
      managerRef.current?.triggerSuccessBurst(celebrationSignal.targetId);
    }
  }, [celebrationSignal]);

  return (
    <div
      ref={mountRef}
      data-testid="garden-canvas-container"
      className="fixed inset-0 w-full h-full z-0"
      aria-label="First-Person 3D Enchanted Forest"
    />
  );
}
