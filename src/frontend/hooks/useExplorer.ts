import { useEffect, useMemo, useState } from "react";
import { exercises, fullBodyExercises } from "../data/exercises";
import type {
  Equipment,
  Gender,
  Muscle,
  Orientation,
  TrainingMode,
} from "../types";

export type FocusPreset =
  | "Custom"
  | "Full Body"
  | "Upper Body"
  | "Core"
  | "Lower Body";

const UPPER_BODY_FOCUS: Muscle[] = [
  "Neck",
  "Chest",
  "Upper Chest",
  "Shoulders",
  "Front Deltoid",
  "Rear Deltoid",
  "Biceps",
  "Triceps",
  "Forearms",
  "Upper Lats",
  "Mid Lats",
  "Lower Lats",
  "Upper Trapezius",
  "Mid Trapezius",
  "Lower Trapezius",
];

const CORE_FOCUS: Muscle[] = [
  "Core",
  "Upper Abs",
  "Lower Abs",
  "Obliques",
  "Lower Back",
];

const LOWER_BODY_FOCUS: Muscle[] = [
  "Quads",
  "Adductors",
  "Hamstring",
  "Tibialis",
  "Calves",
  "Gluteal",
];

const UPPER_BODY_PRESET_MUSCLES: Muscle[] = [
  "Neck",
  "Chest",
  "Shoulders",
  "Biceps",
  "Triceps",
  "Forearms",
  "Upper Lats",
  "Upper Trapezius",
];

const CORE_PRESET_MUSCLES: Muscle[] = [
  "Core",
  "Obliques",
  "Lower Back",
];

const LOWER_BODY_PRESET_MUSCLES: Muscle[] = [
  "Quads",
  "Adductors",
  "Hamstring",
  "Gluteal",
  "Tibialis",
  "Calves",
];

export const TRAINING_TYPE_DETAILS: Record<
  TrainingMode,
  {
    title: TrainingMode;
    prescription: string;
    intensity: string;
    setsReps: string;
    rest: string;
    promptNote: string;
  }
> = {
  "Fat Loss": {
    title: "Fat Loss",
    prescription: "3 × 15 · 30s rest",
    intensity: "Moderate-to-high metabolic pace",
    setsReps: "3 sets × 15 repetitions",
    rest: "30 seconds rest between sets",
    promptNote:
      "Your routine will use higher repetitions with short rest breaks to keep your heart rate elevated.",
  },
  Cardio: {
    title: "Cardio",
    prescription: "40s work / 20s rest × 4 rounds",
    intensity: "Sustained aerobic & interval effort",
    setsReps: "4 rounds × 40 seconds active work",
    rest: "20 seconds recovery between rounds",
    promptNote:
      "Your routine will follow timed work-and-rest intervals focused on stamina and conditioning.",
  },
  "Muscle Building": {
    title: "Muscle Building",
    prescription: "4 × 10 · 60s rest",
    intensity: "Moderate-to-heavy controlled tension",
    setsReps: "4 sets × 8–12 repetitions",
    rest: "60 seconds rest between sets",
    promptNote:
      "Your routine will use moderate repetition volume with steady rest periods to support hypertrophy.",
  },
  "Strength Building": {
    title: "Strength Building",
    prescription: "4 × 5 · 120s rest",
    intensity: "High-effort compound focus",
    setsReps: "4 sets × 4–6 repetitions",
    rest: "90–120 seconds rest between sets",
    promptNote:
      "Your routine will prescribe lower repetitions with longer rest intervals for maximal force output.",
  },
};

function capitalizeWords(value: string): string {
  return value.replace(/\b([a-zA-Z])/g, (match) => match.toUpperCase());
}

function detectCategoryFromMuscles(muscles: Muscle[]): FocusPreset {
  if (muscles.length === 0) return "Custom";
  const allUpper = muscles.every((m) => UPPER_BODY_FOCUS.includes(m));
  if (allUpper) return "Upper Body";
  const allCore = muscles.every((m) => CORE_FOCUS.includes(m));
  if (allCore) return "Core";
  const allLower = muscles.every((m) => LOWER_BODY_FOCUS.includes(m));
  if (allLower) return "Lower Body";
  return "Custom";
}

export function useExplorer() {
  const [gender, setGender] = useState<Gender>("Man");
  const [orientation, setOrientation] = useState<Orientation>("Front");
  const [selected, setSelected] = useState<Muscle[]>([]);
  const [focusPreset, setFocusPreset] = useState<FocusPreset>("Custom");
  const [mode, setMode] = useState<TrainingMode>("Fat Loss");
  const [equipment, setEquipment] = useState<Equipment>("No Equipment / Bodyweight");
  const [routineState, setRoutineState] = useState<"idle" | "loading" | "results">("idle");
  const [loadingMessage, setLoadingMessage] = useState(0);
  const [explorerName, setExplorerNameState] = useState("");
  const [explorerAge, setExplorerAge] = useState("");
  const [explorerHeight, setExplorerHeight] = useState("");
  const [explorerWeight, setExplorerWeight] = useState("");

  const fullBody = focusPreset === "Full Body";

  const focusArea: FocusPreset | null = fullBody
    ? "Full Body"
    : selected.length > 0
      ? focusPreset
      : null;

  const prescription = TRAINING_TYPE_DETAILS[mode].prescription;

  const list = useMemo(() => {
    if (fullBody) {
      return fullBodyExercises[equipment].map((exercise) => ({
        ...exercise,
        level: mode,
        reps: prescription,
        equipment,
      }));
    }

    const suggestions = new Map<
      string,
      {
        name: string;
        tag: string;
        level: TrainingMode;
        reps: string;
        equipment: Equipment;
      }
    >();

    for (const muscle of selected) {
      for (const exercise of exercises[muscle].slice(0, 4)) {
        const name = equipment === "Gym Equipment" ? exercise.gym : exercise.bodyweight;
        const existing = suggestions.get(name);
        if (existing) {
          const tags = existing.tag.split(" · ");
          if (!tags.includes(muscle)) {
            existing.tag = [...tags, muscle].join(" · ");
          }
          continue;
        }

        suggestions.set(name, {
          name,
          tag: muscle,
          level: mode,
          reps: prescription,
          equipment,
        });
      }
    }

    return [...suggestions.values()];
  }, [selected, fullBody, mode, equipment, prescription]);

  const metricErrors = {
    age: explorerAge && (+explorerAge < 10 || +explorerAge > 100) ? "10–100" : "",
    height: explorerHeight && (+explorerHeight < 100 || +explorerHeight > 250) ? "100–250 cm" : "",
    weight: explorerWeight && (+explorerWeight < 25 || +explorerWeight > 300) ? "25–300 kg" : "",
  };

  useEffect(() => {
    if (routineState !== "loading") return;
    setLoadingMessage(0);
    const messageTimer = window.setInterval(
      () => setLoadingMessage((current) => (current + 1) % 2),
      1200,
    );
    const resultTimer = window.setTimeout(() => setRoutineState("results"), 3500);
    return () => {
      window.clearInterval(messageTimer);
      window.clearTimeout(resultTimer);
    };
  }, [routineState]);

  const setExplorerName = (raw: string) => {
    setExplorerNameState(capitalizeWords(raw));
  };

  const selectMuscle = (muscle: Muscle) => {
    const nextSelected = selected.includes(muscle)
      ? selected.filter((item) => item !== muscle)
      : [...selected, muscle];
    setSelected(nextSelected);
    setFocusPreset(detectCategoryFromMuscles(nextSelected));
    setRoutineState("idle");
  };

  const removeMuscle = (muscle: Muscle) => {
    const nextSelected = selected.filter((item) => item !== muscle);
    setSelected(nextSelected);
    setFocusPreset(detectCategoryFromMuscles(nextSelected));
    setRoutineState("idle");
  };

  const resetFocus = () => {
    setSelected([]);
    setFocusPreset("Custom");
    setRoutineState("idle");
  };

  const selectFocusPreset = (preset: FocusPreset) => {
    if (preset === "Custom") {
      setFocusPreset("Custom");
      setRoutineState("idle");
      return;
    }

    if (focusPreset === preset) {
      setFocusPreset("Custom");
      setSelected([]);
      setRoutineState("idle");
      return;
    }

    setFocusPreset(preset);
    if (preset === "Full Body") {
      setSelected([]);
    } else if (preset === "Upper Body") {
      setSelected(UPPER_BODY_PRESET_MUSCLES);
    } else if (preset === "Core") {
      setSelected(CORE_PRESET_MUSCLES);
    } else if (preset === "Lower Body") {
      setSelected(LOWER_BODY_PRESET_MUSCLES);
    }
    setRoutineState("idle");
  };

  const updateMode = (nextMode: TrainingMode) => {
    setMode(nextMode);
    setRoutineState("idle");
  };

  const updateEquipment = (nextEquipment: Equipment) => {
    setEquipment(nextEquipment);
    setRoutineState("idle");
  };

  return {
    gender,
    setGender,
    orientation,
    setOrientation,
    selected,
    fullBody,
    focusPreset,
    mode,
    equipment,
    routineState,
    setRoutineState,
    loadingMessage,
    explorerName,
    setExplorerName,
    explorerAge,
    setExplorerAge,
    explorerHeight,
    setExplorerHeight,
    explorerWeight,
    setExplorerWeight,
    focusArea,
    list,
    metricErrors,
    selectMuscle,
    removeMuscle,
    resetFocus,
    selectFocusPreset,
    updateMode,
    updateEquipment,
  };
}