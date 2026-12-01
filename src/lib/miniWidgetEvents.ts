export type MiniWidgetDisplayState = 'open' | 'minimized' | 'closed';

export const MINI_FORUM_STATE_STORAGE_KEY = 'synapse_mini_forum_state_v1';
export const MINI_FORUM_OPEN_EVENT = 'synapse:mini-forum-open';
export const MINI_FORUM_STATE_EVENT = 'synapse:mini-forum-state';

export const MINI_PERIODIC_STATE_STORAGE_KEY = 'synapse_mini_periodic_state_v1';
export const MINI_PERIODIC_OPEN_EVENT = 'synapse:mini-periodic-open';
export const MINI_PERIODIC_STATE_EVENT = 'synapse:mini-periodic-state';

export type MiniUtilitiesTab = 'calc' | 'convert' | 'chem' | 'formulas';

export interface MiniUtilitiesOpenDetail {
  state?: MiniWidgetDisplayState;
  onlyIfOpen?: boolean;
  tab?: MiniUtilitiesTab;
}

export const MINI_UTILITIES_STATE_STORAGE_KEY = 'synapse_mini_utilities_state_v1';
export const MINI_UTILITIES_OPEN_EVENT = 'synapse:mini-utilities-open';
export const MINI_UTILITIES_STATE_EVENT = 'synapse:mini-utilities-state';

export const MINI_SUBJECT_TOOL_STATE_STORAGE_KEY = 'synapse_mini_subject_tool_state_v1';
export const MINI_SUBJECT_TOOL_OPEN_EVENT = 'synapse:mini-subject-tool-open';
export const MINI_SUBJECT_TOOL_STATE_EVENT = 'synapse:mini-subject-tool-state';

export function readStoredMiniForumState(): MiniWidgetDisplayState {
  if (typeof window === 'undefined') return 'open';
  try {
    const saved = localStorage.getItem(MINI_FORUM_STATE_STORAGE_KEY);
    if (saved === 'open' || saved === 'minimized' || saved === 'closed') {
      return saved;
    }
    return window.innerWidth >= 1024 ? 'open' : 'minimized';
  } catch {
    return 'open';
  }
}

export function readStoredMiniPeriodicState(): MiniWidgetDisplayState {
  if (typeof window === 'undefined') return 'minimized';
  try {
    const saved = localStorage.getItem(MINI_PERIODIC_STATE_STORAGE_KEY);
    if (saved === 'open' || saved === 'minimized' || saved === 'closed') {
      return saved;
    }
    return 'minimized';
  } catch {
    return 'minimized';
  }
}

export function readStoredMiniUtilitiesState(): MiniWidgetDisplayState {
  if (typeof window === 'undefined') return 'minimized';
  try {
    const saved = localStorage.getItem(MINI_UTILITIES_STATE_STORAGE_KEY);
    if (saved === 'open' || saved === 'minimized' || saved === 'closed') {
      return saved;
    }
    return 'minimized';
  } catch {
    return 'minimized';
  }
}

export function readStoredMiniSubjectToolState(): MiniWidgetDisplayState {
  if (typeof window === 'undefined') return 'minimized';
  try {
    const saved = localStorage.getItem(MINI_SUBJECT_TOOL_STATE_STORAGE_KEY);
    if (saved === 'open' || saved === 'minimized' || saved === 'closed') {
      return saved;
    }
    return 'minimized';
  } catch {
    return 'minimized';
  }
}


