// طبقة التخزين والحالة - شمس تكس
import { useEffect, useState, useCallback } from "react";

export interface Stage {
  id: string;
  name: string;
  price: number;
}

export interface Dyehouse {
  id: string;
  name: string;
  stages: Stage[];
}

export interface Preset {
  id: string;
  name: string;        // اسم الخامة
  dyehouseId: string;  // المصبغة المرتبطة
  stageIds: string[];  // المراحل المختارة من تلك المصبغة
}

export interface AppData {
  dyehouses: Dyehouse[];
  presets: Preset[];
}

const STORAGE_KEY = "shamstex_data_v1";

const uid = () =>
  (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36));

const seed = (): AppData => {
  const d1: Dyehouse = {
    id: uid(),
    name: "مصبغة النور",
    stages: [
      { id: uid(), name: "غسيل", price: 5 },
      { id: uid(), name: "صباغة", price: 12 },
      { id: uid(), name: "تثبيت", price: 4 },
      { id: uid(), name: "تجفيف", price: 3 },
    ],
  };
  const d2: Dyehouse = {
    id: uid(),
    name: "مصبغة الأمانة",
    stages: [
      { id: uid(), name: "غسيل", price: 6 },
      { id: uid(), name: "صباغة", price: 14 },
      { id: uid(), name: "كومباكت", price: 7 },
    ],
  };
  return {
    dyehouses: [d1, d2],
    presets: [
      {
        id: uid(),
        name: "سنجل قطن",
        dyehouseId: d1.id,
        stageIds: [d1.stages[0].id, d1.stages[1].id, d1.stages[2].id],
      },
      {
        id: uid(),
        name: "فُل ليكرا",
        dyehouseId: d2.id,
        stageIds: [d2.stages[0].id, d2.stages[1].id, d2.stages[2].id],
      },
    ],
  };
};

const load = (): AppData => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed();
    const parsed = JSON.parse(raw) as AppData;
    if (!parsed.dyehouses) return seed();
    return parsed;
  } catch {
    return seed();
  }
};

// ----- Singleton store with subscription -----
let _data: AppData = load();
const listeners = new Set<() => void>();

const persist = () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(_data));
  listeners.forEach((l) => l());
};

export const store = {
  get: () => _data,
  subscribe: (cb: () => void) => {
    listeners.add(cb);
    return () => listeners.delete(cb);
  },

  // Dyehouses
  addDyehouse: (name: string) => {
    _data = { ..._data, dyehouses: [..._data.dyehouses, { id: uid(), name, stages: [] }] };
    persist();
  },
  renameDyehouse: (id: string, name: string) => {
    _data = {
      ..._data,
      dyehouses: _data.dyehouses.map((d) => (d.id === id ? { ...d, name } : d)),
    };
    persist();
  },
  deleteDyehouse: (id: string) => {
    _data = {
      dyehouses: _data.dyehouses.filter((d) => d.id !== id),
      presets: _data.presets.filter((p) => p.dyehouseId !== id),
    };
    persist();
  },

  // Stages
  addStage: (dyehouseId: string, name: string, price: number) => {
    _data = {
      ..._data,
      dyehouses: _data.dyehouses.map((d) =>
        d.id === dyehouseId
          ? { ...d, stages: [...d.stages, { id: uid(), name, price }] }
          : d,
      ),
    };
    persist();
  },
  updateStage: (dyehouseId: string, stageId: string, name: string, price: number) => {
    _data = {
      ..._data,
      dyehouses: _data.dyehouses.map((d) =>
        d.id === dyehouseId
          ? {
              ...d,
              stages: d.stages.map((s) => (s.id === stageId ? { ...s, name, price } : s)),
            }
          : d,
      ),
    };
    persist();
  },
  deleteStage: (dyehouseId: string, stageId: string) => {
    _data = {
      dyehouses: _data.dyehouses.map((d) =>
        d.id === dyehouseId ? { ...d, stages: d.stages.filter((s) => s.id !== stageId) } : d,
      ),
      presets: _data.presets.map((p) =>
        p.dyehouseId === dyehouseId
          ? { ...p, stageIds: p.stageIds.filter((sid) => sid !== stageId) }
          : p,
      ),
    };
    persist();
  },

  // Presets
  addPreset: (name: string, dyehouseId: string, stageIds: string[]) => {
    _data = {
      ..._data,
      presets: [..._data.presets, { id: uid(), name, dyehouseId, stageIds }],
    };
    persist();
  },
  updatePreset: (id: string, name: string, dyehouseId: string, stageIds: string[]) => {
    _data = {
      ..._data,
      presets: _data.presets.map((p) =>
        p.id === id ? { ...p, name, dyehouseId, stageIds } : p,
      ),
    };
    persist();
  },
  deletePreset: (id: string) => {
    _data = { ..._data, presets: _data.presets.filter((p) => p.id !== id) };
    persist();
  },
};

// UI Mode (compact bar / expanded settings)
export type UIMode = "compact" | "expanded";
const UI_MODE_KEY = "shamstex_ui_mode_v1";

const loadUIMode = (): UIMode => {
  try {
    const v = localStorage.getItem(UI_MODE_KEY);
    return v === "expanded" ? "expanded" : "compact";
  } catch {
    return "compact";
  }
};

let _uiMode: UIMode = loadUIMode();
const uiListeners = new Set<() => void>();

export const uiStore = {
  get: () => _uiMode,
  set: (mode: UIMode) => {
    _uiMode = mode;
    try { localStorage.setItem(UI_MODE_KEY, mode); } catch {}
    uiListeners.forEach((l) => l());
  },
  toggle: () => uiStore.set(_uiMode === "compact" ? "expanded" : "compact"),
  subscribe: (cb: () => void) => {
    uiListeners.add(cb);
    return () => uiListeners.delete(cb);
  },
};

export const useUIMode = (): [UIMode, (m: UIMode) => void] => {
  const [mode, setMode] = useState<UIMode>(uiStore.get());
  useEffect(() => {
    const unsub = uiStore.subscribe(() => setMode(uiStore.get()));
    return () => { unsub(); };
  }, []);
  return [mode, uiStore.set];
};

// React hook
export const useStore = () => {
  const [data, setData] = useState<AppData>(store.get());
  useEffect(() => {
    const unsub = store.subscribe(() => setData({ ...store.get() }));
    return () => { unsub; };
  }, []);
  return data;
};

export const calcTotal = (dyehouse: Dyehouse | undefined, stageIds: Set<string> | string[]) => {
  if (!dyehouse) return 0;
  const set = stageIds instanceof Set ? stageIds : new Set(stageIds);
  return dyehouse.stages
    .filter((s) => set.has(s.id))
    .reduce((sum, s) => sum + (Number(s.price) || 0), 0);
};

export { uid };

// Helper hook for selection state per dyehouse
export const useSelection = () => {
  const [sel, setSel] = useState<Record<string, Set<string>>>({});
  const toggle = useCallback((dyehouseId: string, stageId: string) => {
    setSel((prev) => {
      const cur = new Set(prev[dyehouseId] ?? []);
      if (cur.has(stageId)) cur.delete(stageId);
      else cur.add(stageId);
      return { ...prev, [dyehouseId]: cur };
    });
  }, []);
  const set = useCallback((dyehouseId: string, ids: string[]) => {
    setSel((prev) => ({ ...prev, [dyehouseId]: new Set(ids) }));
  }, []);
  const clear = useCallback((dyehouseId: string) => {
    setSel((prev) => ({ ...prev, [dyehouseId]: new Set() }));
  }, []);
  return { sel, toggle, set, clear };
};
