import soul from './splus-profiles/soul.mjs';
import dream from './splus-profiles/dream.mjs';
export const SPLUS_PROFILE_VERSION='splus-profile/2026-09-08-v2';
export const SPLUS_PROFILE_DATA=Object.freeze([...soul,...dream]);
export const SPLUS_PROFILE_BY_KEY=Object.freeze(Object.fromEntries(SPLUS_PROFILE_DATA.map(p=>[p.key,p])));
