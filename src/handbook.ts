import { iconsForBook } from './leaflets.ts'
import { btn, portrait, proceed } from './cards.ts'
import { icon } from './icons.ts'
import { motif } from './keepsakes.ts'
import { nurserySeconds, growingTime, restTime, wishPrice, maxSwimmers, maxResidents } from './genetics.ts'
import type { Tank } from './tank.ts'
import type { Stat } from './catalog.ts'

// The same chapters sit behind the handbook and unfinished journal goals.
type Chapter = {
  title: string
  goals: Stat[]
  steps: [string, string][]
  action: (t: Tank) => string
}
function open(label: string, where: string) {
  return `<button type="button" class="game-btn" data-open="${where}">${proceed(label)}</button>`
}
function go(label: string, where: string) {
  return btn('go', proceed(label), where, 'game-btn mint')
}
const chapters: Chapter[] = [
  {
    title: 'First swim',
    goals: ['feeds', 'greetings', 'follows'],
    steps: [
      [
        'Tap the glass',
        'Tap for a ripple or drag through open water to stir a current. Say hello to the crab, clam or starfish. They give shells when they’re ready to wave back.'
      ],
      [
        'Ring the dinner bell',
        'Use Feed for a sprinkle, or hold a spot in the water. Give your fish time to finish. They graze on their own while you’re away.'
      ],
      [
        'Swim alongside',
        'Tap a swimmer and choose Follow for a closer look. Scroll or pinch to zoom. In My fish, open Schools to save a group and switch who swims together.'
      ],
      [
        'Grow a family',
        'Find a partner in the nursery or shop. Breed for free and care for your family as it grows. Press K to check the requirements for your next tank.'
      ]
    ],
    action: (t) =>
      btn('profile', 'Meet a swimmer', t.fish[0].id, 'game-btn mint') +
      btn('jump', 'Tanks', 'tanks', 'game-btn') +
      btn('close', 'Back to the water', '', 'game-btn')
  },
  {
    title: 'Making friends',
    goals: ['pats', 'plays', 'treats', 'besties', 'parties'],
    steps: [
      [
        'Play for hearts',
        'Give a pat or choose Play on a swimming fish. Toss a star near its nose and wait for it to catch up. Three catches make a round.'
      ],
      [
        'Play with toys',
        'Press Y to open the toy box. The beach ball is free. Let it float, invite a swimmer or drag it through the water and let go. Each fish has a favorite toy based on its personality.'
      ],
      [
        'Bake a favorite',
        'The café uses a berry bite per treat. Mix two different flavors, or choose a recipe. A favorite fills two hearts. At five hearts, look for a letter on the profile.'
      ],
      [
        'Find a swim buddy',
        'Choose any two unpaired fish, even different species. Bring both into the reef for swims together. Open Fish requests to stitch a friendship quilt.'
      ],
      [
        'Tell their story',
        'Open Scrapbook on a fish’s profile. Pick a milestone, write a note and save the illustrated page. New memories are recorded while you play.'
      ],
      [
        'Make a wish',
        'Choose Celebrate in a scrapbook. Invite two guests, pick a cake and blow out the candle. Every eight reef days your fish has a birthday. Keep the photo and replay it any time.'
      ]
    ],
    action: () =>
      go('My fish', 'myfish') +
      go('Toy box', 'toys') +
      go('Fish requests', 'requests') +
      btn('jump', 'Scrapbook', 'scrapbook', 'game-btn') +
      btn('jump', 'Fish party', 'party', 'game-btn')
  },
  {
    title: 'Shell shop',
    goals: ['purchases', 'adopted', 'decor', 'hats', 'moments', 'offshore', 'pond'],
    steps: [
      [
        'Collect shells',
        'Start with five shells per minute. A shell basket adds two per rank. Earn more by caring for your fish and completing goals. Each level opens new items and gives 25 shells.'
      ],
      [
        'Spend at your own pace',
        'Use shells earned here. Try Fish → Offshore to meet six more species. Adoptions are permanent. Buying a hat unlocks it for everyone.'
      ],
      [
        'Meet the pond friends',
        'Fish → Pond has five freshwater friends. Open a card for a way to unlock it early. Plant one coral to meet the koi. Only in this magical aquarium can they all live together.'
      ],
      [
        'Explore the map',
        'Press D or open Reef map in your Keeper journal. Pick an island and finish its two tasks. Choose a fish to sign the postcard. Stamp your passport to earn a travel hat and open the scene in the shop early.'
      ],
      [
        'Make it home',
        'Choose Arrange reef under Decor to move, resize or flip your things. Save a layout per scene. Pick a cozy spot on a fish’s profile to collect a moment.'
      ],
      [
        'Upgrade a tank',
        'Open Tanks with K. Raise fish, gain experience and save shells for each upgrade. Each of your six tanks remembers its own display and decorations.'
      ]
    ],
    action: () =>
      go('Shell shop', 'shop') +
      go('Reef map', 'atlas') +
      btn('jump', 'Pond friends', 'pond', 'game-btn') +
      btn('earn', 'Keeper goals', '', 'game-btn')
  },
  {
    title: 'Reef life',
    goals: [],
    steps: [
      [
        'Follow the sun',
        'Lighting can follow your local time, run through days at its own pace, or stay at a favorite hour. Watch for sleepy bubbles at night.'
      ],
      [
        'Listen to the rain',
        'Weather changes currents and temperature. Look for wild visitors or turn off lightning for a quieter storm. Try a bubble stone for an extra lift.'
      ],
      [
        'Watch a habit',
        'Fish guide → Field notes shows what each species does. Watch up close to earn five shells once per species. Print a single card or a 4K poster for your desktop.'
      ],
      [
        'Watch the seasons',
        'Open Seasons under Weather. Follow two reef days per season, use local months or hold a favorite. Look out the Sunroom window or try the four Clover mill previews in the shop.'
      ],
      [
        'Follow the tide',
        'In Moon & tides, choose Full moon at 10 PM. Coral releases glowing bundles that tiny fish can eat. Start cycle lets the day and moon change again.'
      ],
      [
        'Let the reef rest',
        'Light helps algae supply oxygen. Leftover food clouds the water. Drag the graph in Reef history to see how the water changes after a meal.'
      ]
    ],
    action: () =>
      open('Lighting', 'light') +
      open('Weather', 'weather') +
      go('Reef history', 'history') +
      go('Field notes', 'field') +
      go('Moon & tides', 'tides') +
      go('Seasons', 'seasons')
  },
  {
    title: 'Little families',
    goals: ['hatches', 'grown', 'generations'],
    steps: [
      [
        'Pick two parents',
        'In Nursery, choose unrelated adults of the same species. Fish sharing an ancestor need other partners. Adults normally rest for ' +
          restTime +
          ' seconds after pairing. A nest lamp shortens this rest.'
      ],
      [
        'Welcome a baby',
        'One egg at a time. Allow ' +
          nurserySeconds +
          ' seconds of reef time, less with a nest lamp. Growing up takes ' +
          growingTime / 60 +
          ' minutes, or one cozy cocoa.'
      ],
      [
        'Family swim',
        'Hatchlings take turns following each parent. Open a hatchling’s family tree and choose Family swim to see them greet each other. Even grown children can join.'
      ],
      [
        'Trace your family',
        'Check family links with Find relatives. Open Traits to follow a card across generations. Up to ' +
          maxSwimmers +
          ' swimmers share the reef. At full size your album holds ' +
          maxResidents.toLocaleString('en-US') +
          ' fish, including those resting in the lagoon.'
      ]
    ],
    action: () => go('Nursery', 'nursery') + go('My fish', 'myfish')
  },
  {
    title: 'Traits & glows',
    goals: ['mutations', 'found', 'dreamers'],
    steps: [
      [
        'Read the cards',
        'Each parent passes one of two cards per trait. One shows. The other stays hidden. Use Follow a trait to trace the exact copy. The hidden personality sets its favorite treat.'
      ],
      [
        'Find a pair',
        'In Nursery, choose Find traits. Pick one or two traits and pin a parent if you like. Use Trait odds to preview possible looks. Shuffling leaves the real egg roll alone.'
      ],
      [
        'Dream fish',
        'Pin a sketch with two or more traits. See plan checks your whole aquarium, including hidden cards. For a longer family line, check each baby’s cards before choosing its future partner.'
      ],
      [
        'Special orders',
        'In the shop, pick one hidden card for an adopted fish. Swapping it costs 25 extra shells. Glows come from eggs.'
      ],
      [
        'Reef show',
        'Open the show from the Nursery or your journal. Choose a ribbon and try Find pairs to see the odds. Hatchlings can enter at any age. The winning fish keeps the ribbon for good.'
      ],
      [
        'Make a wish',
        'Every egg has a 1 in 8 chance of a glow neither parent carries. A star charm guarantees a new glow. Add ' +
          wishPrice +
          ' garden pearls to pick it. Glows can pass down like other traits.'
      ],
      [
        'Constellations',
        'Two different glows on a fish bring out a star pattern at night. Find pairs checks both cards and calculates the odds for each recipe. Claim a gift for each new match.'
      ]
    ],
    action: () =>
      go('Nursery', 'nursery') +
      go('Dream fish', 'dreams') +
      go('Reef show', 'fair') +
      go('Constellations', 'stars') +
      btn('glow-book', 'Glow collection', '', 'game-btn')
  },
  {
    title: 'Coral garden',
    goals: ['plants', 'pearls', 'crafts'],
    steps: [
      [
        'Plant your garden',
        'Open the garden to plant three free corals. Sun fan likes daylight, Cloud puff loves moonlight and Wave bells enjoy rain. All grow in any weather.'
      ],
      [
        'Look for pearls',
        'Tend your corals for a boost and try a new color. Each holds three pearls. Tap ripe pearls in the water or gather the whole crop from the garden.'
      ],
      [
        'Mix sea plants',
        'In Sea garden, try three free cuttings. Mature plants exchange pollen. Tap any locked plant to see its parents. Storing a plant preserves its size.'
      ],
      [
        'Visit the workshop',
        'Use pearls for handmade decorations, nursery wishes and guest parcels. In Helpers, welcome a sea snail, a shrimp and a sponge to help care for the water. Choose an activity to visit together and unlock new colors.'
      ]
    ],
    action: () => go('Coral garden', 'garden') + btn('workshop', 'Workshop', '', 'game-btn')
  },
  {
    title: 'Reef visitors',
    goals: ['parcels', 'stamps'],
    steps: [
      [
        'Meet a traveler',
        'Six friends visit in turn. Their first gifts go into your journal. With automatic gathering off, unwrap them under Guests. They’ll wait for you.'
      ],
      [
        'Pack a parcel',
        'Each visit opens one order in Pearl post. Send a berry bite and a few pearls even after your guest leaves. Invite them back for another order.'
      ],
      [
        'Make a keepsake',
        'Each guest has three little stories. Send another parcel on a later visit for the next chapter. Put the stamps you earn on a portrait, family card or letter.'
      ]
    ],
    action: () =>
      btn('guests', proceed('Guests'), '', 'game-btn mint') + btn('office', 'Pearl post', '', 'game-btn')
  },
  {
    title: 'Desk display',
    goals: ['minutes'],
    steps: [
      [
        'Set the mood',
        'H hides controls, T tours the fish, X sets up a school parade, V sets up scene rotation and C saves a photo. Open the photo booth with Shift+C for a framed picture or clip. Find the desk clock in Settings.'
      ],
      [
        'By the window',
        'W opens the Sunroom. Tap the cat for a hello or hold the glass to feed. Take a picture with C. Tap the desk or press H to go back. Press U to preview four window views, change the framing and choose a cat.'
      ],
      [
        'Decorate the desk',
        'Find Desk treasures in Shop → Decor. Frame a fish for free. Tap a treasure to hear it ring with effects on. The little otter plays your framed fish’s tune.'
      ],
      [
        'Hear a family tune',
        'Choose My song on a fish profile. Visible traits set the first phrase and hidden traits shape the reply. Change a note with a tap or the arrow keys. Try a different voice and save a WAV.'
      ],
      [
        'Use both screens',
        'Choose Open display window in Settings. Move the new window to your other screen and double-click it. Z switches between fit and fill. E shows all your tanks, 1–6 selects one and T starts a tour. Keep the main tab open.'
      ],
      [
        'Take your reef with you',
        'Open My aquariums in Settings to try Willow Pond and Lantern Cove or copy your reef. Saves stay in this browser. Use Save & photos for a backup before changing devices.'
      ]
    ],
    action: () => open('Settings', 'settings') + open('Save & photos', 'files') + open('Controls', 'help')
  }
]

export function lessonFor(stat: Stat) {
  return chapters.findIndex((c) => c.goals.includes(stat))
}
function sticker(t: Tank, i: number) {
  const image = i === 0 ? portrait(t.fish[0]) : iconsForBook(i)
  return `<span aria-hidden="true" class="leaf-picture tank-tile tint-${[1, 3, 2, 0, 4, 5, 1, 3, 4][i]}">${image}</span>`
}
export function handbook(t: Tank) {
  return `<div class="chapters">${chapters.map((c, i) => btn('lesson', sticker(t, i) + `<strong>${c.title}${icon('ChevronRight', 14)}</strong>`, i, 'leaf')).join('')}</div>
 <div class="btn-row below">${btn('earn', motif('level') + 'Keeper goals', '', 'game-btn gold')}${open('Find in reef', 'find')}${open('Controls', 'help')}</div>`
}

export function lesson(t: Tank, index: number) {
  const c = chapters[index]
  const steps = [...c.steps]
  const l = t.keeper.life
  if (l?.single && index === 2) {
    steps[0] = [
      'Collect shells',
      'Your lake earns two shells a minute at first. A shell basket adds one per rank. The pier adds two more. Each new level unlocks items and gives five shells.'
    ]
    steps[5] = [
      'Open another tank',
      'Press K to check your progress. Grow your family, settle the three habitats of the newest tank and restore the shoreline in each home. Then spend your savings on the next tank.'
    ]
  }
  if (l?.single && index === 3) {
    steps[1] = [
      'Watch the forecast',
      'Weather changes by itself, even if you hold the light at a favorite hour. Clear skies help seagrass, rain stirs the shell bank and clouds help the glow garden. Storms pause courtship.'
    ]
    steps[3] = [
      'Watch the seasons',
      'Open Lighting, then Seasons. Follow the lake calendar, use local months or hold a favorite season. Try the four Clover mill previews in the shop.'
    ]
  }
  if (l && index === 0) {
    if (l.single)
      steps[3] = [
        'Find your first pair',
        'Feed your fish and plant a free coral. Explore the seagrass together. Save for a second adult of the same species in the shop. They can start a family on their own.'
      ]
    steps.push([
      'Lead a guided swim',
      'Press E for Habitats. Choose a current and send a fish to explore each corner. Its first visit gives that habitat a permanent boost. All three discoveries attract a fourth visitor.'
    ])
    steps.push([
      'Photograph your visitors',
      'Open E → Wildlife and select a species you’ve discovered. Choose Photograph and tap it or use the arrow keys and Space. First photos earn shells. Take all four photos at a tank to bring a heron to its shore.'
    ])
    steps.push([
      'Time away',
      'Fish grow, eggs hatch and wildlife settles while the game is closed. You also earn a quarter of the regular shell, XP and pearl income. You can change this or automatic gathering in the Keeper log.'
    ])
  }
  if (l && index === 2) {
    steps.push([
      'Build a shoreline',
      'Restore one building in each habitat using shells and pearls. Each one adds a lasting benefit. Open its exhibit to pick fish for a special underwater scene.'
    ])
    if (l.single)
      steps.push([
        'Settle a new tank',
        'Choose a first resident when you expand. The others stay at home. In the Tank room, select a fish count to move a resident. Keep at least one in each tank. Visiting schools never change their permanent address.'
      ])
  }
  if (l?.single && c.steps[0][0] === 'Pick two parents') {
    steps[0] = [
      'A natural nest',
      'Two unrelated adults of one species can pair up in their home tank. They need healthy water, a tank big enough for their species and two open places. They always leave one free.'
    ]
    steps[1] = [
      'Wait for their weather',
      'Pairs bond faster in their favorite weather and lay an egg when it arrives. Storms pause them. One nursery serves all your tanks, even while you’re away.'
    ]
    steps.splice(
      2,
      0,
      [
        'Welcome a baby',
        'An egg takes six minutes in favorite weather or eight otherwise. A nest lamp shortens the wait. Fry grow up in 24 minutes. Parents rest for up to 32 minutes.'
      ],
      [
        'Choose a pair',
        'Open Nursery to pause natural nesting in one tank or choose the parents. A chosen pair can use the last space in any tank they share. You can start their egg in any calm weather.'
      ]
    )
  }
  if (l && c.steps.some(([title]) => title === 'Pick two parents'))
    steps.push([
      'Keep a nest',
      'Choose “Let them nest” for a repeating pair. They rest when you reach the next tank’s population goal. Stopping the nest leaves the current egg safe.'
    ])
  return `<div class="paper-title">${sticker(t, index)}<div><small>Coral Haven · ${index + 1} / ${chapters.length}</small><h3>${c.title}</h3></div>
 ${btn('contents', motif('album') + 'Index', '', 'game-btn', false, 'aria-label="Handbook index"')}</div>
 <ol class="instructions">${steps.map(([title, body], i) => `<li><span>${i + 1}</span><div><b>${title}</b><p>${body}</p></div></li>`).join('')}</ol>
 <div class="btn-row below">${c.action(t)}${l && (index === 0 || index === 2) ? btn('jump', 'Habitats', 'habitats', 'game-btn mint') : ''}</div>`
}
