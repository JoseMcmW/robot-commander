import { create } from 'zustand';

export type Activity =
  | 'idle' | 'listening' | 'thinking' | 'scanning' | 'moving' | 'arrived' | 'not_found';

interface RobotState {
  activity: Activity;
  x: number;
  y: number;
  rotation: number;
  isMoving: boolean;
  currentAction: string;
  commandHistory: string[];
  // Campos para feedback visual
  targetObject: string | null;
  targetPosition: 'left' | 'center' | 'right' | null;
  targetVerticalPosition: 'top' | 'middle' | 'bottom' | null;
  // Coordenadas normalizadas del target (para posición exacta en canvas)
  targetNormalizedX: number | null;
  targetNormalizedY: number | null;
  lastReasoning: string | null;
}

interface RobotActions {
  /** Avanza (positivo) o retrocede (negativo) la cantidad de px indicada */
  moveBy: (distance: number) => void;
  /** Gira a la derecha (positivo) o a la izquierda (negativo) los grados indicados */
  turnBy: (degrees: number) => void;
  stop: () => void;
  setActivity: (activity: Activity) => void;
  addCommand: (cmd: string) => void;
  setTarget: (
    object: string | null,
    position: 'left' | 'center' | 'right' | null,
    verticalPosition?: 'top' | 'middle' | 'bottom' | null,
    normalizedX?: number | null,
    normalizedY?: number | null
  ) => void;
  setReasoning: (reasoning: string | null) => void;
  clearTarget: () => void;
}

export const useRobotStore = create<RobotState & RobotActions>((set) => ({
  x: 300,
  y: 450, // Empieza más abajo para poder moverse hacia arriba
  rotation: -90, // Apuntando hacia arriba inicialmente
  activity: 'idle',
  isMoving: false,
  currentAction: 'Listo 🤖',
  commandHistory: [],
  targetObject: null,
  targetPosition: null,
  targetVerticalPosition: null,
  targetNormalizedX: null,
  targetNormalizedY: null,
  lastReasoning: null,

  moveBy: (distance) => set((state) => {
    const rad = (state.rotation * Math.PI) / 180;
    return {
      x: Math.max(40, Math.min(560, state.x + Math.cos(rad) * distance)),
      y: Math.max(40, Math.min(560, state.y + Math.sin(rad) * distance)),
      isMoving: true,
      currentAction: distance < 0 ? 'Retrocediendo ⬇️' : 'Avanzando ⬆️'
    };
  }),

  turnBy: (degrees) => set((state) => ({
    rotation: state.rotation + degrees,
    currentAction: degrees < 0 ? 'Girando ⬅️' : 'Girando ➡️'
  })),

  stop: () => set({
    isMoving: false,
    currentAction: 'Listo 🤖'
  }),

  setActivity: (activity) => set({ activity }),

  addCommand: (cmd) => set((state) => ({
    commandHistory: [...state.commandHistory, cmd].slice(-10)
  })),

  setTarget: (object, position, verticalPosition = null, normalizedX = null, normalizedY = null) => set({
    targetObject: object,
    targetPosition: position,
    targetVerticalPosition: verticalPosition,
    targetNormalizedX: normalizedX,
    targetNormalizedY: normalizedY
  }),

  setReasoning: (reasoning) => set({
    lastReasoning: reasoning
  }),

  clearTarget: () => set({
    targetObject: null,
    targetPosition: null,
    targetVerticalPosition: null,
    targetNormalizedX: null,
    targetNormalizedY: null
  })
}));