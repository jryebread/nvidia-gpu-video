// every sound event, from the same constants that move the picture
import {cue, cueEnd} from '../src/engine/time';
import {DESK, END} from '../src/shots/desk';
import {MICRO, KEYS1, DOUBLINGS} from '../src/shots/micro';
import {CHIP, LAND, memHit, SUPPLY} from '../src/shots/chip';
import {POWER, HITT, POP, TAMED} from '../src/shots/power';
import {HEAT, CRL, PRESS, SEAL, FINT, FAND, SHR} from '../src/shots/heat';
import {DLSS, guessAt} from '../src/shots/dlss';
import {PHASES} from '../src/models/board';
import {CHUNKS} from '../src/captions';
const g: number[] = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (i + j) g.push(guessAt(i, j));
console.log(JSON.stringify({END, DESK, MICRO, KEYS1, DOUBLINGS, CHIP, LAND, MEM: Array.from({length: 16}, (_, i) => memHit(i)), SUPPLY, POWER, HITT, POP: PHASES.map((_, i) => POP(i)), TAMED, HEAT, CRL, PRESS, SEAL, FINS: [HEAT.metal - .12, HEAT.metal + .62], FAND: [0, 1, 2].map(FAND), SHR, DLSS, GUESS: g.sort((a, b) => a - b), CAPS: CHUNKS.map((c) => [c.s, c.e, c.words.map((w) => w.w).join(' ')])}));
