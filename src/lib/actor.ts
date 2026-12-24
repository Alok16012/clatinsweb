import { AsyncLocalStorage } from 'node:async_hooks';
import type { Session } from './access';

/** Who the current admin API request is from; set by adminHandler. */
export const actor = new AsyncLocalStorage<Session>();

/** Name to save next to what a team member did ('' for the owner). */
export const byName = () => { const s = actor.getStore(); return s?.id ? s.name : ''; };
