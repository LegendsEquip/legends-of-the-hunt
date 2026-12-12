/* LEGENDS OF THE HUNT — field manual: kill spots, hunting notes, and the sites where the pages are found */
(function () {
  'use strict';

  /* id: [kill spot, hunting note] */
  window.MAN = {
    // Whispering Pines
    deer: ['the brain, just below the ear', 'Skittish. Take the shot while it stands to graze. Once it runs you are leading a very small target.'],
    turkey: ['the head', 'A small, bobbing target. Wait for it to stop and stretch its neck.'],
    rabbit: ['the head', 'Fast and low, but it freezes between hops. That pause is your window.'],
    snipe: ['the eye', 'Tiny and quick. Use the scope and hold your breath; it stops to probe the ground.'],
    jackalope: ['the skull, below the antlers', 'Bolts at the first shot fired anywhere near it. Make your first round count.'],
    gremlin: ['right between the eyes, under the goggles', 'Aggressive. It charges when hit, which brings that big head straight to you.'],
    hodag: ['the brow, between the horns', 'Its hide turns a .22. Bring the Ridgeline and hit the skull before it reaches you.'],
    bigfoot: ['the temple', 'Calm and slow-walking, but the head is small on that frame. A body shot only sends him into the trees.'],
    mothman: ['between the red eyes', 'Glides high and unhurried. The eyes glow, so aim between them.'],
    // Fae Hollow
    fox: ['the head', 'Trots, stops, and looks back. Shoot on the look.'],
    owl: ['the face', 'A silent glider. Lead it by half a wing.'],
    badger: ['the white stripe between the eyes', 'Slow and low to the ground. An easy head if you are patient.'],
    sprite: ['the head, above the wings', 'Hovers, then darts. Wait for the hover.'],
    gnome: ['the face, under the brim of the hat', 'The hat is not the head. Aim lower than you think.'],
    leprechaun: ['the face, under the hat', 'He never drops the pot, so he runs slower than he would like. Still the fastest thing in the Hollow.'],
    elf: ['the temple, under the hood', 'Hears everything. A miss sends every elf in the wood running.'],
    unicorn: ['the forehead, at the base of the horn', 'It only shows where the light falls gold. Wound it and it is gone for good.'],
    questing: ['the serpent head', 'The leopard body shrugs off anything light. Bring Tier 3 and aim for the snake.'],
    // Blackmire Bayou
    gator: ['the skull plate, behind the eyes', 'The back is armoured. Only the head is soft enough for a clean kill.'],
    heron: ['the head', 'Stands dead still on a long neck. The head is small, so steady your breath.'],
    bullfrog: ['the head', 'It sits, then leaps. Shoot the sitter.'],
    wisp: ['the bright core', 'Ordinary rounds pass straight through. Carry the Fae-Sight Monocle or the Aether Lance, then hit the core.'],
    maneater: ['the root bulb, under the leaves', 'The jaws are bait. Shoot low, where the stalk meets the roots.'],
    chupacabra: ['the skull, behind the red eye', 'Fast and aggressive. It lowers its head when it charges.'],
    rougarou: ['the heart', 'Lead only makes it angry. Silver through the heart: crossbow bolts, or carry the Moonsilver Ingot.'],
    hydra: ['the heart, where the necks join', 'Do not waste rounds on the heads. Tier 4, centre of the chest.'],
    jerseydevil: ['the horned skull', 'It dives at you when wounded. Hit the head as it comes.'],
    // Thunder Mesa
    coyote: ['the head', 'Curious. It stops to look at where the noise came from.'],
    roadrunner: ['the head', 'The fastest thing on the mesa. Lead it by two body lengths or wait for it to stop.'],
    rattlesnake: ['the head', 'It barely moves, but the head is the size of a coin. Use the scope.'],
    cactuscat: ['the face', 'Spines turn light rounds from the body. The face is bare.'],
    cockatrice: ['the eye, under the comb', 'Charges when hit. Never let it get close enough to stare.'],
    basilisk: ['the crowned head', 'Slow and heavy. Tier 3, and put it through the crown before it looks your way.'],
    thunderbird: ['the head', 'Rides the storm front high and fast. Lead it and fire between wingbeats.'],
    manticore: ['the lion face', 'Tier 4 hide. It charges at the first sting, so stand your ground and take the face.'],
    sphinx: ['the brow, under the headdress', 'Calm until struck. You get one unhurried shot. Make it the head.'],
    phoenix: ['the head', 'It burns away any wound. Only a clean head shot ends it before it rises again.'],
    // Olympus Vale
    boar: ['the skull, between eye and ear', 'Charges anything that stings it. A head shot stops the charge cold.'],
    ibex: ['the head, below the horns', 'The horns will turn a bullet. Aim under them.'],
    peacock: ['the head', 'All tail, very little head. Scope in.'],
    satyr: ['the head', 'He bolts when the music stops. Shoot while he plays.'],
    harpy: ['the face', 'Swoops when provoked. The face is the only part not armoured in feathers.'],
    centaur: ['the man’s head', 'Two hearts, one head. He moves fast, so lead him.'],
    minotaur: ['the skull, between the horns', 'Tier 4. He lowers his head to charge, which is exactly what you want.'],
    griffin: ['the eagle head, behind the beak', 'Calm, proud and thick-hided. Tier 4.'],
    pegasus: ['the head', 'Flies high and spooks easily. You get one chance as it banks.'],
    cyclops: ['the single eye', 'Tier 4. Everything else on him is just meat; the eye is all that matters.'],
    medusa: ['the neck, below the serpents', 'Sight her only through the mirrored shield. Perseus took the head, and so should you.'],
    // Loch Mistmoor
    stag: ['the head, under the antlers', 'He lifts his head to roar. That is the shot.'],
    grouse: ['the head', 'Bursts out of the heather. Snap-shoot, or wait for the glide.'],
    otter: ['the head', 'Low and quick along the bank.'],
    haggis: ['the face', 'It only ever runs clockwise round the hill. The face is at the front, despite appearances.'],
    redcap: ['the face, under the cap', 'Charges with the pike. The cap is iron-hard; the face is not.'],
    kelpie: ['the head', 'Never accept the ride. Tier 3, and it bolts for the water when hurt.'],
    werewolf: ['the heart', 'Silver or nothing. A crossbow bolt through the chest, or carry the Moonsilver Ingot.'],
    banshee: ['the screaming face', 'A spirit: you need the Fae-Sight Monocle or the Aether Lance. Aim for the wail.'],
    dullahan: ['the head he carries', 'There is no head on his shoulders. It is in his raised hand. Shoot that.'],
    nessie: ['the head, at the top of the neck', 'She surfaces only for the Conch. The body stays under water; the small head is all you get.'],
    // Frostfang Peaks
    snowhare: ['the head', 'White on white. Look for the black ear tips.'],
    arcticwolf: ['the head', 'Charges in a straight line. Aim low on the skull.'],
    reindeer: ['the head, under the antlers', 'The antlers are far bigger than the head. Aim beneath them.'],
    wolpertinger: ['the head', 'Bounds like a hare. Shoot at the top of the hop.'],
    troll: ['the face, under the brow', 'Stone-thick hide, Tier 4. He is slow enough to let you pick your spot.'],
    krampus: ['the face, between the horns', 'Comes straight for anyone who has been bad. Tier 4, and aim above the tongue.'],
    wendigo: ['the bare skull', 'Do not let it close. The skull under the antlers is the only solid thing about it.'],
    yeti: ['the face', 'Tier 4. The face is the one dark patch in all that white fur. Easy to see, hard to hold.'],
    frostwyrm: ['the eye', 'Tier 5 ice scales. Its head hangs low as it walks. Put the bolt in the eye.'],
    fenrir: ['the eye', 'Only Gleipnir holds him. Tier 5, and he will come for you. Shoot the eye as he does.'],
    // Siren Coast
    gull: ['the head', 'Small, fast, and worth almost nothing. Good practice.'],
    crab: ['the shell, dead centre', 'A slow sidewinder. Hit the middle of the carapace.'],
    sealion: ['the head', 'It rears up to bark. Take it then.'],
    kappa: ['the water dish on its head', 'Spill the bowl and it is finished. Aim for the crown.'],
    mermaid: ['the head', 'She dives at the first shot. You get one.'],
    hippocampus: ['the horse head', 'Surfaces, rolls, and is gone. Tier 4.'],
    seaserpent: ['the head', 'Tier 5. Only the head and a few coils show. Ignore the coils.'],
    kraken: ['the great eye', 'Answers only to the Conch. Tier 5. The arms grow back; the eye does not.'],
    // Ember Caldera
    vulture: ['the bare red head', 'Circles slowly. Lead it a little.'],
    monitor: ['the head', 'Long, low and slow. The head is at the far end from the tail.'],
    ram: ['the face, below the curl of the horn', 'The horns will stop a round. Aim under them.'],
    imp: ['the face', 'Flits and jeers. Wait for it to hover.'],
    gargoyle: ['the snarl, between the horns', 'Living stone, Tier 4. Small calibres only chip it.'],
    salamander: ['the head', 'Tier 4. Slow and glowing: hard to miss, hard to pierce.'],
    hellhound: ['the burning eye', 'Tier 5, and it runs you down fast. Shoot the moment it turns toward you.'],
    wyvern: ['the head', 'Tier 5. It dives when struck, and the head leads the dive.'],
    cerberus: ['any of the three heads', 'Tier 5. Any head will do, but only a head.'],
    dragon: ['the bare patch over the heart', 'Needs the Dragon-Scale Mantle and the Ballista. One scale is missing low on the chest, behind the foreleg. It is the only way in.'],
    typhon: ['the molten heart', 'Needs the Mantle and the Ballista. The cracks in his chest glow brightest over the heart.']
  };

  /* kill spots that are not the head: [x, y, radius] on the creature portrait */
  window.MANZ = {
    hydra: [0.25, 0.68, 0.08], werewolf: [0.46, 0.33, 0.08], rougarou: [0.47, 0.40, 0.08], maneater: [0.50, 0.80, 0.09],
    dragon: [0.22, 0.57, 0.07], typhon: [0.39, 0.35, 0.07]
  };

  /* map sites: [name, x, y, kind, what you find there] — four per hunting ground, searched in order */
  window.SITES = {
    pines: [
      ["Trapper's Cabin", 0.072, 0.405, 'cabin', 'A one-room cabin with a cold stove. Forty years of game tallies are pencilled on the wall beside the door.'],
      ['Misty Falls', 0.172, 0.445, 'cairn', 'Behind the waterfall someone has wedged an oilcloth packet into the rock.'],
      ['Ranger Fire Tower', 0.215, 0.185, 'tower', 'The logbook in the lookout is full of sightings the Forest Service never filed.'],
      ['The Old Silver Bridge', 0.262, 0.285, 'ruin', 'Rusted girders over a dry creek. A reporter’s notebook lies under the last plank.']
    ],
    fae: [
      ['Toadstool Ring', 0.245, 0.455, 'stones', 'A perfect circle of red caps. In the middle, a field notebook, bone dry in the dew.'],
      ['The Hollow Oak', 0.405, 0.325, 'cairn', 'An oak wide enough to sleep in. Somebody did, and left their sketches behind.'],
      ["Rainbow's End", 0.392, 0.468, 'cairn', 'No pot of gold. Just a few coins and a page of very bitter handwriting.'],
      ["Pellinore's Camp", 0.305, 0.535, 'camp', 'A rusted helm, a rotted tent, and a king’s lifetime of notes on a single beast.']
    ],
    bayou: [
      ['Stilt Shack', 0.085, 0.598, 'cabin', 'A fishing shack on cypress legs. The owner kept a tally of everything that splashed.'],
      ['Sunken Chapel', 0.258, 0.618, 'ruin', 'Only the steeple clears the water. The hymn board lists things that are not hymns.'],
      ['Voodoo Stump', 0.205, 0.765, 'stones', 'Candles, bottles, and a ledger of bargains. One page is pinned down with a silver nail.'],
      ['Leeds House Ruin', 0.098, 0.775, 'ruin', 'A chimney and a cellar. Mother Leeds’ family Bible is still in the hearth.']
    ],
    mesa: [
      ["Prospector's Camp", 0.292, 0.862, 'camp', 'A pick, a pan, and a diary that stops in the middle of a sentence.'],
      ['Petroglyph Wall', 0.502, 0.702, 'stones', 'Carved hunters aim at carved beasts. Every arrow points at the same place on each one.'],
      ['Hoodoo Spires', 0.556, 0.872, 'cairn', 'A cairn between the spires holds a tobacco tin of folded pages.'],
      ['The Ash Nest', 0.447, 0.925, 'ruin', 'A ring of scorched stone and warm ash. Someone watched it burn and wrote it all down.']
    ],
    olympus: [
      ["Shepherd's Hut", 0.502, 0.572, 'cabin', 'A drystone hut. The shepherd counted more than sheep.'],
      ['Labyrinth Gate', 0.447, 0.487, 'ruin', 'A doorway into the hill with a ball of thread still tied to the lintel.'],
      ["The Oracle's Tholos", 0.667, 0.468, 'ruin', 'A round shrine open to the sky. The answers are scratched into the floor.'],
      ["Perseus' Cairn", 0.705, 0.575, 'cairn', 'A hero’s marker. Under the top stone lies a bronze tablet, written by someone who survived her.']
    ],
    loch: [
      ["Boatman's Bothy", 0.432, 0.232, 'cabin', 'A ferryman’s hut. His tide tables have notes in the margins.'],
      ['Standing Stones', 0.632, 0.338, 'stones', 'Nine stones in the heather. Ogham on the tallest spells out a warning and a remedy.'],
      ['The Ruined Keep', 0.688, 0.228, 'ruin', 'The laird’s hunting book is still chained to the lectern in the tower.'],
      ['Crossroads Gibbet', 0.393, 0.302, 'tower', 'Travellers leave coins here for the Rider. One of them left instructions as well.']
    ],
    frost: [
      ['Sherpa Camp', 0.336, 0.118, 'camp', 'Prayer flags and a brass kettle. The guide’s journal is wrapped in yak hide.'],
      ['The Frozen Sled', 0.262, 0.076, 'ruin', 'An expedition sled locked in the ice. The last entries are very short.'],
      ['Ice Cave', 0.582, 0.072, 'cairn', 'Claw marks on the walls, and paintings older than writing showing where the spear goes.'],
      ['Gleipnir Stone', 0.688, 0.092, 'stones', 'A boulder scored by a chain as thin as ribbon. Runes around the base tell the rest.']
    ],
    coast: [
      ['The Lighthouse', 0.836, 0.162, 'tower', 'The keeper logged every ship. He logged what took them, too.'],
      ["Smuggler's Cove", 0.775, 0.362, 'camp', 'Barrels, a lantern, and a chart with sea monsters drawn very precisely.'],
      ['Wrecked Galleon', 0.936, 0.372, 'ruin', 'The captain’s log is sealed in wax. He saw it coming and wrote down where to aim.'],
      ["Siren's Arch", 0.836, 0.562, 'stones', 'Carved into the arch at the tideline: a single eye, and a harpoon.']
    ],
    ember: [
      ['Obsidian Forge', 0.704, 0.622, 'ruin', 'A cold anvil of black glass. The smith kept notes on what his blades could not cut.'],
      ['Charred Watchtower', 0.702, 0.862, 'tower', 'The watch kept a tally of everything that flew out of the crater.'],
      ['The Bone Gate', 0.902, 0.802, 'stones', 'Ribs the size of ship timbers, set as an arch. The marks on them show which blows went through.'],
      ["Typhon's Chains", 0.802, 0.902, 'ruin', 'Links as thick as a man, torn out of the rock. The jailers’ tablet is half melted but still legible.']
    ]
  };
})();
