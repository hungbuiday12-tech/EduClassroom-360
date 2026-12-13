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

const UI_DECLUTTER_MIGRATION_KEY = 'synapse_ui_declutter_v2';

function ensureDeclutterMigration(): void {
  if (typeof window === 'undefined') return;
  try {
    if (localStorage.getItem(UI_DECLUTTER_MIGRATION_KEY) === '1') return;
    localStorage.setItem(MINI_FORUM_STATE_STORAGE_KEY, 'closed');
    localStorage.setItem(MINI_PERIODIC_STATE_STORAGE_KEY, 'closed');
    localStorage.setItem(MINI_UTILITIES_STATE_STORAGE_KEY, 'closed');
    localStorage.setItem(MINI_SUBJECT_TOOL_STATE_STORAGE_KEY, 'closed');
    localStorage.setItem(UI_DECLUTTER_MIGRATION_KEY, '1');
  } catch {}
}

export function readStoredMiniForumState(): MiniWidgetDisplayState {
  if (typeof window === 'undefined') return 'closed';
  ensureDeclutterMigration();
  try {
    const saved = localStorage.getItem(MINI_FORUM_STATE_STORAGE_KEY);
    if (saved === 'open' || saved === 'minimized' || saved === 'closed') {
      return saved;
    }
    return 'closed';
  } catch {
    return 'closed';
  }
}

export function readStoredMiniPeriodicState(): MiniWidgetDisplayState {
  if (typeof window === 'undefined') return 'closed';
  ensureDeclutterMigration();
  try {
    const saved = localStorage.getItem(MINI_PERIODIC_STATE_STORAGE_KEY);
    if (saved === 'open' || saved === 'minimized' || saved === 'closed') {
      return saved;
    }
    return 'closed';
  } catch {
    return 'closed';
  }
}

export function readStoredMiniUtilitiesState(): MiniWidgetDisplayState {
  if (typeof window === 'undefined') return 'closed';
  ensureDeclutterMigration();
  try {
    const saved = localStorage.getItem(MINI_UTILITIES_STATE_STORAGE_KEY);
    if (saved === 'open' || saved === 'minimized' || saved === 'closed') {
      return saved;
    }
    return 'closed';
  } catch {
    return 'closed';
  }
}

export function readStoredMiniSubjectToolState(): MiniWidgetDisplayState {
  if (typeof window === 'undefined') return 'closed';
  ensureDeclutterMigration();
  try {
    const saved = localStorage.getItem(MINI_SUBJECT_TOOL_STATE_STORAGE_KEY);
    if (saved === 'open' || saved === 'minimized' || saved === 'closed') {
      return saved;
    }
    return 'closed';
  } catch {
    return 'closed';
  }
}


