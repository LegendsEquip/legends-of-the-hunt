/* LEGENDS OF THE HUNT — game data */
(function () {
  'use strict';
  const D = (window.D = {});

  D.BW = 2240; D.BH = 960;          // background art size (scene units)
  D.SIZE_MULT = 1.12;

  D.RAR = {
    g: { key: 'g', name: 'Common Game', short: 'Game', color: '#b9b29c', renown: 0, w: 46 },
    u: { key: 'u', name: 'Uncommon', short: 'Uncommon', color: '#5fd08a', renown: 25, w: 31 },
    r: { key: 'r', name: 'Rare', short: 'Rare', color: '#55aaff', renown: 90, w: 17 },
    l: { key: 'l', name: 'Legendary', short: 'Legendary', color: '#c98bff', renown: 450, w: 3.6 },
    x: { key: 'x', name: 'One of a Kind', short: 'One of a Kind', color: '#ffcf40', renown: 3000, w: 0 }
  };

  D.RANKS = [
    [0, 'Greenhorn'], [250, 'Tracker'], [1200, 'Cryptid Stalker'],
    [4000, 'Monster Slayer'], [10000, 'Legend Hunter'], [22000, 'Mythic Master']
  ];

  /* ---------- hunting grounds ---------- */
  D.ZONES = [
    { id: 'pines', n: 1, name: 'Whispering Pines', sub: 'Old-growth cryptid country', pin: [0.135, 0.30], need: 0, fee: 0,
      yFar: 0.565, yNear: 0.80, sFar: 0.30, fgTop: 0.80, sky: [0.07, 0.36], fx: 'pollen', relic: 'r_foot',
      desc: 'Mist, moss and blurry photographs. Every great hunter starts here, chasing rabbits and rumours.' },
    { id: 'fae', n: 2, name: 'Fae Hollow', sub: 'The enchanted greenwood', pin: [0.325, 0.365], need: 100, fee: 300,
      yFar: 0.575, yNear: 0.82, sFar: 0.30, fgTop: 0.84, sky: [0.08, 0.34], fx: 'fireflies', relic: 'r_monocle',
      desc: 'Ancient oaks, golden light, and little folk who would rather not be mounted on your wall.' },
    { id: 'bayou', n: 3, name: 'Blackmire Bayou', sub: 'Swamp of a thousand eyes', pin: [0.15, 0.665], need: 400, fee: 1500,
      yFar: 0.655, yNear: 0.775, sFar: 0.46, fgTop: 0.83, sky: [0.07, 0.34], fx: 'swamp', relic: 'r_moonsilver',
      desc: 'Cypress knees, hanging moss and things that go splash in the dark. Bring something heavier.' },
    { id: 'mesa', n: 4, name: 'Thunder Mesa', sub: 'Red-rock storm country', pin: [0.39, 0.755], need: 1000, fee: 4000,
      yFar: 0.545, yNear: 0.80, sFar: 0.26, fgTop: 0.83, sky: [0.08, 0.38], fx: 'dust', relic: 'r_lyre',
      desc: 'Lightning walks the canyon rim and the old desert legends come out to watch.' },
    { id: 'olympus', n: 5, name: 'Olympus Vale', sub: 'Meadow of the old gods', pin: [0.575, 0.41], need: 2000, fee: 8000,
      yFar: 0.565, yNear: 0.82, sFar: 0.28, fgTop: 0.86, sky: [0.07, 0.36], fx: 'petals', relic: 'r_mirror',
      desc: 'Beneath the ruined temple the creatures of myth still graze, gallop and occasionally throw boulders.' },
    { id: 'loch', n: 6, name: 'Loch Mistmoor', sub: 'Highland water and heather', pin: [0.52, 0.255], need: 3500, fee: 14000,
      yFar: 0.60, yNear: 0.79, sFar: 0.44, fgTop: 0.84, sky: [0.05, 0.30], water: [0.445, 0.535], fx: 'rain', relic: 'r_conch',
      desc: 'A cold grey loch, a ruined keep, and a shape in the water that every photograph just misses.' },
    { id: 'frost', n: 7, name: 'Frostfang Peaks', sub: 'Roof of the frozen world', pin: [0.47, 0.085], need: 5500, fee: 22000,
      yFar: 0.585, yNear: 0.80, sFar: 0.28, fgTop: 0.84, sky: [0.06, 0.34], fx: 'snow', relic: 'r_gleipnir',
      desc: 'Aurora overhead, ice underfoot, and footprints far too large to belong to anything polite.' },
    { id: 'coast', n: 8, name: 'Siren Coast', sub: 'Where the maps say "monsters"', pin: [0.855, 0.43], need: 8000, fee: 32000,
      yFar: 0.53, yNear: 0.80, sFar: 0.36, fgTop: 0.84, sky: [0.05, 0.28], water: [0.40, 0.47], fx: 'spray', relic: 'r_trident',
      desc: 'Shipwrecks, sea stacks and songs on the wind. Something very large is moving beyond the surf.' },
    { id: 'ember', n: 9, name: 'Ember Caldera', sub: 'The mouth of the underworld', pin: [0.82, 0.665], need: 11500, fee: 48000,
      yFar: 0.55, yNear: 0.82, sFar: 0.26, fgTop: 0.88, sky: [0.06, 0.36], fx: 'embers', relic: 'r_mantle',
      desc: 'Rivers of fire and a sky like a furnace door. This is where the greatest monsters of all were born.' }
  ];

  /* ---------- bestiary ----------
     [id, name, rarity, tier, hp, size, move, behaviour, gold, speed, [headX,headY,headR], sound, lore, extra]
     move: g ground · f flyer · h hover · s swimmer · p plant     behaviour: sk skittish · ca calm · ag aggressive */
  const Z = {};
  Z.pines = [
    ['deer', 'White-tailed Deer', 'g', 1, 40, 300, 'g', 'sk', 60, 70, [.11, .23, .09], '', 'Perfectly ordinary. Pays the bills, impresses nobody at the Lodge.'],
    ['turkey', 'Wild Turkey', 'g', 1, 20, 170, 'g', 'sk', 30, 55, [.1, .2, .09], '', 'Loud, proud and entirely real.'],
    ['rabbit', 'Cottontail Rabbit', 'g', 1, 10, 100, 'g', 'sk', 20, 120, [.13, .33, .12], '', 'Check twice for antlers before you brag about it.'],
    ['snipe', 'The Snipe', 'u', 1, 10, 90, 'g', 'sk', 160, 110, [.46, .2, .11], '', 'Generations of campers were sent to hunt it with a pillowcase and a flashlight. Turns out it was real the whole time.'],
    ['jackalope', 'Jackalope', 'u', 1, 30, 130, 'g', 'sk', 260, 135, [.13, .42, .11], '', 'Half jackrabbit, half antelope, all attitude. Said to sing along with cowboys around the campfire.'],
    ['gremlin', 'Gremlin', 'u', 2, 110, 190, 'g', 'ag', 340, 85, [.3, .22, .14], 'growl', 'Blamed for every mechanical failure since 1923. This one still has the wrench.'],
    ['hodag', 'Hodag', 'r', 2, 220, 290, 'g', 'ag', 950, 70, [.12, .45, .12], 'growl', "Wisconsin's most ferocious export: horns, spines and a grin full of bad intentions."],
    ['bigfoot', 'Bigfoot', 'l', 2, 300, 400, 'g', 'ca', 5200, 62, [.27, .1, .09], 'growl', 'Eight feet of blurry photograph. Walks like he has somewhere better to be.'],
    ['mothman', 'The Mothman', 'x', 2, 420, 380, 'f', 'ca', 25000, 95, [.18, .47, .09], 'screech', 'Red eyes over Point Pleasant. There is only one, and it is said to appear just before disaster strikes.']
  ];
  Z.fae = [
    ['fox', 'Red Fox', 'g', 1, 30, 190, 'g', 'sk', 45, 95, [.09, .32, .1], '', 'Clever, quick and common as clover.'],
    ['owl', 'Barn Owl', 'g', 1, 15, 170, 'f', 'sk', 40, 120, [.14, .63, .11], '', 'Silent wings, heart-shaped face, no magical properties whatsoever.'],
    ['badger', 'Badger', 'g', 1, 40, 170, 'g', 'ca', 50, 50, [.09, .48, .1], '', 'Grumpy, stripy and thoroughly mundane.'],
    ['sprite', 'Wood Sprite', 'u', 1, 15, 100, 'h', 'sk', 210, 120, [.2, .2, .11], 'fae', "A flicker of iridescent wings. Blink and you'll swear it was a dragonfly."],
    ['gnome', 'Garden Gnome', 'u', 1, 40, 150, 'g', 'sk', 230, 60, [.36, .4, .13], '', 'Not the ceramic kind. Keeps a lantern lit for travellers and a grudge for hunters.'],
    ['leprechaun', 'Leprechaun', 'r', 2, 100, 160, 'g', 'sk', 1500, 125, [.36, .2, .13], 'fae', 'Never lets go of the pot. Bag him and the gold is yours.'],
    ['elf', 'Wood Elf', 'r', 2, 150, 300, 'g', 'sk', 1000, 90, [.22, .1, .085], '', 'Older than the oaks and twice as quiet. Hears your safety click from a mile away.'],
    ['unicorn', 'Unicorn', 'l', 2, 380, 360, 'g', 'sk', 7000, 85, [.1, .22, .1], 'whinny', 'Purity on four hooves. It only shows itself where the light falls gold.'],
    ['questing', 'The Questing Beast', 'x', 3, 800, 370, 'g', 'ca', 30000, 80, [.08, .18, .09], 'howl', "Serpent's head, leopard's body, lion's haunches. King Pellinore chased it his whole life. One beast, one chance."]
  ];
  Z.bayou = [
    ['gator', 'American Alligator', 'g', 2, 110, 360, 'g', 'ca', 110, 40, [.08, .42, .08], '', 'A dinosaur that never got the memo. Real, and really bitey.'],
    ['heron', 'Great Blue Heron', 'g', 1, 15, 250, 'g', 'sk', 40, 45, [.25, .08, .07], '', 'Stands very still. Judges you silently.'],
    ['bullfrog', 'Bullfrog', 'g', 1, 8, 85, 'g', 'sk', 15, 90, [.14, .35, .13], '', 'The loudest thing in the swamp that is not a monster.'],
    ['wisp', "Will-o'-the-Wisp", 'u', 1, 60, 120, 'h', 'sk', 320, 70, [.4, .5, .26], 'fae', 'A lantern with no hand to hold it. Ordinary bullets pass straight through.', { spirit: 1, glow: '#7ff' }],
    ['maneater', 'Man-Eating Plant', 'u', 2, 250, 330, 'p', 'ca', 460, 0, [.3, .22, .2], 'growl', 'It does not chase. It waits. Mind where you step.'],
    ['chupacabra', 'Chupacabra', 'r', 2, 200, 260, 'g', 'ag', 1150, 110, [.1, .42, .12], 'growl', 'The goat-sucker. Leathery, spined and very fast when it smells livestock.'],
    ['rougarou', 'Rougarou', 'r', 3, 380, 360, 'g', 'ag', 1600, 85, [.13, .2, .1], 'howl', "The bayou's own werewolf, draped in Spanish moss. Shrugs off anything that isn't silver.", { were: 1 }],
    ['hydra', 'Lernaean Hydra', 'l', 4, 1300, 470, 'g', 'ag', 9000, 45, [.2, .2, .15], 'roar', 'Cut off one head and two grow back, so aim for the heart.'],
    ['jerseydevil', 'The Jersey Devil', 'x', 3, 900, 400, 'f', 'ag', 35000, 110, [.07, .42, .08], 'screech', "Mother Leeds' thirteenth child, on the wing since 1735. There has only ever been one."]
  ];
  Z.mesa = [
    ['coyote', 'Coyote', 'g', 1, 40, 210, 'g', 'sk', 50, 100, [.1, .3, .12], '', 'Sings at the moon, steals your lunch.'],
    ['roadrunner', 'Greater Roadrunner', 'g', 1, 12, 130, 'g', 'sk', 35, 230, [.1, .2, .09], '', 'Fast. Annoyingly fast.'],
    ['rattlesnake', 'Diamondback Rattlesnake', 'g', 1, 15, 140, 'g', 'ca', 30, 25, [.15, .14, .08], '', "Gives fair warning, which is more than most things out here."],
    ['cactuscat', 'Cactus Cat', 'u', 2, 120, 190, 'g', 'sk', 290, 105, [.09, .52, .11], 'growl', 'A bobcat upholstered in thorns. Gets rowdy on fermented cactus sap.'],
    ['cockatrice', 'Cockatrice', 'u', 2, 160, 250, 'g', 'ag', 430, 75, [.11, .17, .09], 'screech', "Hatched from a rooster's egg under a toad. The stare is the dangerous end."],
    ['basilisk', 'Basilisk', 'r', 3, 420, 330, 'g', 'ag', 1450, 45, [.2, .26, .12], 'growl', 'King of serpents. Wears its crown and kills with a glance.'],
    ['thunderbird', 'Thunderbird', 'r', 3, 480, 460, 'f', 'ca', 1900, 150, [.15, .45, .08], 'screech', 'Storms ride on its wings and lightning lives in its feathers.', { glow: '#6af' }],
    ['manticore', 'Manticore', 'r', 4, 900, 400, 'g', 'ag', 2300, 85, [.15, .56, .13], 'roar', "Lion's body, dragon's wings, scorpion's tail and a very poor temper."],
    ['sphinx', 'Sphinx', 'l', 4, 1200, 420, 'g', 'ca', 8200, 55, [.11, .19, .09], 'growl', 'Asks a riddle before she eats you. Hunters rarely know the answer.'],
    ['phoenix', 'The Phoenix', 'x', 4, 1600, 460, 'f', 'ca', 45000, 130, [.09, .42, .07], 'screech', "There is only ever one. It burns, it rises, and tonight it is in your sights.", { glow: '#fa3' }]
  ];
  Z.olympus = [
    ['boar', 'Wild Boar', 'g', 2, 110, 220, 'g', 'ag', 90, 95, [.1, .5, .14], '', 'Four hundred pounds of bad attitude and bacon.'],
    ['ibex', 'Alpine Ibex', 'g', 1, 60, 250, 'g', 'sk', 70, 80, [.1, .3, .09], '', 'Magnificent horns. Still just a goat.'],
    ['peacock', 'Peafowl', 'g', 1, 15, 200, 'g', 'sk', 40, 50, [.07, .15, .06], '', 'Looks mythical. Is not.'],
    ['satyr', 'Satyr', 'u', 2, 150, 300, 'g', 'sk', 360, 95, [.42, .09, .1], 'fae', 'Plays the pipes, drinks the wine, and runs when the music stops.'],
    ['harpy', 'Harpy', 'u', 2, 170, 310, 'f', 'ag', 460, 150, [.15, .5, .09], 'screech', "Snatcher of suppers. You'll smell her before you see her."],
    ['centaur', 'Centaur', 'r', 3, 480, 400, 'g', 'ag', 1700, 120, [.26, .1, .08], 'whinny', 'Half horse, half man, armed and not at all pleased to see you.'],
    ['minotaur', 'Minotaur', 'r', 4, 1000, 410, 'g', 'ag', 2500, 80, [.46, .1, .1], 'roar', 'Out of the labyrinth and in no mood for string.'],
    ['griffin', 'Griffin', 'r', 4, 900, 420, 'g', 'ca', 2700, 70, [.12, .3, .1], 'screech', 'Eagle in front, lion behind, guardian of gold throughout.'],
    ['pegasus', 'Pegasus', 'l', 3, 600, 430, 'f', 'sk', 8600, 150, [.08, .43, .08], 'whinny', 'Born of sea foam and thunder. Only the patient ever see it.'],
    ['cyclops', 'Cyclops', 'l', 4, 1800, 520, 'g', 'ag', 9600, 50, [.26, .1, .085], 'roar', 'One eye, one club, one very large problem.'],
    ['medusa', 'Medusa', 'x', 4, 1500, 340, 'g', 'ca', 50000, 45, [.14, .21, .1], 'wail', "The last Gorgon. Never meet her gaze—sight her only through Perseus' mirror.", { req: 'r_mirror' }]
  ];
  Z.loch = [
    ['stag', 'Red Deer Stag', 'g', 2, 90, 330, 'g', 'sk', 100, 80, [.07, .23, .09], '', 'Monarch of the glen. Lovely antlers, zero magic.'],
    ['grouse', 'Red Grouse', 'g', 1, 10, 150, 'f', 'sk', 30, 170, [.1, .5, .09], '', 'Explodes out of the heather when you least expect it.'],
    ['otter', 'River Otter', 'g', 1, 20, 170, 'g', 'sk', 35, 85, [.07, .38, .09], '', 'Too charming to be a monster.'],
    ['haggis', 'Wild Haggis', 'u', 1, 30, 125, 'g', 'sk', 270, 100, [.12, .6, .15], '', 'Legs shorter on one side for running round hills. Only ever goes clockwise.'],
    ['redcap', 'Redcap', 'u', 2, 180, 200, 'g', 'ag', 490, 90, [.38, .28, .11], 'growl', 'A goblin of ruined castles who dyes his cap in… best not to ask.'],
    ['kelpie', 'Kelpie', 'r', 3, 450, 350, 'g', 'sk', 1750, 115, [.1, .15, .1], 'whinny', 'A black water-horse with weeds in its mane. Never accept the ride.'],
    ['werewolf', 'Werewolf', 'r', 3, 520, 370, 'g', 'ag', 2100, 100, [.13, .17, .1], 'howl', 'Moor-stalker. Lead only makes it angry; silver makes it stay down.', { were: 1 }],
    ['banshee', 'Banshee', 'r', 3, 350, 350, 'h', 'ca', 2300, 60, [.23, .14, .09], 'wail', 'If you hear her wail, someone is about to have a very bad day. Untouchable without fae-sight.', { spirit: 1, glow: '#cfe' }],
    ['dullahan', 'Dullahan', 'l', 4, 1500, 460, 'g', 'ag', 10000, 130, [.19, .09, .07], 'whinny', 'The headless horseman of the old roads. Carries his head and a grudge.'],
    ['nessie', 'Nessie, the Loch Ness Monster', 'x', 4, 3000, 560, 's', 'ca', 60000, 26, [.08, .08, .09], 'splash', 'One grainy photograph in 1934 and nothing since. She surfaces only for the call of the Conch.', { req: 'r_conch', sea: 1 }]
  ];
  Z.frost = [
    ['snowhare', 'Snowshoe Hare', 'g', 1, 10, 110, 'g', 'sk', 25, 130, [.14, .36, .12], '', 'White on white. Good practice for your eyes.'],
    ['arcticwolf', 'Arctic Wolf', 'g', 2, 80, 250, 'g', 'ag', 90, 105, [.08, .3, .11], 'howl', 'A real wolf. The unreal one is much, much bigger.'],
    ['reindeer', 'Reindeer', 'g', 2, 90, 320, 'g', 'sk', 80, 75, [.08, .48, .09], '', 'None of them can fly. We checked.'],
    ['wolpertinger', 'Wolpertinger', 'u', 1, 30, 135, 'g', 'sk', 310, 125, [.13, .33, .12], 'fae', "Bavaria's finest: hare, antlers, wings and a squirrel's tail. The Jackalope's fancy cousin."],
    ['troll', 'Mountain Troll', 'r', 4, 1200, 440, 'g', 'ag', 2700, 45, [.16, .24, .11], 'roar', 'Slow, stony and strong enough to throw your sled.'],
    ['krampus', 'Krampus', 'r', 4, 1000, 390, 'g', 'ag', 3100, 80, [.26, .19, .1], 'growl', "He knows if you've been bad. Carries the chains to prove it."],
    ['wendigo', 'Wendigo', 'r', 4, 950, 430, 'g', 'ag', 3300, 95, [.15, .31, .09], 'wail', 'Hunger given antlers. Do not let it get close.'],
    ['yeti', 'Yeti', 'l', 4, 1900, 470, 'g', 'ag', 11000, 60, [.16, .12, .09], 'roar', "The abominable one. Bigfoot's cousin, dressed for the weather."],
    ['frostwyrm', 'Frost Wyrm', 'l', 5, 2600, 560, 'g', 'ag', 14000, 55, [.1, .37, .08], 'roar', 'A dragon of living ice whose breath freezes rivers mid-wave.', { glow: '#aef' }],
    ['fenrir', 'Fenrir', 'x', 5, 4500, 560, 'g', 'ag', 70000, 85, [.1, .36, .11], 'howl', 'The wolf fated to swallow the sun. Only the thread Gleipnir has ever held him.', { req: 'r_gleipnir' }]
  ];
  Z.coast = [
    ['gull', 'Herring Gull', 'g', 1, 8, 130, 'f', 'sk', 15, 150, [.06, .75, .07], '', 'Will steal your sandwich. That is the whole legend.'],
    ['crab', 'King Crab', 'g', 1, 15, 110, 'g', 'ca', 20, 40, [.5, .5, .2], '', 'Walks sideways, tastes wonderful.'],
    ['sealion', 'Sea Lion', 'g', 2, 100, 280, 'g', 'ca', 85, 30, [.1, .12, .1], '', 'Barks at monsters. Braver than it looks.'],
    ['kappa', 'Kappa', 'u', 2, 190, 210, 'g', 'ag', 520, 80, [.26, .16, .12], 'growl', 'A river imp with a bowl of water on its head. Loves cucumbers; hates rudeness.', { sea: 1 }],
    ['mermaid', 'Mermaid', 'r', 3, 350, 330, 's', 'sk', 2500, 60, [.15, .15, .08], 'splash', 'Sailors swear by them. Sailors also drink a great deal.', { sea: 1 }],
    ['hippocampus', 'Hippocampus', 'r', 4, 800, 370, 's', 'sk', 2900, 75, [.1, .2, .09], 'whinny', "Poseidon's own carriage horse—front half stallion, back half tide.", { sea: 1 }],
    ['seaserpent', 'Sea Serpent', 'l', 5, 2800, 520, 's', 'ag', 13000, 40, [.1, .25, .1], 'roar', "Every old map warned 'here be monsters'. This is the monster.", { sea: 1 }],
    ['kraken', 'The Kraken', 'x', 5, 6000, 620, 's', 'ag', 80000, 18, [.5, .45, .14], 'roar', 'Ship-breaker of the deep. Only one exists, and it answers only to the Conch.', { req: 'r_conch', sea: 1 }]
  ];
  Z.ember = [
    ['vulture', 'Turkey Vulture', 'g', 1, 15, 210, 'f', 'sk', 30, 110, [.2, .5, .07], '', 'Waiting to see how your hunt turns out.'],
    ['monitor', 'Monitor Lizard', 'g', 2, 90, 270, 'g', 'ca', 80, 50, [.05, .35, .07], '', 'The closest thing to a dragon that science will admit to.'],
    ['ram', 'Bighorn Ram', 'g', 2, 90, 240, 'g', 'ag', 85, 90, [.07, .27, .1], '', 'Head-butts first, asks questions never.'],
    ['imp', 'Imp', 'u', 2, 120, 150, 'f', 'sk', 560, 150, [.19, .32, .1], 'fae', 'A pocket-sized devil with a pitchfork and no supervision.'],
    ['gargoyle', 'Gargoyle', 'u', 4, 700, 310, 'f', 'ag', 720, 100, [.09, .44, .09], 'screech', 'Living stone. Small calibres just chip the paint.'],
    ['salamander', 'Fire Salamander', 'r', 4, 650, 290, 'g', 'ca', 3100, 55, [.07, .45, .08], 'growl', 'Born in the forge-heart of the volcano. Its skin is still molten.', { glow: '#f83' }],
    ['hellhound', 'Hellhound', 'r', 5, 1300, 350, 'g', 'ag', 3700, 130, [.12, .27, .1], 'howl', 'Black dog of the brimstone road. Its tracks smoulder.'],
    ['wyvern', 'Wyvern', 'r', 5, 1500, 480, 'f', 'ag', 4300, 160, [.1, .49, .07], 'screech', "Two legs, two wings, one barbed tail. A dragon's meaner little cousin."],
    ['cerberus', 'Cerberus', 'l', 5, 3200, 480, 'g', 'ag', 15000, 90, [.12, .36, .11], 'roar', 'Three heads, one job: nothing leaves the underworld.'],
    ['dragon', 'Red Dragon', 'l', 6, 6000, 640, 'g', 'ag', 20000, 60, [.1, .4, .09], 'roar', 'The apex of every bestiary. Without a dragon-scale mantle, you are kindling.', { req: 'r_mantle', glow: '#f52' }],
    ['typhon', 'Typhon, Father of Monsters', 'x', 6, 12000, 680, 'g', 'ag', 100000, 35, [.22, .23, .08], 'roar', 'Zeus needed a whole mountain to hold him down. You brought a harpoon.', { req: 'r_mantle' }]
  ];

  D.C = {}; D.CL = [];
  D.ZONES.forEach(z => {
    z.list = [];
    Z[z.id].forEach(a => {
      const c = { id: a[0], name: a[1], rar: a[2], tier: a[3], hp: a[4], sz: a[5] * D.SIZE_MULT, mv: a[6], beh: a[7],
        gold: a[8], spd: a[9], hd: a[10], snd: a[11], lore: a[12], zone: z.id };
      Object.assign(c, a[13] || {});
      D.C[c.id] = c; D.CL.push(c); z.list.push(c);
      if (c.rar === 'x') z.unique = c;
    });
  });
  D.MYTHIC_TOTAL = D.CL.filter(c => c.rar !== 'g').length;
  D.GAME_TOTAL = D.CL.filter(c => c.rar === 'g').length;
  D.UNIQUE_TOTAL = D.CL.filter(c => c.rar === 'x').length;

  /* ---------- armoury ---------- */
  D.WEAPONS = [
    { id: '22', name: 'Old Faithful .22', tier: 1, dmg: 40, mag: 5, reload: 1.5, cyc: 0.5, noise: 0.45, zoom: 1.9, cost: 0, snd: 'shot_22', kick: 6,
      desc: "Grandpa's squirrel rifle. Quiet, honest, and hopelessly outmatched by anything with horns." },
    { id: '308', name: 'Ridgeline .308', tier: 2, dmg: 95, mag: 4, reload: 1.9, cyc: 0.75, noise: 0.9, zoom: 2.5, cost: 1500, snd: 'shot_308', kick: 12,
      desc: 'A proper bolt-action with long-range glass. Stops cryptids up to Bigfoot-sized.' },
    { id: 'crossbow', name: 'Silverthorn Crossbow', tier: 3, dmg: 170, mag: 1, reload: 1.25, cyc: 0.15, noise: 0.08, zoom: 2.2, cost: 6500, snd: 'shot_crossbow', kick: 4, silver: 1,
      desc: 'Hawthorn stock, silver-tipped bolts. Nearly silent, and the only thing a werewolf truly fears.' },
    { id: 'nitro', name: 'Thunderclap .600 Nitro', tier: 4, dmg: 420, mag: 2, reload: 2.4, cyc: 0.4, noise: 1.5, zoom: 2.1, cost: 16000, snd: 'shot_nitro', kick: 26,
      desc: 'A double-barrelled Victorian cannon. Two shots, each one an argument-ender. Scares everything for a mile.' },
    { id: 'lance', name: 'Aether Lance', tier: 5, dmg: 600, mag: 3, reload: 2.0, cyc: 0.65, noise: 0.55, zoom: 3.1, cost: 42000, snd: 'shot_lance', kick: 8, arcane: 1,
      desc: 'A crystal-cored arcane rifle. Its bolts of bound lightning strike spirits as easily as flesh.' },
    { id: 'ballista', name: 'Dragonbane Ballista', tier: 6, dmg: 1800, mag: 1, reload: 2.6, cyc: 0.3, noise: 1.0, zoom: 2.6, cost: 95000, snd: 'shot_ballista', kick: 30,
      desc: 'A shoulder-fired harpoon launcher forged for one purpose. Pierces dragon-scale and titan hide.' }
  ];
  D.W = {}; D.WEAPONS.forEach(w => (D.W[w.id] = w));

  D.GEAR = [
    { id: 'g_sticks', name: 'Hickory Shooting Sticks', cost: 800, desc: 'Steadies your aim: scope sway cut in half.' },
    { id: 'g_satchel', name: 'Field Satchel', cost: 1500, desc: 'Pack a lunch and stay out longer: +30 seconds every hunt.' },
    { id: 'g_boots', name: 'Trailmaster Boots', cost: 3000, desc: 'Cover more ground: more creatures cross your path each hunt.' },
    { id: 'g_ghillie', name: 'Scent-Mask Ghillie', cost: 5500, desc: 'Creatures are far slower to spook at the sound of your shots.' },
    { id: 'g_optic', name: 'High-Power Optic', cost: 9000, desc: '+25% scope magnification on every weapon, and rare creatures shimmer in your scope.' },
    { id: 'g_calls', name: 'Bestiary Calls', cost: 14000, desc: 'Press Q to call a mythical creature into the open (25 s cooldown).' }
  ];
  D.G = {}; D.GEAR.forEach(g => (D.G[g.id] = g));

  D.RELICS = [
    { id: 'r_foot', name: 'Lucky Jackalope Foot', zone: 'pines', desc: 'Rare, legendary and one-of-a-kind creatures appear more often.' },
    { id: 'r_monocle', name: 'Fae-Sight Monocle', zone: 'fae', desc: 'Spirits become solid to your eyes—and to your bullets. Needed for wisps and banshees.' },
    { id: 'r_moonsilver', name: 'Moonsilver Ingot', zone: 'bayou', desc: 'Every round is cast with silver. Were-beasts can no longer shrug off your shots.' },
    { id: 'r_lyre', name: "Orpheus' Lyre", zone: 'mesa', desc: 'Its music soothes wild things: fleeing creatures run slower, charging ones hesitate.' },
    { id: 'r_mirror', name: "Perseus' Mirrored Shield", zone: 'olympus', desc: 'Lets you sight a Gorgon without turning to stone. Medusa will not show herself without it.' },
    { id: 'r_conch', name: "Triton's Conch", zone: 'loch', desc: 'Its call summons the great beasts of the deep. Required for Nessie and the Kraken.' },
    { id: 'r_gleipnir', name: 'Gleipnir Thread', zone: 'frost', desc: 'The unbreakable ribbon that bound the great wolf. Fenrir can be faced at last.' },
    { id: 'r_trident', name: "Poseidon's Trident Tip", zone: 'coast', desc: 'Double damage against every creature of the sea.' },
    { id: 'r_mantle', name: 'Dragon-Scale Mantle', zone: 'ember', desc: 'Proof against dragonfire. Without it the Red Dragon and Typhon cannot be hunted.' }
  ];
  D.R = {}; D.RELICS.forEach(r => (D.R[r.id] = r));
})();
