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
      yFar: 0.565, yNear: 0.80, sFar: 0.30, fgTop: 0.80, sky: [0.07, 0.36], fx: 'pollen',
      desc: 'Mist, moss and blurry photographs. Every great hunter starts here, chasing rabbits and rumours.' },
    { id: 'fae', n: 2, name: 'Fae Hollow', sub: 'The enchanted greenwood', pin: [0.325, 0.365], need: 100, fee: 300,
      yFar: 0.575, yNear: 0.82, sFar: 0.30, fgTop: 0.84, sky: [0.08, 0.34], fx: 'fireflies',
      desc: 'Ancient oaks, golden light, and little folk who would rather not be mounted on your wall.' },
    { id: 'bayou', n: 3, name: 'Blackmire Bayou', sub: 'Swamp of a thousand eyes', pin: [0.15, 0.665], need: 400, fee: 1500,
      yFar: 0.655, yNear: 0.775, sFar: 0.46, fgTop: 0.83, sky: [0.07, 0.34], fx: 'swamp',
      desc: 'Cypress knees, hanging moss and things that go splash in the dark. Bring something heavier.' },
    { id: 'mesa', n: 4, name: 'Thunder Mesa', sub: 'Red-rock storm country', pin: [0.39, 0.755], need: 1000, fee: 4000,
      yFar: 0.545, yNear: 0.80, sFar: 0.26, fgTop: 0.83, sky: [0.08, 0.38], fx: 'dust',
      desc: 'Lightning walks the canyon rim and the old desert legends come out to watch.' },
    { id: 'olympus', n: 5, name: 'Olympus Vale', sub: 'Meadow of the old gods', pin: [0.575, 0.41], need: 2000, fee: 8000,
      yFar: 0.565, yNear: 0.82, sFar: 0.28, fgTop: 0.86, sky: [0.07, 0.36], fx: 'petals',
      desc: 'Beneath the ruined temple the creatures of myth still graze, gallop and occasionally throw boulders.' },
    { id: 'loch', n: 6, name: 'Loch Mistmoor', sub: 'Highland water and heather', pin: [0.52, 0.255], need: 3500, fee: 14000,
      yFar: 0.60, yNear: 0.79, sFar: 0.44, fgTop: 0.84, sky: [0.05, 0.30], water: [0.445, 0.535], fx: 'rain',
      desc: 'A cold grey loch, a ruined keep, and a shape in the water that every photograph just misses.' },
    { id: 'frost', n: 7, name: 'Frostfang Peaks', sub: 'Roof of the frozen world', pin: [0.47, 0.085], need: 5500, fee: 22000,
      yFar: 0.585, yNear: 0.80, sFar: 0.28, fgTop: 0.84, sky: [0.06, 0.34], fx: 'snow',
      desc: 'Aurora overhead, ice underfoot, and footprints far too large to belong to anything polite.' },
    { id: 'coast', n: 8, name: 'Siren Coast', sub: 'Where the maps say "monsters"', pin: [0.855, 0.43], need: 8000, fee: 32000,
      yFar: 0.53, yNear: 0.80, sFar: 0.36, fgTop: 0.84, sky: [0.05, 0.28], water: [0.40, 0.47], fx: 'spray',
      desc: 'Shipwrecks, sea stacks and songs on the wind. Something very large is moving beyond the surf.' },
    { id: 'ember', n: 9, name: 'Ember Caldera', sub: 'The mouth of the underworld', pin: [0.82, 0.665], need: 11500, fee: 48000,
      yFar: 0.55, yNear: 0.82, sFar: 0.26, fgTop: 0.88, sky: [0.06, 0.36], fx: 'embers',
      desc: 'Rivers of fire and a sky like a furnace door. This is where the greatest monsters of all were born.' }
  ];

  /* ---------- bestiary ----------
     [id, name, rarity, level 1-10, hp, size, move, behaviour, gold, speed, [headX,headY,headR], sound, lore, extra]
     move: g ground · f flyer · h hover · s swimmer · p plant     behaviour: sk skittish · ca calm · ag aggressive */
  const Z = {};
  Z.pines = [
    ['deer', 'White-tailed Deer', 'g', 1, 40, 300, 'g', 'sk', 60, 70, [.11, .23, .09], '', 'Perfectly ordinary. Pays the bills, impresses nobody at the Lodge.'],
    ['turkey', 'Wild Turkey', 'g', 1, 20, 170, 'g', 'sk', 30, 55, [.1, .2, .09], '', 'Loud, proud and entirely real.'],
    ['rabbit', 'Cottontail Rabbit', 'g', 1, 10, 100, 'g', 'sk', 20, 120, [.13, .33, .12], '', 'Check twice for antlers before you brag about it.'],
    ['snipe', 'The Snipe', 'u', 1, 10, 90, 'g', 'sk', 160, 110, [.46, .2, .11], '', 'Generations of campers were sent to hunt it with a pillowcase and a flashlight. Turns out it was real the whole time.'],
    ['jackalope', 'Jackalope', 'u', 2, 30, 130, 'g', 'sk', 260, 135, [.13, .42, .11], '', 'Half jackrabbit, half antelope, all attitude. Said to sing along with cowboys around the campfire.'],
    ['gremlin', 'Gremlin', 'u', 1, 110, 190, 'g', 'ag', 340, 85, [.3, .22, .14], 'growl', 'Blamed for every mechanical failure since 1923. This one still has the wrench.'],
    ['hodag', 'Hodag', 'r', 3, 220, 290, 'g', 'ag', 950, 70, [.12, .45, .12], 'growl', "Wisconsin's most ferocious export: horns, spines and a grin full of bad intentions."],
    ['bigfoot', 'Bigfoot', 'l', 3, 300, 400, 'g', 'ca', 5200, 62, [.27, .1, .09], 'growl', 'Eight feet of blurry photograph. Walks like he has somewhere better to be.'],
    ['mothman', 'The Mothman', 'x', 4, 420, 380, 'f', 'ca', 8000, 95, [.18, .47, .09], 'screech', 'Red eyes over Point Pleasant. There is only one, and it is said to appear just before disaster strikes.']
  ];
  Z.fae = [
    ['fox', 'Red Fox', 'g', 1, 30, 190, 'g', 'sk', 45, 95, [.09, .32, .1], '', 'Clever, quick and common as clover.'],
    ['owl', 'Barn Owl', 'g', 1, 15, 170, 'f', 'sk', 40, 120, [.14, .63, .11], '', 'Silent wings, heart-shaped face, no magical properties whatsoever.'],
    ['badger', 'Badger', 'g', 2, 40, 170, 'g', 'ca', 50, 50, [.09, .48, .1], '', 'Grumpy, stripy and thoroughly mundane.'],
    ['sprite', 'Wood Sprite', 'u', 2, 15, 100, 'h', 'sk', 210, 120, [.2, .2, .11], 'fae', "A flicker of iridescent wings. Blink and you'll swear it was a dragonfly."],
    ['gnome', 'Garden Gnome', 'u', 2, 40, 150, 'g', 'sk', 230, 60, [.36, .4, .13], '', 'Not the ceramic kind. Keeps a lantern lit for travellers and a grudge for hunters.'],
    ['leprechaun', 'Leprechaun', 'r', 3, 100, 160, 'g', 'sk', 1500, 125, [.36, .2, .13], 'fae', 'Never lets go of the pot. Bag him and the gold is yours.'],
    ['elf', 'Wood Elf', 'r', 3, 150, 300, 'g', 'sk', 1000, 90, [.22, .1, .085], '', 'Older than the oaks and twice as quiet. Hears your safety click from a mile away.'],
    ['unicorn', 'Unicorn', 'l', 4, 380, 360, 'g', 'sk', 7000, 85, [.1, .22, .1], 'whinny', 'Purity on four hooves. It only shows itself where the light falls gold.'],
    ['questing', 'The Questing Beast', 'x', 5, 800, 370, 'g', 'ca', 9500, 80, [.08, .18, .09], 'howl', "Serpent's head, leopard's body, lion's haunches. King Pellinore chased it his whole life. One beast, one chance."]
  ];
  Z.bayou = [
    ['gator', 'American Alligator', 'g', 3, 110, 360, 'g', 'ca', 110, 40, [.08, .42, .08], '', 'A dinosaur that never got the memo. Real, and really bitey.'],
    ['heron', 'Great Blue Heron', 'g', 1, 15, 250, 'g', 'sk', 40, 45, [.25, .08, .07], '', 'Stands very still. Judges you silently.'],
    ['bullfrog', 'Bullfrog', 'g', 1, 8, 85, 'g', 'sk', 15, 90, [.14, .35, .13], '', 'The loudest thing in the swamp that is not a monster.'],
    ['wisp', "Will-o'-the-Wisp", 'u', 3, 60, 120, 'h', 'sk', 320, 70, [.4, .5, .26], 'fae', 'A lantern with no hand to hold it. Ordinary bullets pass straight through.', { spirit: 1, glow: '#7ff' }],
    ['maneater', 'Man-Eating Plant', 'u', 3, 250, 330, 'p', 'ca', 460, 0, [.3, .22, .2], 'growl', 'It does not chase. It waits. Mind where you step.'],
    ['chupacabra', 'Chupacabra', 'r', 4, 200, 260, 'g', 'ag', 1150, 110, [.1, .42, .12], 'growl', 'The goat-sucker. Leathery, spined and very fast when it smells livestock.'],
    ['rougarou', 'Rougarou', 'r', 4, 380, 360, 'g', 'ag', 1600, 85, [.13, .2, .1], 'howl', "The bayou's own werewolf, draped in Spanish moss. Shrugs off anything that isn't silver.", { were: 1 }],
    ['hydra', 'Lernaean Hydra', 'l', 5, 1300, 470, 'g', 'ag', 9000, 45, [.2, .2, .15], 'roar', 'Cut off one head and two grow back, so aim for the heart.'],
    ['jerseydevil', 'The Jersey Devil', 'x', 6, 900, 400, 'f', 'ag', 11000, 110, [.07, .42, .08], 'screech', "Mother Leeds' thirteenth child, on the wing since 1735. There has only ever been one."]
  ];
  Z.mesa = [
    ['coyote', 'Coyote', 'g', 2, 40, 210, 'g', 'sk', 50, 100, [.1, .3, .12], '', 'Sings at the moon, steals your lunch.'],
    ['roadrunner', 'Greater Roadrunner', 'g', 2, 12, 130, 'g', 'sk', 35, 230, [.1, .2, .09], '', 'Fast. Annoyingly fast.'],
    ['rattlesnake', 'Diamondback Rattlesnake', 'g', 2, 15, 140, 'g', 'ca', 30, 25, [.15, .14, .08], '', "Gives fair warning, which is more than most things out here."],
    ['cactuscat', 'Cactus Cat', 'u', 3, 120, 190, 'g', 'sk', 290, 105, [.09, .52, .11], 'growl', 'A bobcat upholstered in thorns. Gets rowdy on fermented cactus sap.'],
    ['cockatrice', 'Cockatrice', 'u', 4, 160, 250, 'g', 'ag', 430, 75, [.11, .17, .09], 'screech', "Hatched from a rooster's egg under a toad. The stare is the dangerous end."],
    ['basilisk', 'Basilisk', 'r', 5, 420, 330, 'g', 'ag', 1450, 45, [.2, .26, .12], 'growl', 'King of serpents. Wears its crown and kills with a glance.'],
    ['thunderbird', 'Thunderbird', 'r', 5, 480, 460, 'f', 'ca', 1900, 150, [.15, .45, .08], 'screech', 'Storms ride on its wings and lightning lives in its feathers.', { glow: '#6af' }],
    ['manticore', 'Manticore', 'r', 6, 900, 400, 'g', 'ag', 2300, 85, [.15, .56, .13], 'roar', "Lion's body, dragon's wings, scorpion's tail and a very poor temper."],
    ['sphinx', 'Sphinx', 'l', 6, 1200, 420, 'g', 'ca', 8200, 55, [.11, .19, .09], 'growl', 'Asks a riddle before she eats you. Hunters rarely know the answer.'],
    ['phoenix', 'The Phoenix', 'x', 7, 1600, 460, 'f', 'ca', 13500, 130, [.09, .42, .07], 'screech', "There is only ever one. It burns, it rises, and tonight it is in your sights.", { glow: '#fa3' }]
  ];
  Z.olympus = [
    ['boar', 'Wild Boar', 'g', 3, 110, 220, 'g', 'ag', 90, 95, [.1, .5, .14], '', 'Four hundred pounds of bad attitude and bacon.'],
    ['ibex', 'Alpine Ibex', 'g', 3, 60, 250, 'g', 'sk', 70, 80, [.1, .3, .09], '', 'Magnificent horns. Still just a goat.'],
    ['peacock', 'Peafowl', 'g', 2, 15, 200, 'g', 'sk', 40, 50, [.07, .15, .06], '', 'Looks mythical. Is not.'],
    ['satyr', 'Satyr', 'u', 4, 150, 300, 'g', 'sk', 360, 95, [.42, .09, .1], 'fae', 'Plays the pipes, drinks the wine, and runs when the music stops.'],
    ['harpy', 'Harpy', 'u', 4, 170, 310, 'f', 'ag', 460, 150, [.15, .5, .09], 'screech', "Snatcher of suppers. You'll smell her before you see her."],
    ['centaur', 'Centaur', 'r', 5, 480, 400, 'g', 'ag', 1700, 120, [.26, .1, .08], 'whinny', 'Half horse, half man, armed and not at all pleased to see you.'],
    ['minotaur', 'Minotaur', 'r', 6, 1000, 410, 'g', 'ag', 2500, 80, [.46, .1, .1], 'roar', 'Out of the labyrinth and in no mood for string.'],
    ['griffin', 'Griffin', 'r', 6, 900, 420, 'g', 'ca', 2700, 70, [.12, .3, .1], 'screech', 'Eagle in front, lion behind, guardian of gold throughout.'],
    ['pegasus', 'Pegasus', 'l', 6, 600, 430, 'f', 'sk', 8600, 150, [.08, .43, .08], 'whinny', 'Born of sea foam and thunder. Only the patient ever see it.'],
    ['cyclops', 'Cyclops', 'l', 7, 1800, 520, 'g', 'ag', 9600, 50, [.26, .1, .085], 'roar', 'One eye, one club, one very large problem.'],
    ['medusa', 'Medusa', 'x', 8, 1500, 340, 'g', 'ca', 15000, 45, [.14, .21, .1], 'wail', "The last Gorgon. Never meet her gaze—sight her only through Perseus' mirror."]
  ];
  Z.loch = [
    ['stag', 'Red Deer Stag', 'g', 4, 90, 330, 'g', 'sk', 100, 80, [.07, .23, .09], '', 'Monarch of the glen. Lovely antlers, zero magic.'],
    ['grouse', 'Red Grouse', 'g', 3, 10, 150, 'f', 'sk', 30, 170, [.1, .5, .09], '', 'Explodes out of the heather when you least expect it.'],
    ['otter', 'River Otter', 'g', 3, 20, 170, 'g', 'sk', 35, 85, [.07, .38, .09], '', 'Too charming to be a monster.'],
    ['haggis', 'Wild Haggis', 'u', 4, 30, 125, 'g', 'sk', 270, 100, [.12, .6, .15], '', 'Legs shorter on one side for running round hills. Only ever goes clockwise.'],
    ['redcap', 'Redcap', 'u', 5, 180, 200, 'g', 'ag', 490, 90, [.38, .28, .11], 'growl', 'A goblin of ruined castles who dyes his cap in… best not to ask.'],
    ['kelpie', 'Kelpie', 'r', 6, 450, 350, 'g', 'sk', 1750, 115, [.1, .15, .1], 'whinny', 'A black water-horse with weeds in its mane. Never accept the ride.'],
    ['werewolf', 'Werewolf', 'r', 6, 520, 370, 'g', 'ag', 2100, 100, [.13, .17, .1], 'howl', 'Moor-stalker. Lead only makes it angry; silver makes it stay down.', { were: 1 }],
    ['banshee', 'Banshee', 'r', 6, 350, 350, 'h', 'ca', 2300, 60, [.23, .14, .09], 'wail', 'If you hear her wail, someone is about to have a very bad day. Untouchable without fae-sight.', { spirit: 1, glow: '#cfe' }],
    ['dullahan', 'Dullahan', 'l', 7, 1500, 460, 'g', 'ag', 10000, 130, [.19, .09, .07], 'whinny', 'The headless horseman of the old roads. Carries his head and a grudge.'],
    ['nessie', 'Nessie, the Loch Ness Monster', 'x', 8, 3000, 560, 's', 'ca', 17500, 26, [.08, .08, .09], 'splash', 'One grainy photograph in 1934 and nothing since. She surfaces when she pleases, and she is in no hurry.', { sea: 1 }]
  ];
  Z.frost = [
    ['snowhare', 'Snowshoe Hare', 'g', 4, 10, 110, 'g', 'sk', 25, 130, [.14, .36, .12], '', 'White on white. Good practice for your eyes.'],
    ['arcticwolf', 'Arctic Wolf', 'g', 5, 80, 250, 'g', 'ag', 90, 105, [.08, .3, .11], 'howl', 'A real wolf. The unreal one is much, much bigger.'],
    ['reindeer', 'Reindeer', 'g', 4, 90, 320, 'g', 'sk', 80, 75, [.08, .48, .09], '', 'None of them can fly. We checked.'],
    ['wolpertinger', 'Wolpertinger', 'u', 5, 30, 135, 'g', 'sk', 310, 125, [.13, .33, .12], 'fae', "Bavaria's finest: hare, antlers, wings and a squirrel's tail. The Jackalope's fancy cousin."],
    ['troll', 'Mountain Troll', 'r', 7, 1200, 440, 'g', 'ag', 2700, 45, [.16, .24, .11], 'roar', 'Slow, stony and strong enough to throw your sled.'],
    ['krampus', 'Krampus', 'r', 7, 1000, 390, 'g', 'ag', 3100, 80, [.26, .19, .1], 'growl', "He knows if you've been bad. Carries the chains to prove it."],
    ['wendigo', 'Wendigo', 'r', 7, 950, 430, 'g', 'ag', 3300, 95, [.15, .31, .09], 'wail', 'Hunger given antlers. Do not let it get close.'],
    ['yeti', 'Yeti', 'l', 8, 1900, 470, 'g', 'ag', 11000, 60, [.16, .12, .09], 'roar', "The abominable one. Bigfoot's cousin, dressed for the weather."],
    ['frostwyrm', 'Frost Wyrm', 'l', 8, 2600, 560, 'g', 'ag', 14000, 55, [.1, .37, .08], 'roar', 'A dragon of living ice whose breath freezes rivers mid-wave.', { glow: '#aef' }],
    ['fenrir', 'Fenrir', 'x', 9, 4500, 560, 'g', 'ag', 20000, 85, [.1, .36, .11], 'howl', 'The wolf fated to swallow the sun. Only the thread Gleipnir has ever held him.']
  ];
  Z.coast = [
    ['gull', 'Herring Gull', 'g', 4, 8, 130, 'f', 'sk', 15, 150, [.06, .75, .07], '', 'Will steal your sandwich. That is the whole legend.'],
    ['crab', 'King Crab', 'g', 5, 15, 110, 'g', 'ca', 20, 40, [.5, .5, .2], '', 'Walks sideways, tastes wonderful.'],
    ['sealion', 'Sea Lion', 'g', 5, 100, 280, 'g', 'ca', 85, 30, [.1, .12, .1], '', 'Barks at monsters. Braver than it looks.'],
    ['kappa', 'Kappa', 'u', 6, 190, 210, 'g', 'ag', 520, 80, [.26, .16, .12], 'growl', 'A river imp with a bowl of water on its head. Loves cucumbers; hates rudeness.', { sea: 1 }],
    ['mermaid', 'Mermaid', 'r', 7, 350, 330, 's', 'sk', 2500, 60, [.15, .15, .08], 'splash', 'Sailors swear by them. Sailors also drink a great deal.', { sea: 1 }],
    ['hippocampus', 'Hippocampus', 'r', 7, 800, 370, 's', 'sk', 2900, 75, [.1, .2, .09], 'whinny', "Poseidon's own carriage horse—front half stallion, back half tide.", { sea: 1 }],
    ['seaserpent', 'Sea Serpent', 'l', 8, 2800, 520, 's', 'ag', 13000, 40, [.1, .25, .1], 'roar', "Every old map warned 'here be monsters'. This is the monster.", { sea: 1 }],
    ['kraken', 'The Kraken', 'x', 9, 6000, 620, 's', 'ag', 23000, 18, [.5, .45, .14], 'roar', 'Ship-breaker of the deep. Only one exists, and it rises only to drag something down.', { sea: 1 }]
  ];
  Z.ember = [
    ['vulture', 'Turkey Vulture', 'g', 5, 15, 210, 'f', 'sk', 30, 110, [.2, .5, .07], '', 'Waiting to see how your hunt turns out.'],
    ['monitor', 'Monitor Lizard', 'g', 6, 90, 270, 'g', 'ca', 80, 50, [.05, .35, .07], '', 'The closest thing to a dragon that science will admit to.'],
    ['ram', 'Bighorn Ram', 'g', 6, 90, 240, 'g', 'ag', 85, 90, [.07, .27, .1], '', 'Head-butts first, asks questions never.'],
    ['imp', 'Imp', 'u', 7, 120, 150, 'f', 'sk', 560, 150, [.19, .32, .1], 'fae', 'A pocket-sized devil with a pitchfork and no supervision.'],
    ['gargoyle', 'Gargoyle', 'u', 8, 700, 310, 'f', 'ag', 720, 100, [.09, .44, .09], 'screech', 'Living stone. Small calibres just chip the paint.'],
    ['salamander', 'Fire Salamander', 'r', 8, 650, 290, 'g', 'ca', 3100, 55, [.07, .45, .08], 'growl', 'Born in the forge-heart of the volcano. Its skin is still molten.', { glow: '#f83' }],
    ['hellhound', 'Hellhound', 'r', 9, 1300, 350, 'g', 'ag', 3700, 130, [.12, .27, .1], 'howl', 'Black dog of the brimstone road. Its tracks smoulder.'],
    ['wyvern', 'Wyvern', 'r', 9, 1500, 480, 'f', 'ag', 4300, 160, [.1, .49, .07], 'screech', "Two legs, two wings, one barbed tail. A dragon's meaner little cousin."],
    ['cerberus', 'Cerberus', 'l', 9, 3200, 480, 'g', 'ag', 15000, 90, [.12, .36, .11], 'roar', 'Three heads, one job: nothing leaves the underworld.'],
    ['dragon', 'Red Dragon', 'l', 10, 6000, 640, 'g', 'ag', 20000, 60, [.1, .4, .09], 'roar', 'The apex of every bestiary. Without a dragon-scale mantle, you are kindling.', { glow: '#f52' }],
    ['typhon', 'Typhon, Father of Monsters', 'x', 10, 12000, 680, 'g', 'ag', 30000, 35, [.22, .23, .08], 'roar', 'Zeus needed a whole mountain to hold him down. You brought a harpoon.']
  ];

  D.C = {}; D.CL = [];
  D.ZONES.forEach(z => {
    z.list = [];
    Z[z.id].forEach(a => {
      const c = { id: a[0], name: a[1], rar: a[2], lv: a[3], hp: a[4], sz: a[5] * D.SIZE_MULT, mv: a[6], beh: a[7],
        gold: a[8], spd: a[9], hd: a[10], snd: a[11], lore: a[12], zone: z.id };
      Object.assign(c, a[13] || {});
      D.C[c.id] = c; D.CL.push(c); z.list.push(c);
      if (c.rar === 'x') z.unique = c;
    });
  });
  D.MYTHIC_TOTAL = D.CL.filter(c => c.rar !== 'g').length;
  D.GAME_TOTAL = D.CL.filter(c => c.rar === 'g').length;
  D.UNIQUE_TOTAL = D.CL.filter(c => c.rar === 'x').length;

  /* ---------- armoury: guns are bought with gold, then raised from their purchase level to 10 in the Workshop ---------- */
  D.WEAPONS = [
    { id: '22', name: 'Old Faithful .22', lv: 1, dmg: 40, mag: 5, reload: 1.5, cyc: 0.5, noise: 0.45, zoom: 1.9, cost: 0, snd: 'shot_22', kick: 6,
      desc: "Grandpa's squirrel rifle. Quiet and honest. Every legend starts somewhere, and a Workshop can make anything of it." },
    { id: '308', name: 'Ridgeline .308', lv: 2, dmg: 95, mag: 4, reload: 1.9, cyc: 0.75, noise: 0.9, zoom: 2.5, cost: 1500, snd: 'shot_308', kick: 12,
      desc: 'A proper bolt-action with long-range glass. Arrives at Level 2.' },
    { id: 'crossbow', name: 'Silverthorn Crossbow', lv: 3, dmg: 170, mag: 1, reload: 1.25, cyc: 0.15, noise: 0.08, zoom: 2.2, cost: 6500, snd: 'shot_crossbow', kick: 4, silver: 1,
      desc: 'Hawthorn stock, silver-tipped bolts. Nearly silent, and silver by nature: were-beasts fear it. Arrives at Level 3.' },
    { id: 'nitro', name: 'Thunderclap .600 Nitro', lv: 5, dmg: 420, mag: 2, reload: 2.4, cyc: 0.4, noise: 1.5, zoom: 2.1, cost: 16000, snd: 'shot_nitro', kick: 26,
      desc: 'A double-barrelled Victorian cannon. Two shots, each one an argument-ender. Arrives at Level 5.' },
    { id: 'lance', name: 'Aether Lance', lv: 6, dmg: 600, mag: 3, reload: 2.0, cyc: 0.65, noise: 0.55, zoom: 3.1, cost: 42000, snd: 'shot_lance', kick: 8, arcane: 1,
      desc: 'A crystal-cored arcane rifle. Its bolts strike spirits as easily as flesh. Arrives at Level 6.' },
    { id: 'ballista', name: 'Dragonbane Ballista', lv: 8, dmg: 1800, mag: 1, reload: 2.6, cyc: 0.3, noise: 1.0, zoom: 2.6, cost: 95000, snd: 'shot_ballista', kick: 30,
      desc: 'A shoulder-fired harpoon launcher forged for titans. Arrives at Level 8.' }
  ];
  D.W = {}; D.WEAPONS.forEach(w => (D.W[w.id] = w));
  D.MAXLV = 10;
  /* raising a gun one level costs bolts and electric parts; past 10, Mastercraft tuning goes on for ever */
  D.upCost = lv => lv < D.MAXLV ? { bolts: [0, 6, 10, 16, 24, 34, 46, 60, 76, 95][lv], parts: [0, 3, 5, 8, 12, 17, 23, 30, 38, 48][lv] }
    : { bolts: 110 + 30 * (lv - D.MAXLV), parts: 55 + 15 * (lv - D.MAXLV) };
  D.TRACKS = [
    { id: 'p', name: 'Power', desc: '+20% damage', col: '#ff8a5a' },
    { id: 'h', name: 'Handling', desc: 'Reloads and cycles 12% faster', col: '#7fd1ff' },
    { id: 's', name: 'Steadiness', desc: '15% less sway and recoil', col: '#9be38a' }
  ];

  /* ---------- relics: weapon modifications. Found, dropped, or paid for a wanted photograph. Stack as many as you like. ---------- */
  D.MODS = [
    { id: 'm_dmg', name: 'Hollow-Point Core', col: '#e2563b', short: '+50% damage',
      desc: 'Every round hits half as hard again.', each: '+50% damage each',
      ic: 'M9 22V11c0-4 3-8 3-8s3 4 3 8v11zM17.6 3h2v2.6h2.6v2h-2.6v2.6h-2v-2.6H15v-2h2.6z' },
    { id: 'm_flame', name: 'Flame Thrower Nozzle', col: '#ff7a1a', short: 'Hits set targets ablaze',
      desc: 'Whatever you hit catches fire and keeps burning for 4 seconds.', each: 'burns for 25% of the shot every second, per copy',
      ic: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-7 0 2 1 3 2 3 0-3-1-5 1-8z' },
    { id: 'm_magic', name: 'Magic Bullets', col: '#b36bff', short: 'Strike spirits',
      desc: 'Enchanted rounds harm spirits, and they seek the kill spot.', each: 'kill-spot ring 15% wider per copy',
      ic: 'M12 1.5l2.4 7.1 7.1 2.4-7.1 2.4L12 20.5l-2.4-7.1L2.5 11l7.1-2.4zM19 16l.9 2.6 2.6.9-2.6.9L19 23l-.9-2.6-2.6-.9 2.6-.9z' },
    { id: 'm_silver', name: 'Silver-Coated Barrel', col: '#cfd8e3', short: 'Harms were-beasts',
      desc: 'Every round leaves the barrel wearing silver. Were-beasts can no longer heal it off.', each: '+40% damage to were-beasts per copy',
      ic: 'M15 3a9 9 0 1 0 6 15 7 7 0 1 1-6-15z' },
    { id: 'm_nuke', name: 'Nuclear Reactor', col: '#7dff4a', short: '+150% damage',
      desc: 'A pocket reactor strapped under the barrel. Enormous power, louder shots, harder kick.', each: '+150% damage each',
      ic: 'M12 10.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6zM10.5 9.4 7 3.3A10 10 0 0 0 2 12h7a3 3 0 0 1 1.5-2.6zM13.5 9.4A3 3 0 0 1 15 12h7a10 10 0 0 0-5-8.7zM13.5 14.6 17 20.7a10 10 0 0 1-10 0l3.5-6.1a3 3 0 0 0 3 0z' },
    { id: 'm_plasma', name: 'Plasma Booster', col: '#3fe0ff', short: 'Rounds burn through cover',
      desc: 'Rounds wrapped in plasma pass straight through trees and rock.', each: '+30% damage each',
      ic: 'M12 9.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM2.5 12c0-2 4.3-3.6 9.5-3.6s9.5 1.6 9.5 3.6-4.3 3.6-9.5 3.6S2.5 14 2.5 12zm2 0c.4.9 3.6 1.8 7.5 1.8s7.1-.9 7.5-1.8c-.4-.9-3.6-1.8-7.5-1.8s-7.1.9-7.5 1.8z' },
    { id: 'm_clips', name: 'Extra Clips', col: '#d8b45a', short: 'Bigger magazine',
      desc: 'Taped double magazines.', each: '+100% magazine each (at least +2 rounds)',
      ic: 'M5 4h5l1 16H6zM13 4h5l1 16h-5z' },
    { id: 'm_belt', name: 'Belt Feed', col: '#b98a4a', short: 'More rounds, faster reloads',
      desc: 'A linked ammunition belt feeds the action.', each: '+4 rounds and much faster reloads each',
      ic: 'M4 9h4v9H4zM4 9l2-4 2 4zM10 9h4v9h-4zM10 9l2-4 2 4zM16 9h4v9h-4zM16 9l2-4 2 4zM2 15h20v1.8H2z' },
    { id: 'm_auto', name: 'Full-Auto Sear', col: '#ff4f6d', short: 'Hold to fire',
      desc: 'Hold the trigger and it keeps firing.', each: 'fires faster with every copy',
      ic: 'M3 10h9l3 2-3 2H3zM9 4h9l3 2-3 2H9zM9 16h9l3 2-3 2H9z' },
    { id: 'm_fireball', name: 'Fireball Bullets', col: '#ffb02e', short: 'Rounds explode',
      desc: 'Every impact bursts into a ball of fire that scorches everything nearby.', each: 'blast of 40% of the shot, wider, per copy',
      ic: 'M14 8a6 6 0 1 1-6 6 6 6 0 0 1 6-6zM2 2l8 5.5-2 1.3zM6.5 1l6 5-2.2.6zM1 7l7 2.8-1.2 1.6z' },
    { id: 'm_lightning', name: 'Lightning Stingers', col: '#ffe94a', short: 'Hits chain lightning',
      desc: 'Hits throw lightning at the creatures nearby.', each: 'one more creature struck per copy, at half damage',
      ic: 'M13 2 4 14h7l-1 8 9-12h-7z' },
    { id: 'm_frost', name: 'Frost Rounds', col: '#9fe4ff', short: 'Hits slow targets',
      desc: 'Hits freeze the target into slow motion for 6 seconds and stop a charge in its tracks.', each: 'slower with every copy',
      ic: 'M11 2h2v20h-2zM3.1 6.2l1-1.7L20.9 17.8l-1 1.7zM3.1 17.8 19.9 4.5l1 1.7L4.1 19.5zM8.5 3.5 12 6l3.5-2.5.9 1.4L12 8 7.6 4.9zM8.5 20.5 12 18l3.5 2.5.9-1.4L12 16l-4.4 3.1z' }
  ];
  D.M = {}; D.MODS.forEach(m => (D.M[m.id] = m));
  D.RES = {
    bolts: { name: 'Bolts', one: 'bolt', col: '#c9b48a', ic: 'M12 2l8.7 5v10L12 22l-8.7-5V7zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z' },
    parts: { name: 'Electric Parts', one: 'electric part', col: '#6fd6ff', ic: 'M7 7h10v10H7zM8.2 2h1.6v4H8.2zM11.2 2h1.6v4h-1.6zM14.2 2h1.6v4h-1.6zM8.2 18h1.6v4H8.2zM11.2 18h1.6v4h-1.6zM14.2 18h1.6v4h-1.6zM2 8.2h4v1.6H2zM2 11.2h4v1.6H2zM2 14.2h4v1.6H2zM18 8.2h4v1.6h-4zM18 11.2h4v1.6h-4zM18 14.2h4v1.6h-4z' }
  };
  /* each land: which two creatures carry salvage, and which relics turn up there */
  const LOOT = {
    pines: { bolts: 'deer', parts: 'gremlin', mods: ['m_dmg', 'm_clips'] },
    fae: { bolts: 'badger', parts: 'sprite', mods: ['m_magic', 'm_lightning'] },
    bayou: { bolts: 'gator', parts: 'wisp', mods: ['m_silver', 'm_flame', 'm_magic'] },
    mesa: { bolts: 'coyote', parts: 'thunderbird', mods: ['m_auto', 'm_fireball'] },
    olympus: { bolts: 'boar', parts: 'harpy', mods: ['m_lightning', 'm_belt', 'm_dmg'] },
    loch: { bolts: 'stag', parts: 'redcap', mods: ['m_frost', 'm_silver', 'm_magic'] },
    frost: { bolts: 'reindeer', parts: 'wolpertinger', mods: ['m_frost', 'm_plasma', 'm_auto'] },
    coast: { bolts: 'crab', parts: 'kappa', mods: ['m_belt', 'm_plasma', 'm_lightning'] },
    ember: { bolts: 'ram', parts: 'imp', mods: ['m_nuke', 'm_fireball', 'm_flame'] }
  };
  D.ZONES.forEach(z => {
    const L = LOOT[z.id]; z.mods = L.mods;
    D.C[L.bolts].drop = 'bolts'; D.C[L.parts].drop = 'parts';
  });
  D.modZones = id => D.ZONES.filter(z => z.mods.indexOf(id) >= 0);

  /* a gun as it stands after the Workshop: its level, the bonus picked at each level, Mastercraft tuning, and every relic fitted */
  D.wstats = function (w, s) {
    s = s || {}; const lv = s.lv || w.lv, tr = s.tr || {}, mods = s.mods || {}, m = id => mods[id] || 0;
    const steady = Math.pow(0.85, tr.s || 0), hand = Math.pow(0.88, tr.h || 0), auto = m('m_auto');
    let dmg = w.dmg * Math.pow(1.35, lv - w.lv) * Math.pow(1.2, tr.p || 0) * Math.pow(1.15, s.ot || 0);
    dmg *= 1 + 0.5 * m('m_dmg') + 1.5 * m('m_nuke') + 0.3 * m('m_plasma');
    let cyc = w.cyc * hand; if (auto) cyc = Math.max(0.045, Math.min(cyc, 0.15) / auto);
    return {
      id: w.id, name: w.name, snd: w.snd, zoom: w.zoom, base: w, lv, ot: s.ot || 0, mods,
      dmg, cyc, mag: w.mag + Math.max(2, w.mag) * m('m_clips') + 4 * m('m_belt'),
      reload: Math.max(0.3, w.reload * hand / (1 + 0.8 * m('m_belt'))),
      noise: w.noise * (1 + 0.3 * m('m_nuke')) + (auto ? 0.15 : 0),
      kick: w.kick * steady * (1 + 0.3 * m('m_nuke')) * (auto ? 0.35 : 1), sway: steady,
      silver: !!(w.silver || m('m_silver')), arcane: !!(w.arcane || m('m_magic')), pierce: m('m_plasma') > 0, auto: auto > 0,
      flame: m('m_flame'), boom: m('m_fireball'), arc: m('m_lightning'), frost: m('m_frost'),
      spotF: Math.min(2, 1 + 0.15 * m('m_magic')), wereF: 1 + 0.4 * m('m_silver'),
      nmods: Object.keys(mods).reduce((a, k) => a + mods[k], 0)
    };
  };
  D.modIcon = function (id, px, n) {             // a relic badge, drawn in SVG, with a count when given
    const m = D.M[id] || D.RES[id];
    return '<span class="mic" style="width:' + px + 'px;height:' + px + 'px;--c:' + m.col + '"><svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="' + m.ic + '"/></svg>' +
      (n != null ? '<b>' + n + '</b>' : '') + '</span>';
  };

  D.GEAR = [
    { id: 'g_sticks', name: 'Hickory Shooting Sticks', cost: 800, desc: 'Steadies your aim: scope sway cut in half.' },
    { id: 'g_satchel', name: 'Field Satchel', cost: 1500, desc: 'Pack a lunch and stay out longer: +30 seconds every hunt.' },
    { id: 'g_boots', name: 'Trailmaster Boots', cost: 3000, desc: 'Cover more ground: more creatures cross your path each hunt.' },
    { id: 'g_ghillie', name: 'Scent-Mask Ghillie', cost: 5500, desc: 'Creatures are far slower to spook at the sound of your shots.' },
    { id: 'g_optic', name: 'High-Power Optic', cost: 9000, desc: '+25% scope magnification on every weapon, and rare creatures shimmer in your scope.' },
    { id: 'g_calls', name: 'Bestiary Calls', cost: 14000, desc: 'Press Q to call a mythical creature into the open (25 s cooldown).' }
  ];
  D.G = {}; D.GEAR.forEach(g => (D.G[g.id] = g));
  /* relics from saves made before the Workshop turn into the nearest modification */
  D.OLD_RELIC = { r_foot: 'm_dmg', r_monocle: 'm_magic', r_moonsilver: 'm_silver', r_lyre: 'm_frost', r_mirror: 'm_dmg',
    r_conch: 'm_belt', r_gleipnir: 'm_frost', r_trident: 'm_plasma', r_mantle: 'm_flame' };
})();
