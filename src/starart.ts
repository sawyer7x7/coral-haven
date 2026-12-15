import { ink, Tile } from './pixels.ts'
import { souvenirs } from './genetics.ts'
import { firstField, fieldArt } from './fieldart.ts'

const palette = {
  x: ink,
  w: 0xfffef3,
  z: 0x3f367e,
  b: 0x5985ff,
  a: 0x76dffa,
  c: 0xafffe9,
  g: 0x6cd970,
  l: 0xc6fc5b,
  t: 0x16b694,
  d: 0x2586a0,
  y: 0xffdc45,
  h: 0xfff496,
  o: 0xff9638,
  r: 0xff5556,
  e: 0xbd346b,
  p: 0xff80a3,
  f: 0xffbfde,
  v: 0xa885ff,
  m: 0xe7aeff,
  j: 0x7251cf
}
function gem(rows: string[]) {
  const t = new Tile(15, 15)
  const span = Math.max(...rows.map((r) => r.length))
  t.stamp(Math.floor((15 - span) / 2), Math.floor((15 - rows.length) / 2), rows, palette)
  return t.outline()
}
const butterfly = gem([
  '.eee.....eee.',
  'effpew.wepffe',
  'efwfp.x.pfwfe',
  'ephypfyfpyhpe',
  '.epproyorppe.',
  '..eeeryreee..',
  '.epffryrffpe.',
  '.efyyroeoyfe.',
  '.epmm.x.mmpe.',
  '..ee.....ee..'
])
const lantern = gem([
  '....zzz....',
  '...z...z...',
  '...z...z...',
  '..ooooooo..',
  '.eyhhhhyoe.',
  '.eyhwwwhye.',
  'eohhwwwyhye',
  'eoyhwwwhyye',
  'eoyyhhhyyoe',
  '.eoyyyyyoe.',
  '..zzzzzzz..',
  '....ryr....',
  '....ooo....'
])
const frog = gem([
  '..tt...tt..',
  '.tggt.tggt.',
  'tgwxgggwxgt',
  'tgwxlllwxgt',
  'tgplllllpgt',
  '.tglxxxlgt.',
  '..tgwhwgt..',
  '.gllwwwllg.',
  'tglgwwwglgt',
  'ttgggcgggtt',
  '.ttt...ttt.'
])
const book = gem([
  '........w....',
  '..www..wwww..',
  '.wyywwwwhhhw.',
  'wfffffwhhhhwz',
  'wfwfffwhtttwz',
  'wfffffwhhhhwz',
  'wfpppfwhtttwz',
  'whffffwhhhhwz',
  'wfwffhwwwwwwz',
  'zwwwwwbwpwwbz',
  '.jjjjjbpjjjj.',
  '.......p.....'
])
const kite = gem([
  '.....yy....',
  '...yhyyg...',
  '..phhyggg..',
  'rrpphygggtt',
  '.rpppbaatt.',
  '..rrpbbaa..',
  '..rrvbbba..',
  '...rvvvb...',
  '....rvb....',
  '.....r..r..',
  '.....wrr...',
  '...rr.w....',
  '..w..r.....'
])
const strawberry = gem([
  '....g.ll..g..',
  '...glgllglg..',
  '..rrglglggr..',
  '.rpppggrrrre.',
  'rpwhpppprhyre',
  'rfwpphrrrprre',
  'rpphppprhhpre',
  'errpphrrrrpre',
  '.errrrrhyree.',
  '..eyhrrrree..',
  '...errhree...',
  '....erree....',
  '.....eee.....'
])
const lily = gem([
  '......f......',
  '..p..fwf..p..',
  '..fp.pwp.pf..',
  '.pfpfpwpfpfp.',
  'pffwfpwpfwffp',
  '.ppfwfyfwfpp.',
  '...pohhhopp..',
  '..t.poyop.tt.',
  '.ggttpppttlgg',
  'glggggggggggt',
  'ttggggttggtt.',
  '..tttt..tt...'
])
const bunny = gem([
  '..fff..fff..',
  '..fpf..fpf..',
  '..wpf..wpf..',
  '..wpw..wpw..',
  '..wwwwwwww..',
  '.wwwwwwwwww.',
  'wwwwwwwwwwww',
  'wwwxxwwxxwww',
  'wfpxxwwxxpfw',
  'wwfwwppwwfww',
  '.fwwwwwwwwf.',
  '..ffwwwwff..',
  '....ffff....'
])
const umbrella = gem([
  '......y......',
  '....ppyyg....',
  '..rrppyyggt..',
  '.rwpphyyggtt.',
  '.rpphhllgttb.',
  'rpphhllggtabb',
  'rrpgyylyttbvv',
  'r.e.y.g.t.b.v',
  '......w......',
  '......h......',
  '....y.h......',
  '....yhy......',
  '.....y.......'
])
const whale = gem([
  '.....c.c.....',
  '......a......',
  '...aa.a.a...a',
  '..accaaa..baa',
  '.awaaabba.bbb',
  'aawaaaabbbbb.',
  'aaaaaaaabbb..',
  'aaxxaaabbba..',
  'aaxxppaabbb..',
  'haapaaaaabb..',
  '.hhcccaabb...',
  '...cchhha....',
  '......ccc....'
])
const sailboat = gem([
  '......y......',
  '......y......',
  '.....wyh.....',
  '....wwypf....',
  '...wwwypfp...',
  '..wwwcypppf..',
  '.wwwccyppppp.',
  '.cccccyeeeee.',
  '......y......',
  'ryyyyyyyyyyyr',
  '.orrrrrrrrro.',
  '..eeeeeeeee..',
  'aac.bccaa.acc'
])
const rocket = gem([
  '..........rrr',
  '........rpppr',
  '.......wwfppr',
  '......wzzwfr.',
  '...eewzawzfw.',
  '..errwzabzw..',
  '.errawczzc...',
  '....awccrr...',
  '...azaaerr...',
  '..hy...er....',
  '.who...e.....',
  'hyy..........',
  'yo...........'
])
const kitten = gem([
  '.o.........o.',
  '.yo.......oy.',
  '.yyo.oyo.oyy.',
  '.ypyoyooyypy.',
  'oyyyyyyyyyyyo',
  'oyyxxyyyxxyyo',
  'oyxhhyeyhhxyo',
  'oypphxhxhppyo',
  '.oyhhhhhhyyo.',
  '..ooyhhhyyor.',
  '.pppyyyypppp.',
  'hhprrrhrrrphh',
  'hh...pyp...hh'
])
const seahorse = gem([
  '....tt.g...',
  '...algllg..',
  '..agwwggtg.',
  '..gwxxlgtt.',
  'lllgxxggg..',
  'tglgggggtt.',
  '.ttchggtt..',
  '....hwgaatt',
  '....hyggaa.',
  '.....hggta.',
  '....g..gt..',
  '....gtggt..',
  '.....ttt...'
])
const jelly = gem([
  '....vvmmm....',
  '..vmfffmmvv..',
  '.vfwffffmmmv.',
  'vffwfffffmmmv',
  'wmmmvvmmmvvmw',
  'vmmmxmmmxmmmv',
  'bmmppmvmppmmv',
  '.bbvvaabbvvb.',
  '..p.a..t..v..',
  '.p..a...t.v..',
  '.r..b...g..m.',
  '..y..v.l...v.',
  '.....v.....p.'
])

export const stardust = [
  butterfly,
  lantern,
  frog,
  book,
  kite,
  strawberry,
  lily,
  bunny,
  umbrella,
  whale,
  sailboat,
  rocket,
  kitten,
  seahorse,
  jelly
]
export const firstStar = firstField + fieldArt.length + souvenirs.length
