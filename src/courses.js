// All cups, courses and battle arenas, as data. Positions are fractions of a lap (0..1), sizes are metres.
// hills: [fraction, height]. pieces: the set piece that makes the course unique, see pieces.js.
import { LAYOUTS as L } from './layouts.js';

const PICNIC = [[0,0],[24,0],[48,1],[72,0],[96,-2],[119,-5],[142,-14],[160,-29],[174,-48],[176,-72],[167,-94],[150,-111],[128,-119],[104,-118],[84,-106],[65,-91],[44,-79],[21,-73],[0,-84],[-16,-102],[-24,-124],[-34,-145],[-54,-159],[-77,-166],[-100,-161],[-120,-148],[-134,-129],[-134,-106],[-136,-82],[-151,-64],[-165,-45],[-162,-21],[-147,-3],[-125,6],[-102,5],[-78,3],[-54,1],[-30,1],[-6,0]];
const GLOW = [[42,-12],[58,5],[82,10],[104,20],[122,35],[133,56],[134,80],[123,101],[103,114],[79,116],[57,106],[39,91],[21,75],[-1,66],[-24,71],[-43,85],[-62,101],[-83,111],[-107,112],[-127,100],[-137,78],[-135,55],[-126,33],[-119,10],[-123,-13],[-136,-33],[-150,-53],[-156,-76],[-147,-98],[-127,-111],[-104,-112],[-81,-104],[-60,-94],[-37,-87],[-13,-89],[10,-97],[32,-105],[55,-106],[73,-91],[76,-68],[61,-50],[43,-35]];
const BENCH = [[0,78],[24,79],[48,82],[72,81],[95,76],[117,66],[133,48],[142,26],[139,3],[126,-17],[106,-29],[82,-29],[58,-24],[36,-15],[14,-4],[-7,6],[-29,16],[-53,22],[-77,20],[-99,13],[-119,0],[-135,-18],[-141,-41],[-136,-64],[-122,-83],[-101,-94],[-77,-96],[-56,-86],[-38,-69],[-23,-51],[-10,-30],[1,-9],[9,14],[2,36],[-17,51],[-41,56],[-65,56],[-89,58],[-110,67],[-119,89],[-109,110],[-86,117],[-65,107],[-45,93],[-23,83]];
const TINSEL = [[0,0],[-24,1],[-48,4],[-72,3],[-95,0],[-118,-8],[-136,-24],[-148,-45],[-147,-68],[-136,-89],[-116,-102],[-92,-102],[-71,-91],[-58,-71],[-42,-54],[-20,-45],[4,-48],[21,-63],[28,-86],[21,-108],[18,-132],[32,-152],[52,-164],[76,-166],[99,-160],[116,-145],[123,-122],[120,-98],[104,-80],[92,-60],[97,-37],[113,-20],[135,-12],[158,-3],[170,16],[171,40],[160,61],[139,73],[116,77],[94,68],[75,54],[58,36],[44,18],[23,5]];
const METEOR = [[0,60],[24,60],[48,63],[70,71],[91,83],[112,94],[136,95],[159,87],[178,73],[187,51],[187,27],[176,6],[156,-7],[133,-14],[109,-13],[86,-8],[62,-2],[39,4],[15,8],[-9,5],[-32,-1],[-53,-12],[-72,-27],[-90,-42],[-112,-53],[-135,-59],[-158,-54],[-177,-40],[-189,-19],[-186,4],[-174,25],[-154,36],[-130,35],[-107,27],[-90,10],[-75,-8],[-60,-27],[-45,-46],[-27,-62],[-6,-74],[17,-81],[40,-85],[64,-83],[88,-84],[108,-97],[116,-119],[106,-140],[87,-155],[64,-161],[40,-159],[16,-154],[-7,-147],[-29,-138],[-51,-130],[-75,-128],[-99,-132],[-123,-131],[-147,-128],[-170,-123],[-193,-115],[-211,-100],[-224,-80],[-233,-58],[-237,-34],[-237,-10],[-233,14],[-226,36],[-214,57],[-197,74],[-175,85],[-152,91],[-128,92],[-105,87],[-82,80],[-58,74],[-35,68],[-12,62]];

export const CUPS = [
  { id: 'crumb', name: 'Crumb Cup', color: '#e8412f', courses: ['picnic', 'puddle', 'sand', 'bath'] },
  { id: 'acorn', name: 'Acorn Cup', color: '#c97b2a', courses: ['glowcap', 'maple', 'toad', 'rock'] },
  { id: 'gadget', name: 'Gadget Cup', color: '#2a7fb8', courses: ['bench', 'train', 'cuckoo', 'pinball'] },
  { id: 'frost', name: 'Frost Cup', color: '#4aa9d8', courses: ['tinsel', 'avalanche', 'icicle', 'globe'] },
  { id: 'ember', name: 'Ember Cup', color: '#f0772b', courses: ['caldera', 'kettle', 'toast', 'sirocco'] },
  { id: 'star', name: 'Starlight Cup', color: '#7a4fd0', courses: ['attic', 'thunder', 'lily', 'meteor'] },
];

export const COURSES = {
  /* ── Crumb Cup ── */
  picnic: { name: 'Picnic Panic', theme: 'picnic', twist: 'Oranges roll off the fruit bowl', pts: PICNIC, scale: 1.2, w: 11, shoulder: 9,
    hills: [[0, 0], [.2, 2], [.33, 6], [.5, 1], [.68, 8], [.85, 2]],
    ramps: [.17, .62], pads: [[.08, -5], [.08, 5], [.36, 0], [.5, 4], [.86, -4]], boxes: [.13, .33, .56, .8], drops: [[.03, .07, -4, 4], [.24, .3, 5, -5], [.42, .47, -5, 0], [.7, .76, 5, -5]], tunnels: [[.415, .46]], rails: [[.88, .95, 1]],
    pieces: [{ t: 'tumble', look: 'orange', from: .34, to: .2, n: 3, v: 17, r: 2.3 }, { t: 'roll', look: 'melon', at: .745, amp: 6.5, period: 4.6, r: 2.6 }] },
  puddle: { name: 'Puddle Plunge', theme: 'rain', twist: 'Giant raindrops, and a dive under the puddle', pts: L.puddle, scale: 1.12, w: 10, shoulder: 8,
    hills: [[0, 3], [.18, 4], [.32, 6], [.45, -9], [.58, -10], [.7, 4], [.85, 5]], liquid: { kind: 'water', y: -1.5, color: '#3f8fb0' },
    ramps: [.3], pads: [[.06, 0], [.27, 0], [.44, 4], [.62, -4], [.9, 0]], boxes: [.12, .38, .6, .82], drops: [[.03, .08, 4, -4], [.45, .55, -5, 5], [.72, .78, 0, 0]], tunnels: [], rails: [[.2, .26, -1]],
    pieces: [{ t: 'fall', look: 'drop', from: .02, to: .3, every: 2.1, n: 3, r: 3, fx: 'splash' }, { t: 'fall', look: 'drop', from: .7, to: .98, every: 2.3, n: 3, r: 3, fx: 'splash' }] },
  sand: { name: 'Sandcastle Speedway', theme: 'beach', twist: 'The tide washes over the road', pts: L.sand, scale: 1.1, w: 11, shoulder: 10,
    hills: [[0, 1], [.2, 1], [.38, 1], [.55, 9], [.7, 7], [.85, 1]], liquid: { kind: 'water', y: -1.2, color: '#2fb5b8' }, sea: true,
    ramps: [.46, .8], pads: [[.05, -4], [.2, 4], [.44, 0], [.66, 0], [.92, 4]], boxes: [.1, .34, .58, .84], drops: [[.02, .07, 0, 0], [.24, .32, -6, 6], [.6, .66, 5, -5]], tunnels: [[.6, .635]], rails: [[.88, .95, -1]],
    pieces: [{ t: 'tide', from: .08, to: .3, side: 1, period: 11 }, { t: 'cross', look: 'crab', at: .74, n: 3, r: 1.7, v: 7, gap: 7 }] },
  bath: { name: 'Bathtub Bash', theme: 'bath', twist: 'A plughole whirlpool drags you in', pts: L.bath, scale: 1.12, w: 11, shoulder: 9,
    hills: [[0, 2], [.15, 7], [.3, 4], [.45, -5], [.55, -6], [.7, 3], [.86, 7]], liquid: { kind: 'water', y: -1, color: '#55c8dc' },
    ramps: [.18], glide: [.84, 62], pads: [[.04, 0], [.16, 0], [.4, 4], [.6, -4], [.82, 0]], boxes: [.1, .32, .54, .76], drops: [[.02, .07, -5, 5], [.44, .5, 5, 5], [.62, .7, -5, 4]], tunnels: [], rails: [[.33, .39, 1]],
    pieces: [{ t: 'vortex', look: 'plug', at: .5, lat: -4, r: 13 }, { t: 'roll', look: 'duck', at: .29, amp: 6, period: 6, r: 2.4 }, { t: 'roll', look: 'duck', at: .68, amp: 6, period: 5, r: 2.4 }] },
  /* ── Acorn Cup ── */
  glowcap: { name: 'Glowcap Hollow', theme: 'glow', twist: 'Mushroom trampolines fling you skyward', pts: GLOW, scale: 1.08, w: 10, shoulder: 7,
    hills: [[0, 0], [.1, 1], [.2, 10], [.28, 14], [.36, 5], [.46, 12], [.55, 8], [.65, 2], [.78, 5], [.9, 0]],
    ramps: [.7], pads: [[.06, 0], [.33, -4], [.5, 4], [.68, 0], [.82, -4]], boxes: [.1, .3, .56, .76], drops: [[.035, .06, 4, 4], [.14, .19, -5, 5], [.38, .43, 5, -5], [.6, .65, -5, 4]], tunnels: [[.41, .46]], rails: [[.84, .9, 1]],
    pieces: [{ t: 'bounce', look: 'cap', spots: [[.16, -4, 2.6], [.17, 4, 2.6], [.27, 0, 3], [.48, 0, 3], [.62, -5, 2.6], [.63, 5, 2.6], [.88, 0, 3]] }] },
  maple: { name: 'Maple Gale', theme: 'autumn', twist: 'Gusts shove you sideways, then you fly the valley', pts: L.maple, scale: 1.12, w: 10.5, shoulder: 8,
    hills: [[0, 8], [.15, 10], [.3, 14], [.42, 3], [.6, 2], [.78, 6], [.9, 9]],
    ramps: [.62], glide: [.3, 90], pads: [[.05, 0], [.28, 0], [.52, 4], [.6, 0], [.82, -4]], boxes: [.12, .44, .66, .88], drops: [[.02, .08, -4, 4], [.18, .23, 5, -5], [.7, .76, -5, 5]], tunnels: [[.8, .84]], rails: [[.46, .52, -1]],
    pieces: [{ t: 'wind', from: .06, to: .22, period: 7, push: 13 }, { t: 'wind', from: .68, to: .82, period: 6, push: -13 }] },
  toad: { name: 'Toadstone Swamp', theme: 'swamp', twist: 'Hopping toads and sucking mud', pts: L.toad, scale: 1.1, w: 10, shoulder: 8,
    hills: [[0, 2], [.2, 2], [.35, 7], [.5, 2], [.7, 1], [.85, 5]], liquid: { kind: 'swamp', y: -.6, color: '#5d7a2c' },
    ramps: [.34], pads: [[.05, 4], [.32, 0], [.58, -4], [.9, 0]], boxes: [.1, .36, .6, .84], drops: [[.02, .07, 0, 0], [.2, .26, -5, 5], [.64, .72, 5, -5]], tunnels: [[.76, .8]], rails: [[.42, .48, 1]],
    mud: [[.14, .18, -10, 0], [.24, .28, 0, 10], [.52, .56, -10, 1], [.68, .72, -1, 10]],
    pieces: [{ t: 'cross', look: 'toad', at: .22, n: 2, r: 2.6, v: 9, gap: 14, hop: 4 }, { t: 'cross', look: 'toad', at: .5, n: 2, r: 2.6, v: 10, gap: 15, hop: 4 }, { t: 'cross', look: 'toad', at: .82, n: 2, r: 2.6, v: 9, gap: 13, hop: 4 }] },
  rock: { name: 'Rockslide Ridge', theme: 'canyon', twist: 'Boulders break off the cliffs', pts: L.rock, scale: 1.2, w: 10, shoulder: 6,
    hills: [[0, 0], [.15, 4], [.3, 12], [.45, 17], [.6, 18], [.75, 9], [.9, 1]],
    ramps: [.12, .68], pads: [[.06, 0], [.26, 0], [.5, 4], [.66, 0], [.8, -4]], boxes: [.1, .33, .55, .82], drops: [[.02, .07, 4, -4], [.36, .43, 0, 0], [.86, .92, -5, 5]], tunnels: [[.46, .5]], rails: [[.7, .76, 1]],
    pieces: [{ t: 'fall', look: 'rock', from: .17, to: .3, every: 3.4, n: 3, r: 2.6, stay: 2.6, fx: 'spin' }, { t: 'fall', look: 'rock', from: .52, to: .64, every: 3.1, n: 3, r: 2.6, stay: 2.4, fx: 'spin' }, { t: 'tumble', look: 'boulder', from: .93, to: .72, n: 2, v: 15, r: 3 }] },
  /* ── Gadget Cup ── */
  bench: { name: 'Workbench Wipeout', theme: 'bench', twist: 'Hammers pound the road over a long drop', pts: BENCH, scale: 1.2, w: 10.5, shoulder: 5,
    hills: [[0, 0], [.2, 0], [.27, 4], [.33, 13], [.4, 16], [.47, 16], [.52, 11], [.58, 3], [.64, 0], [.9, 0]], fall: [[.27, .53]], gaps: [[.4, 15]],
    ramps: [.15], pads: [[.045, 0], [.255, 0], [.385, 0], [.56, -4], [.68, 4], [.87, 0]], boxes: [.09, .225, .48, .72, .93], drops: [[.02, .04, -5, -5], [.12, .15, 5, -4], [.29, .34, -4, 4], [.6, .64, 4, -5]], tunnels: [[.625, .655]], rails: [[.75, .81, -1]],
    pieces: [{ t: 'slam', look: 'hammer', at: .2, lats: [-5, 5], r: 3.6, period: 3.2 }, { t: 'slam', look: 'hammer', at: .52, lats: [-4, 4], r: 3.6, period: 2.8 }, { t: 'slam', look: 'hammer', at: .8, lats: [-6, 0, 6], r: 3.2, period: 3 }] },
  train: { name: 'Toybox Junction', theme: 'toys', twist: 'Mind the clockwork train', pts: L.train, scale: 1.08, w: 11, shoulder: 8,
    hills: [[0, 0], [.2, 0], [.35, 9], [.5, 9], [.65, 0], [.85, 0]],
    ramps: [.33, .6], pads: [[.05, -5], [.05, 5], [.31, 0], [.58, 0], [.8, 4]], boxes: [.11, .36, .62, .86], drops: [[.02, .07, 0, 0], [.25, .3, -5, 5], [.7, .76, 5, -5]], tunnels: [[.44, .48]], rails: [[.9, .96, 1]],
    pieces: [{ t: 'cross', look: 'train', at: .17, n: 6, r: 3, v: 26, gap: 5.6, period: 9 }, { t: 'cross', look: 'train', at: .52, n: 6, r: 3, v: 26, gap: 5.6, period: 8 }, { t: 'cross', look: 'train', at: .82, n: 6, r: 3, v: -26, gap: 5.6, period: 10 }] },
  cuckoo: { name: 'Cuckoo Clockwork', theme: 'clock', twist: 'Turning gears carry you, pendulums swat you', pts: L.cuckoo, scale: 1.16, w: 10.5, shoulder: 5,
    hills: [[0, 0], [.2, 4], [.4, 12], [.55, 14], [.72, 7], [.88, 0]], fall: [[.42, .5]],
    ramps: [.62], pads: [[.05, 0], [.28, 4], [.6, 0], [.78, -4]], boxes: [.09, .32, .56, .8], drops: [[.02, .06, -5, 5], [.22, .27, 5, -5], [.86, .92, 0, 0]], tunnels: [[.7, .74]], rails: [[.52, .57, -1]],
    pieces: [{ t: 'gear', at: .15, R: 13, w: .9 }, { t: 'gear', at: .36, R: 13, w: -1 }, { t: 'gear', at: .84, R: 13, w: 1.1 }, { t: 'swing', at: .25, amp: 9, period: 3.4, r: 2.6 }, { t: 'swing', at: .46, amp: 9, period: 3, r: 2.6 }, { t: 'swing', at: .67, amp: 9, period: 3.2, r: 2.6 }] },
  pinball: { name: 'Pinball Pandemonium', theme: 'neon', twist: 'Bumpers ping you across the table', pts: L.pinball, scale: 1.1, w: 11.5, shoulder: 5,
    hills: [[0, 0], [.2, 5], [.4, 11], [.55, 12], [.7, 6], [.86, 0]],
    ramps: [.18, .64], pads: [[.05, 0], [.16, 0], [.38, -5], [.38, 5], [.62, 0], [.84, 0]], boxes: [.1, .3, .54, .78], drops: [[.02, .07, 5, -5], [.24, .29, 0, 0], [.88, .94, -5, 5]], tunnels: [[.45, .49]], rails: [[.7, .77, 1]],
    pieces: [{ t: 'bumper', spots: [[.25, -5, 1.9], [.262, 5, 1.9], [.275, 0, 1.9], [.42, -6, 1.9], [.43, 2, 1.9], [.73, 5, 1.9], [.742, -3, 1.9], [.754, 5, 1.9], [.9, 0, 1.9], [.91, -7, 1.9], [.91, 7, 1.9]] }, { t: 'tumble', look: 'steel', from: .7, to: .48, n: 2, v: 26, r: 2.4 }] },
  /* ── Frost Cup ── */
  tinsel: { name: 'Tinsel Tumble', theme: 'tinsel', twist: 'Glass baubles bowl down the ice', pts: TINSEL, scale: 1.24, w: 10.5, shoulder: 8,
    hills: [[0, 14], [.1, 14], [.25, 8], [.4, 3], [.52, 0], [.64, 4], [.78, 11], [.88, 16]], ice: [[.155, .27], [.42, .5], [.66, .72]],
    ramps: [.115, .545], pads: [[.045, -4], [.045, 4], [.3, 0], [.53, 0], [.74, 4], [.93, 0]], boxes: [.075, .285, .51, .77], drops: [[.02, .04, 0, 0], [.17, .22, 5, -5], [.33, .39, -5, 5], [.58, .64, 4, -4]], tunnels: [[.86, .9]], rails: [[.8, .85, 1]],
    pieces: [{ t: 'tumble', look: 'bauble', from: .16, to: .36, n: 4, v: 20, r: 2.3 }, { t: 'roll', look: 'bauble', at: .7, amp: 6.4, period: 4, r: 2.3 }] },
  avalanche: { name: 'Avalanche Alley', theme: 'alps', twist: 'Outguess the avalanches', pts: L.avalanche, scale: 1.2, w: 10.5, shoulder: 8,
    hills: [[0, 6], [.12, 12], [.28, 26], [.4, 27], [.55, 12], [.72, 2], [.88, 1]], ice: [[.6, .66]],
    ramps: [.1], glide: [.42, 95], pads: [[.05, 0], [.18, 4], [.4, 0], [.7, 0], [.9, -4]], boxes: [.08, .3, .56, .8], drops: [[.02, .06, 4, -4], [.31, .37, -5, 5], [.74, .8, 5, -5]], tunnels: [[.93, .965]], rails: [[.8, .86, -1]],
    pieces: [{ t: 'avalanche', from: .15, to: .23, period: 13, ph: 0 }, { t: 'avalanche', from: .6, to: .69, period: 12, ph: 5 }, { t: 'avalanche', from: .84, to: .91, period: 14, ph: 9 }] },
  icicle: { name: 'Icicle Grotto', theme: 'grotto', twist: 'Icicles spear the cave floor', pts: L.icicle, scale: 1.2, w: 10, shoulder: 5,
    hills: [[0, 0], [.2, -3], [.4, 4], [.55, 9], [.7, 5], [.86, 0]], ice: [[.3, .4], [.74, .82]],
    ramps: [.56], pads: [[.05, 0], [.24, -4], [.54, 0], [.68, 4], [.9, 0]], boxes: [.1, .34, .6, .84], drops: [[.02, .07, -4, 4], [.42, .5, 5, -5], [.86, .92, 0, 0]], tunnels: [[.46, .5]], rails: [[.16, .22, 1]],
    pieces: [{ t: 'fall', look: 'icicle', from: .12, to: .3, every: 2.8, n: 3, r: 2.2, stay: 3, fx: 'spin' }, { t: 'fall', look: 'icicle', from: .64, to: .8, every: 2.6, n: 3, r: 2.2, stay: 2.8, fx: 'spin' }] },
  globe: { name: 'Snowglobe Shake', theme: 'globe', twist: 'Someone shakes the globe and everyone floats', pts: L.globe, scale: 1.14, w: 11, shoulder: 9,
    hills: [[0, 0], [.2, 3], [.4, 9], [.6, 4], [.8, 0]],
    ramps: [.4], pads: [[.05, 0], [.38, 0], [.55, 4], [.78, -4]], boxes: [.1, .34, .6, .84], drops: [[.02, .08, 5, -5], [.22, .3, 0, 0], [.64, .72, -5, 5]], tunnels: [[.48, .52]], rails: [[.86, .93, -1]],
    pieces: [{ t: 'shake', period: 15 }, { t: 'roll', look: 'snowball', at: .28, amp: 7, period: 5, r: 2.6 }, { t: 'roll', look: 'snowball', at: .74, amp: 7, period: 5.6, r: 2.6 }] },
  /* ── Ember Cup ── */
  caldera: { name: 'Campfire Caldera', theme: 'lava', twist: 'Lava swallows half the road at a time', pts: L.caldera, scale: 1.12, w: 11, shoulder: 5,
    hills: [[0, 3], [.2, 8], [.36, 15], [.5, 10], [.65, 4], [.85, 3]], liquid: { kind: 'lava', y: -1, color: '#ff5a1a' },
    ramps: [.22], glide: [.4, 78], pads: [[.05, 0], [.2, 0], [.38, 0], [.68, 4], [.9, -4]], boxes: [.09, .32, .56, .82], drops: [[.02, .07, -4, 4], [.26, .31, 5, -5], [.7, .77, 0, 0]], tunnels: [[.74, .78]], rails: [[.84, .9, 1]],
    pieces: [{ t: 'surge', from: .11, to: .18, period: 6 }, { t: 'surge', from: .6, to: .68, period: 5.4 }, { t: 'surge', from: .8, to: .88, period: 6.4 }, { t: 'fall', look: 'ember', from: .24, to: .36, every: 2.8, n: 3, r: 2.6, fx: 'spin', burst: true }] },
  kettle: { name: 'Kettle Canyon', theme: 'steam', twist: 'Geysers blow the road, and you, sky high', pts: L.kettle, scale: 1.1, w: 10.5, shoulder: 7,
    hills: [[0, 2], [.18, 8], [.34, 3], [.5, 12], [.66, 14], [.82, 4]], liquid: { kind: 'water', y: -2.4, color: '#4ec3b0' },
    ramps: [.67], pads: [[.05, 0], [.3, 4], [.65, 0], [.88, -4]], boxes: [.1, .34, .58, .82], drops: [[.02, .07, 0, 0], [.22, .28, -5, 5], [.88, .93, 5, -5]], tunnels: [[.4, .44]], rails: [[.46, .52, -1]],
    pieces: [{ t: 'geyser', spots: [[.14, -5], [.15, 4], [.27, 0], [.36, -5], [.365, 5], [.56, 0], [.6, 5], [.6, -5], [.77, 0], [.78, -6], [.78, 6]], r: 2.8, period: 4.4 }] },
  toast: { name: 'Breakfast Belt', theme: 'kitchen', twist: 'Conveyor belts and flying toast', pts: L.toast, scale: 1.04, w: 11, shoulder: 7,
    hills: [[0, 0], [.2, 0], [.35, 8], [.5, 10], [.65, 5], [.8, 0]],
    ramps: [.36, .68], pads: [[.05, 0], [.34, 0], [.66, 0], [.92, 4]], boxes: [.1, .31, .56, .82], drops: [[.02, .07, 5, -5], [.4, .46, 0, 0], [.86, .92, -5, 5]], tunnels: [[.52, .555]], rails: [[.71, .77, 1]],
    pieces: [{ t: 'belt', from: .13, to: .27, v: 15 }, { t: 'belt', from: .42, to: .5, v: -15 }, { t: 'belt', from: .74, to: .82, v: 15 }, { t: 'fall', look: 'toast', from: .58, to: .66, every: 2.6, n: 2, r: 2.8, stay: 2, fx: 'squash' }, { t: 'fall', look: 'toast', from: .28, to: .34, every: 3, n: 2, r: 2.8, stay: 2, fx: 'squash' }] },
  sirocco: { name: 'Sirocco Dunes', theme: 'desert', twist: 'A tornado prowls between the dunes', pts: L.sirocco, scale: 1.04, w: 11, shoulder: 10,
    hills: [[0, 0], [.12, 7], [.22, 1], [.33, 8], [.44, 1], [.56, 9], [.7, 2], [.84, 6]],
    ramps: [.13, .56], pads: [[.05, 4], [.3, 0], [.54, 0], [.76, -4], [.93, 0]], boxes: [.09, .32, .6, .83], drops: [[.02, .07, -5, 5], [.38, .44, 5, -5], [.68, .74, 0, 0]], tunnels: [[.48, .515]], rails: [[.2, .26, -1]],
    mud: [[.24, .28, -11, -1], [.62, .66, 0, 11]],
    pieces: [{ t: 'vortex', look: 'tornado', at: .36, sweep: .06, lat: 0, amp: 8, period: 9, r: 10 }, { t: 'vortex', look: 'tornado', at: .8, sweep: .05, lat: 0, amp: 8, period: 8, r: 10 }] },
  /* ── Starlight Cup ── */
  attic: { name: 'Spookspun Attic', theme: 'attic', twist: 'The lights go out and the ghost moths come out', pts: L.attic, scale: 1.12, w: 10, shoulder: 6,
    hills: [[0, 0], [.2, 6], [.38, 13], [.55, 9], [.72, 2], [.88, 0]],
    ramps: [.42], pads: [[.05, 0], [.27, -4], [.4, 0], [.62, 4], [.88, 0]], boxes: [.1, .33, .58, .82], drops: [[.02, .07, 4, -4], [.3, .36, 0, 0], [.76, .82, -5, 5]], tunnels: [[.49, .53]], rails: [[.66, .72, 1]],
    mud: [[.16, .19, -10, -1], [.7, .73, 0, 10]],
    pieces: [{ t: 'dark', period: 13, len: 5 }, { t: 'cross', look: 'ghost', at: .24, n: 3, r: 2, v: 8, gap: 9, fly: 1 }, { t: 'cross', look: 'ghost', at: .64, n: 3, r: 2, v: -8, gap: 9, fly: 1 }, { t: 'cross', look: 'ghost', at: .9, n: 3, r: 2, v: 9, gap: 9, fly: 1 }] },
  thunder: { name: 'Thunderhead Heights', theme: 'sky', twist: 'Lightning picks its spots on the cloud road', pts: L.thunder, scale: 1.1, w: 11, shoulder: 4,
    hills: [[0, 6], [.18, 12], [.3, 22], [.42, 20], [.6, 8], [.8, 5]], fall: [[.12, .27], [.62, .78]],
    ramps: [.62], glide: [.33, 95], pads: [[.05, 0], [.31, 0], [.6, 0], [.85, 4]], boxes: [.09, .28, .56, .82], drops: [[.02, .07, -5, 5], [.2, .25, 0, 0], [.86, .92, 5, -5]], tunnels: [], rails: [[.88, .95, 1]],
    pieces: [{ t: 'fall', look: 'bolt', from: .02, to: .28, every: 2.4, n: 4, r: 3.2, fx: 'zap' }, { t: 'fall', look: 'bolt', from: .5, to: .95, every: 2.2, n: 5, r: 3.2, fx: 'zap' }, { t: 'bounce', look: 'cloud', spots: [[.52, -4, 3], [.53, 4, 3], [.8, 0, 3]] }] },
  lily: { name: 'Lilypad Locks', theme: 'lagoon', twist: 'Drawbridges open and shut: jump or roll', pts: L.lily, scale: 1.14, w: 10.5, shoulder: 7,
    hills: [[0, 1], [.2, 1], [.35, 6], [.5, 1], [.64, -7], [.72, -7], [.85, 1]], liquid: { kind: 'water', y: -1, color: '#2a9a8a' },
    ramps: [.36], pads: [[.04, 0], [.34, 0], [.6, 4], [.9, -4]], boxes: [.08, .3, .58, .84], drops: [[.02, .05, 4, -4], [.24, .29, -5, 5], [.64, .72, 5, -5]], tunnels: [[.78, .815]], rails: [[.42, .47, 1]],
    pieces: [{ t: 'bridge', at: .15, len: 34, period: 9 }, { t: 'bridge', at: .52, len: 34, period: 8 }, { t: 'bridge', at: .93, len: 34, period: 10 }] },
  meteor: { name: 'Moonbeam Meteorway', theme: 'moon', twist: 'Low gravity under a meteor shower', pts: METEOR, scale: 1.06, w: 11, shoulder: 5, gravity: .62, laps: 2,
    hills: [[0, 0], [.1, 4], [.2, 14], [.3, 16], [.4, 10], [.5, 2], [.6, 0], [.75, 8], [.9, 10]], fall: [[.14, .3], [.62, .74]], gaps: [[.21, 24]],
    ramps: [.42], pads: [[.04, 0], [.195, 0], [.4, 0], [.6, -4], [.8, 4]], boxes: [.08, .27, .5, .72, .9], drops: [[.02, .06, 0, 0], [.31, .37, -5, 5], [.54, .6, 5, -5]], tunnels: [], rails: [[.84, .92, 1]],
    pieces: [{ t: 'fall', look: 'meteor', from: .32, to: .48, every: 2.6, n: 4, r: 3.4, stay: 2, fx: 'spin', burst: true }, { t: 'fall', look: 'meteor', from: .76, to: .98, every: 2.4, n: 4, r: 3.4, stay: 2, fx: 'spin', burst: true }] },
};

// Battle arenas are wide rings: free driving in any direction around an island.
const ring = (rx, rz, n = 14) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [Math.sin(a) * rx, Math.cos(a) * rz]; });
export const ARENAS = {
  jamjar: { name: 'Jam Jar Arena', theme: 'picnic', arena: true, twist: 'Rolling fruit in a round arena', pts: ring(56, 56), scale: 1, w: 25, shoulder: 3, hills: [[0, 0], [.25, 4], [.5, 0], [.75, 4]],
    ramps: [.12, .62], pads: [[.3, -14], [.55, 14], [.8, 0]], boxes: [0, .17, .34, .5, .67, .84], drops: [[.02, .1, -12, 12], [.27, .35, 12, -12], [.52, .6, -12, 12], [.77, .85, 12, -12]], pieces: [{ t: 'roll', look: 'orange', at: .4, amp: 18, period: 7, r: 2.6 }, { t: 'roll', look: 'melon', at: .9, amp: 18, period: 8, r: 2.6 }] },
  frostbowl: { name: 'Frostbite Bowl', theme: 'alps', arena: true, twist: 'Slippery bowl with bouncing snow', pts: ring(66, 50), scale: 1, w: 24, shoulder: 3, hills: [[0, 0], [.5, 0]], ice: [[.1, .3], [.6, .8]],
    ramps: [.42, .92], pads: [[.05, 10], [.35, -10], [.7, 0]], boxes: [.02, .19, .35, .52, .69, .85], drops: [[.02, .1, 12, -12], [.27, .35, -12, 12], [.52, .6, 12, -12], [.77, .85, -12, 12]], pieces: [{ t: 'roll', look: 'snowball', at: .2, amp: 17, period: 6, r: 2.8 }, { t: 'roll', look: 'snowball', at: .7, amp: 17, period: 7, r: 2.8 }] },
};
export const ALL = { ...COURSES, ...ARENAS };
for (const id in ALL) ALL[id].id = id;
