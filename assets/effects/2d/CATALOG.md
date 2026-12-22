# Catalogue — Effets 2D

> Généré par `tools/build.mjs` le 2026-12-22 · 81 effets · 12 catégories · 105.06 s cumulées.

Chaque effet vit dans son dossier : `meta.json` décrit la carte du catalogue, `<slug>.js` contient l'implémentation Canvas 2D (stage logique 320×180, temps normalisé 0→1).

## Combat (8)

Coups d'épée, impacts, coups critiques

| Effet | id | Durée | Couleurs | Impacts (0→1) | Son | Fichier |
| --- | --- | --- | --- | --- | --- | --- |
| **Slash Arc** — Energy crescent sweeps across the screen in a downward arc. Basic sword slash: readable in one frame, hot, with sparks along the blade. | `slash-arc` | 0.45s | `#ff7a2a` `#ffe6c2` | 0.34 | slash | `assets/effects/2d/combat/slash-arc/slash-arc.js` |
| **Slash Cross** — Two blades cross in an X with a central impact. Perfect for a charged strike or dual-wield attack, with a flash at the crossing point. | `slash-cross` | 0.55s | `#ff9a3c` `#fff3d6` | 0.3 · 0.52 | slash | `assets/effects/2d/combat/slash-cross/slash-cross.js` |
| **Triple Slash** — Three rapid, fanning slashes, widening with each, featuring an icy white core. The three-hit combo, no downtime. | `slash-triple` | 0.62s | `#bfe9ff` `#ffffff` | 0.18 · 0.38 · 0.6 | slash | `assets/effects/2d/combat/slash-triple/slash-triple.js` |
| **Hit Impact** — Sharp, bright impact: white flash, shockwave ring, sparks, and small debris. The universal visual feedback for a hit. | `hit-impact` | 0.34s | `#ffb347` `#fff6d8` | 0.04 | impact | `assets/effects/2d/combat/hit-impact/hit-impact.js` |
| **Critical Impact** — Critical hit: double shockwave rings, spinning golden star, burst of sparks and dust. Slower and wider than Hit Impact, to make the hit count. | `crit-impact` | 0.7s | `#ffcf72` `#ff6a4a` | 0.05 | impact | `assets/effects/2d/combat/crit-impact/crit-impact.js` |
| **Parry Spark** — A parry: burst of metallic sparks, crossed blade glints, and a small hot spot on contact. Sharp, crystalline, no smoke. | `parry-spark` | 0.4s | `#ffe9b0` `#dff2ff` | 0.03 | weapon | `assets/effects/2d/combat/parry-spark/parry-spark.js` |
| **Sword Slash** — A diagonal sword slash: wide steel arc, white core, and a burst of sparks at the impact point. | `sword-slash` | 0.62s | `#dfe9ff` `#ffffff` | 0.44 | slash | `assets/effects/2d/combat/sword-slash/sword-slash.js` |
| **Sword Strike** — A straight thrust: blade pierces the screen and strikes the center with a sharp flash. | `sword-strike` | 0.52s | `#e6eefc` `#ffe6b0` | 0.3 | weapon | `assets/effects/2d/combat/sword-strike/sword-strike.js` |

## Armes (7)

Couteaux, shurikens, lances, marteaux, entailles en Z

| Effet | id | Durée | Couleurs | Impacts (0→1) | Son | Fichier |
| --- | --- | --- | --- | --- | --- | --- |
| **Dagger Throw** — Throwing knife spins across the screen, with a trail of phantom blades and a clean impact. The rogue's basic attack. | `dagger-throw` | 0.72s | `#cfd8e6` `#ffe6b0` | 0.62 | weapon | `assets/effects/2d/weapons/dagger-throw/dagger-throw.js` |
| **Shuriken Throw** — Shuriken spins across the screen, leaving a trail of phantom stars and a shower of sparks on impact. Ninja spirit. | `shuriken-throw` | 0.78s | `#bfe6f0` `#ffffff` | 0.58 | weapon | `assets/effects/2d/weapons/shuriken-throw/shuriken-throw.js` |
| **Spear Thrust** — Spear thrusts across the screen with a sharp motion, wooden shaft and sparkling steel, with speed lines and tip impact. A thrusting attack. | `spear-thrust` | 0.62s | `#d8c0a0` `#ffffff` | 0.4 | weapon | `assets/effects/2d/weapons/spear-thrust/spear-thrust.js` |
| **Hammer Slam** — Hammer slams the ground: swing arc, steel head, crushed shockwave, dust, and debris. For heavy, rhythm-breaking hits. | `hammer-slam` | 0.9s | `#d0d8e4` `#ffb45a` | 0.5 | impact | `assets/effects/2d/weapons/hammer-slam/hammer-slam.js` |
| **Z Slash** — Three slashes forming a Z: top, diagonal, bottom. Each slash has its own timing, with sparks at the angles and a final flash. The signature combo. | `z-slash` | 0.72s | `#bfe9ff` `#ffffff` | 0.3 · 0.48 · 0.62 | slash | `assets/effects/2d/weapons/z-slash/z-slash.js` |
| **Axe Cleave** — Axe cleaves in a wide arc, curved blade and wooden handle, with shards and shockwave on impact. The barbarian's heavy hit. | `axe-cleave` | 0.8s | `#c8d2de` `#ffb45a` | 0.46 | weapon | `assets/effects/2d/weapons/axe-cleave/axe-cleave.js` |
| **Bow Shot** — Bowstring draws, arrow fires and embeds in target with a wooden flash. | `bow-shot` | 0.78s | `#d8b47a` `#ffe6b0` | 0.5 | weapon | `assets/effects/2d/weapons/bow-shot/bow-shot.js` |

## Feu (8)

Boules de feu, explosions, braises

| Effet | id | Durée | Couleurs | Impacts (0→1) | Son | Fichier |
| --- | --- | --- | --- | --- | --- | --- |
| **Fire Impact** — Fireball impacts target: white flash, orange core, flame tongues, embers, and warm smoke. The basic fire attack impact. | `fire-impact` | 0.75s | `#ff6a1a` `#ffd27a` | 0.06 | fire | `assets/effects/2d/fire/fire-impact/fire-impact.js` |
| **Fireball Cast** — Casting: fire orb forms and grows, flame tongues swirl around it, then the ball launches with an ember trail. | `fireball-cast` | 0.95s | `#ff8a2e` `#ffe0a0` | 0.63 | fire | `assets/effects/2d/fire/fireball-cast/fireball-cast.js` |
| **Flame Ring** — Ring of flames expands on the ground, in a squashed perspective. Perfect for an AOE or ground-based area spell. | `flame-ring` | 0.95s | `#ff6a1a` `#ffcf6e` | 0.3 | fire | `assets/effects/2d/fire/flame-ring/flame-ring.js` |
| **Explosion** — Large explosion: flash, multi-layered fireball, triple shockwave, projected embers, rising smoke, and debris. The big screen-clearing spell. | `explosion` | 1.2s | `#ff5a14` `#ffd27a` | 0.04 | fire | `assets/effects/2d/fire/explosion/explosion.js` |
| **Ember Storm** — Upward ember rain, continuous loop. Ambient background for a fiery zone, forge, or volcanic setting – no flash or impact. | `ember-storm` | 2.4s | `#ff6a22` `#ffb45a` | — | ambient | `assets/effects/2d/fire/ember-storm/ember-storm.js` |
| **Fireball** — Fireball streaks towards target, ember trail, then orange explosion on impact. | `fireball` | 0.95s | `#ff9a3c` `#ffe6b0` | 0.52 | fire | `assets/effects/2d/fire/fireball/fireball.js` |
| **Phoenix Mend** — A fire heal: warm embers spiral upward around the target, soft flame feathers and a golden pulse. Mending by controlled flame. | `phoenix-mend` | 1.25s | `#ff9a3c` `#ffe6b0` | 0.45 | heal | `assets/effects/2d/fire/phoenix-mend/phoenix-mend.js` |
| **Meteor** — Fiery meteor falls from the sky and explodes on impact: fire trail, shockwave, and embers. | `meteor` | 1.3s | `#ff8a3c` `#ffe0a0` | 0.58 | fire | `assets/effects/2d/fire/meteor/meteor.js` |

## Glace (5)

Éclats, nova de givre, pics de glace

| Effet | id | Durée | Couleurs | Impacts (0→1) | Son | Fichier |
| --- | --- | --- | --- | --- | --- | --- |
| **Ice Shard Impact** — Ice projectile shatters: triangular shards projected, frost dust, cracks, and cyan flash. Shards spin away from each other. | `ice-shard-impact` | 0.7s | `#6fd6f0` `#e8fbff` | 0.04 | ice | `assets/effects/2d/ice/ice-shard-impact/ice-shard-impact.js` |
| **Frost Nova** — Ground frost nova: expanding ring, ice crystals growing on the perimeter, fine snow, and blue-white flash. A readable AOE attack. | `frost-nova` | 1s | `#8fdcff` `#ffffff` | 0.32 | ice | `assets/effects/2d/ice/frost-nova/frost-nova.js` |
| **Ice Spikes** — Ice spikes erupt from the ground in series, smallest to largest, with frost dust at the base. A ground AOE spell, side perspective. | `ice-spikes` | 0.95s | `#7fd6f4` `#ffffff` | 0.15 · 0.2 · 0.25 · 0.31 · 0.36 · 0.41 · 0.47 | ice | `assets/effects/2d/ice/ice-spikes/ice-spikes.js` |
| **Frost Mist** — Frost mist loop: drifting fog layers, fine falling and sparkling snow. A frozen dungeon ambiance, no impact. | `frost-mist` | 2.6s | `#9fdcf2` `#e8fbff` | — | ambient | `assets/effects/2d/ice/frost-mist/frost-mist.js` |
| **Ice Shard** — Ice shard spins towards target and shatters into slivers on impact. | `ice-shard` | 0.85s | `#9fe4ff` `#ffffff` | 0.46 | ice | `assets/effects/2d/ice/ice-shard/ice-shard.js` |

## Foudre (5)

Éclairs, chaînes, arcs électriques

| Effet | id | Durée | Couleurs | Impacts (0→1) | Son | Fichier |
| --- | --- | --- | --- | --- | --- | --- |
| **Lightning Strike** — Lightning strikes from top of screen, branched, with ground impact: flash, electric ring, sparks, and afterimage. The signature lightning spell. | `lightning-strike` | 0.7s | `#a08bff` `#ffffff` | 0.04 | thunder | `assets/effects/2d/lightning/lightning-strike/lightning-strike.js` |
| **Chain Lightning** — Lightning bounces from target to target: jagged arcs between four points, flash on each impact, sparks. For multi-target spells. | `chain-lightning` | 0.95s | `#a58cff` `#ffffff` | 0.12 · 0.26 · 0.4 | thunder | `assets/effects/2d/lightning/chain-lightning/chain-lightning.js` |
| **Spark Nova** — Radial discharge: burst of electric arcs erupts from the center in all directions, with a flash and a ring. An instant electric burst. | `spark-nova` | 0.7s | `#9b7dff` `#ffffff` | 0.05 | thunder | `assets/effects/2d/lightning/spark-nova/spark-nova.js` |
| **Lightning** — Vertical lightning bolt strikes, with branching, white flash, and ground shockwave. | `lightning` | 0.8s | `#b9c6ff` `#ffffff` | 0.3 | thunder | `assets/effects/2d/lightning/lightning/lightning.js` |
| **Static Field** — Static field loop around a character: small rotating arcs, light pulses, and crackles. An electric buff aura or charged shield. | `static-field` | 1.6s | `#9d86ff` `#ffffff` | — | ambient | `assets/effects/2d/lightning/static-field/static-field.js` |

## Sacré (7)

Soins, lumière divine, boucliers

| Effet | id | Durée | Couleurs | Impacts (0→1) | Son | Fichier |
| --- | --- | --- | --- | --- | --- | --- |
| **Heal** — Heal: column of soft light, rising rings, green-gold particles, and small floating '+'. The classic healer spell, readable and soothing. | `heal` | 1.3s | `#6fe08a` `#ffe9a8` | 0.4 | holy | `assets/effects/2d/holy/heal/heal.js` |
| **Holy Light** — Column of divine light descends from the sky, with side rays, illuminating ground, and rising golden dust. For an AOE heal or judgment. | `holy-light` | 1.15s | `#ffe6a8` `#fffdf0` | 0.15 | holy | `assets/effects/2d/holy/holy-light/holy-light.js` |
| **Smite** — A lance of golden light strikes the target from above: flash, shock ring and a cross-shaped flare. The basic holy attack. | `smite` | 0.9s | `#ffe6a8` `#fffdf0` | 0.3 | holy | `assets/effects/2d/holy/smite/smite.js` |
| **Divine Smite** — Golden hammer of light descends from the sky, followed by a radiant pillar and holy shards. | `divine-smite` | 1.1s | `#ffd98a` `#fff6d8` | 0.55 | holy | `assets/effects/2d/holy/divine-smite/divine-smite.js` |
| **Holy Nova** — A burst of sacred light expands around the caster: bright ring, radiant spokes and rising motes. Offensive AoE or consecration. | `holy-nova` | 0.95s | `#ffd27a` `#ffffff` | 0.16 | holy | `assets/effects/2d/holy/holy-nova/holy-nova.js` |
| **Barrier** — Translucent protective dome deploys around target, shimmering with runes. | `barrier` | 1.5s | `#8fd6ff` `#e6ffe0` | 0.35 | holy | `assets/effects/2d/holy/barrier/barrier.js` |
| **Divine Judgment** — A pillar of judgment slams down on a rune circle, pulsing twice. Big holy damage with a ground seal and rising light. | `divine-judgment` | 1.2s | `#ffe0a0` `#fffdf0` | 0.32 · 0.62 | holy | `assets/effects/2d/holy/divine-judgment/divine-judgment.js` |

## Ténèbres (5)

Ombres, malédictions, drain de vie

| Effet | id | Durée | Couleurs | Impacts (0→1) | Son | Fichier |
| --- | --- | --- | --- | --- | --- | --- |
| **Shadow Bolt** — Shadow bolt streaks towards the target, undulating, with a trail of purple wisps and a dark impact flash. The basic dark projectile. | `shadow-bolt` | 0.78s | `#8a4bff` `#e0c8ff` | 0.55 | dark | `assets/effects/2d/dark/shadow-bolt/shadow-bolt.js` |
| **Curse Mark** — Runic circle draws on the ground, pulses, then projects shadow spikes. Perfect for a placed curse or an AOE debuff. | `curse-mark` | 1.2s | `#a04bff` `#ffb0d0` | 0.55 | dark | `assets/effects/2d/dark/curse-mark/curse-mark.js` |
| **Drain Life** — Life drain: wisps of life are ripped from the target and flow to the caster, with a pulsing red aura and two jolts. The spell that heals by hurting. | `drain-life` | 1.25s | `#c0306a` `#ff9ac0` | 0.35 · 0.65 | dark | `assets/effects/2d/dark/drain-life/drain-life.js` |
| **Void Collapse** — The void pulls everything in: particles converge on a dark core before an implosion sends out a violet shockwave. A slow-building ultimate spell. | `void-collapse` | 1.15s | `#7a3cff` `#e8d8ff` | 0.78 | dark | `assets/effects/2d/dark/void-collapse/void-collapse.js` |
| **Life Drain** — A shadowy link connects target to caster: life orbs flow up the beam. | `life-drain` | 1.4s | `#c46ad8` `#ff7a8a` | 0.3 | dark | `assets/effects/2d/dark/life-drain/life-drain.js` |

## Nature (9)

Poison, feuilles, lianes

| Effet | id | Durée | Couleurs | Impacts (0→1) | Son | Fichier |
| --- | --- | --- | --- | --- | --- | --- |
| **Poison Bubble** — Bubbling poison pool: green bubbles rise and pop, droplets, and acrid mist. The basic toxic AOE spell. | `poison-bubble` | 1.05s | `#7fd45a` `#e0ffb0` | 0.22 | nature | `assets/effects/2d/nature/poison-bubble/poison-bubble.js` |
| **Leaf Swirl** — Spiral opening swirl of leaves, with green shards and light wind. Natural attack or wind buff, no violence. | `leaf-swirl` | 0.95s | `#8ad47e` `#eaffc0` | 0.42 | nature | `assets/effects/2d/nature/leaf-swirl/leaf-swirl.js` |
| **Vine Burst** — Vines erupt from the ground and rise, curving, with thorns, leaves, and dust. For a control spell or root attack. | `vine-burst` | 0.95s | `#5fbf5a` `#d8ffb0` | 0.18 · 0.23 · 0.28 · 0.33 · 0.38 · 0.43 · 0.48 | nature | `assets/effects/2d/nature/vine-burst/vine-burst.js` |
| **Thorn Whip** — Thorn whip sweeps across the screen: sharp green blade, thorns rising on the arc, and leaf shards on impact. A nature slash. | `thorn-whip` | 0.75s | `#7fae4a` `#e0ffb0` | 0.42 | nature | `assets/effects/2d/nature/thorn-whip/thorn-whip.js` |
| **Regrowth** — A nature heal: leaves spiral up around the target, soft green rings bloom and golden motes drift. Restoration without violence. | `regrowth` | 1.3s | `#6fe08a` `#eaffc0` | 0.45 | heal | `assets/effects/2d/nature/regrowth/regrowth.js` |
| **Tornado** — Tornado spins on itself: wind streams, dust, and a tapering column to the ground. | `tornado` | 1.8s | `#bcd9e4` `#eafcff` | — | nature | `assets/effects/2d/nature/tornado/tornado.js` |
| **Earth Spike** — Stone spikes erupt from the ground in three stages, with dust and rock shards. | `earth-spike` | 0.95s | `#c9a06a` `#ffe0a0` | 0.26 · 0.4 · 0.54 | nature | `assets/effects/2d/nature/earth-spike/earth-spike.js` |
| **Entangling Roots** — Thorny roots and vines emerge from the ground and wrap around the target. | `entangling-roots` | 1.5s | `#8fcf6a` `#d9ffb0` | 0.45 | nature | `assets/effects/2d/nature/entangling-roots/entangling-roots.js` |
| **Regeneration** — Regeneration aura pulses around target, with green rings and rising particles. | `regeneration` | 1.6s | `#7fe0a0` `#d9ffcf` | 0.4 | heal | `assets/effects/2d/nature/regeneration/regeneration.js` |

## Chaos (4)

Énergie instable, runes, explosions anarchiques

| Effet | id | Durée | Couleurs | Impacts (0→1) | Son | Fichier |
| --- | --- | --- | --- | --- | --- | --- |
| **Chaos Bolt** — Unstable energy bolt zigzags to target, crackling trail, irregular starburst impact. The spell that breaks the rules. | `chaos-bolt` | 0.86s | `#ff4d8d` `#7dffd4` | 0.6 | dark | `assets/effects/2d/chaos/chaos-bolt/chaos-bolt.js` |
| **Hex Burst** — Unstable seal appears, explodes into multi-colored spikes and shards. For explosive curse spells or rune traps. | `hex-burst` | 0.85s | `#ff4d8d` `#ffd27a` | 0.16 | thunder | `assets/effects/2d/chaos/hex-burst/hex-burst.js` |
| **Wild Surge** — Three columns of raw energy erupt from the ground sequentially, with unstable arcs and projections. An AOE spell gone wild. | `wild-surge` | 1.15s | `#ff3d7f` `#9dffb0` | 0.28 · 0.52 · 0.76 | thunder | `assets/effects/2d/chaos/wild-surge/wild-surge.js` |
| **Arcane Staff** — Runic staff glows, arcane circle appears, energy bolt strikes target. | `arcane-staff` | 1.05s | `#b48bef` `#e6d4ff` | 0.55 | dark | `assets/effects/2d/chaos/arcane-staff/arcane-staff.js` |

## Status (12)

Auras à trois états — début, loop, fin : stun, poison, brûlure, gel

| Effet | id | Durée | Couleurs | Impacts (0→1) | Son | Fichier |
| --- | --- | --- | --- | --- | --- | --- |
| **Stun** — Dizzy stars orbit the target: pop in, spin while the stun lasts, then fall away. Start / loop / end states. | `stun` | 2.7s | `#ffd76a` `#fff4c8` | — | utility | `assets/effects/2d/status/stun/stun.js` |
| **Poison** — Green bubbles rise from a sickly pool: the aura appears, keeps bubbling, then dissolves. Start / loop / end states. | `poison` | 3.25s | `#7be07a` `#d6ffb0` | — | nature | `assets/effects/2d/status/poison/poison.js` |
| **Burn** — Flames float in mid-air around an invisible body: no character drawn, just fire clinging to the silhouette. Start / loop / end states. | `burn` | 2.5s | `#ff8a3c` `#ffd9a0` | — | fire | `assets/effects/2d/status/burn/burn.js` |
| **Frozen** — Ice crystals seal the target, frost shimmers while the freeze holds, then the shell cracks apart. Start / loop / end states. | `frozen` | 3.15s | `#8fdcff` `#e8fbff` | — | ice | `assets/effects/2d/status/frozen/frozen.js` |
| **Bleed** — A wound drips: droplets fall and pool, keep bleeding in a loop, then stop. Start / loop / end states. | `bleed` | 2.9s | `#ff5964` `#ffc2c8` | — | impact | `assets/effects/2d/status/bleed/bleed.js` |
| **Regen** — A soft green blessing: motes bloom around the target, keep rising in a loop, then settle. Start / loop / end states. | `regen` | 3.1s | `#9dffb0` `#fff0b0` | — | holy | `assets/effects/2d/status/regen/regen.js` |
| **Fairy** — A tiny fairy circles the target trailing sparkles. Appears, keeps orbiting, then flutters away. Start / loop / end states. | `fairy` | 3.4s | `#ffb8f0` `#eaffff` | — | holy | `assets/effects/2d/status/fairy/fairy.js` |
| **Haste** — Cyan wind streaks whip around the target in the direction of travel. Spins up, keeps rushing, then settles. Start / loop / end states. | `haste` | 2.5s | `#6fe9ff` `#e0fbff` | — | utility | `assets/effects/2d/status/haste/haste.js` |
| **Shield** — A hexagonal barrier snaps up around the target and shimmers while it holds, then cracks and falls. Start / loop / end states. | `shield` | 3.6s | `#8fb8ff` `#eaf2ff` | — | holy | `assets/effects/2d/status/shield/shield.js` |
| **Power Charge** — Golden energy erupts around the target and keeps streaming upward, anime-style. Charges up, holds with lightning, then dissipates. Start / loop / end states. | `power-charge` | 2.95s | `#ffe066` `#fff6c8` | — | thunder | `assets/effects/2d/status/power-charge/power-charge.js` |
| **Might** — A red battle aura pulses around the target with shockwaves and rising embers. Ignites, keeps pulsing, then burns out. Start / loop / end states. | `might` | 2.7s | `#ff5a4a` `#ffd0a0` | — | fire | `assets/effects/2d/status/might/might.js` |
| **Focus** — Calm rings and orbiting runes lock the mind in place. Appears, circles steadily, then dissolves. Start / loop / end states. | `focus` | 3.25s | `#a98cff` `#e8e0ff` | — | utility | `assets/effects/2d/status/focus/focus.js` |

## Legendary (6)

Armes de héros — katana, marteau d'orage, épée de feu, faux du vide

| Effet | id | Durée | Couleurs | Impacts (0→1) | Son | Fichier |
| --- | --- | --- | --- | --- | --- | --- |
| **Katana Draw** — An iai draw: one impossibly clean cut across the target, silver-blue afterimages and a glint where the blade leaves. | `katana-draw` | 0.6s | `#9fe8ff` `#ffffff` | 0.22 | slash | `assets/effects/2d/legendary/katana-draw/katana-draw.js` |
| **Storm Hammer** — A rune hammer falls wreathed in lightning and detonates on impact, bolts crawling outward from the crater. | `storm-hammer` | 0.95s | `#8f9bff` `#e8f6ff` | 0.42 | thunder | `assets/effects/2d/legendary/storm-hammer/storm-hammer.js` |
| **Flame Sword** — A burning greatsword cleaves diagonally: the blade leaves a trail of fire and the tip erupts. | `flame-sword` | 0.7s | `#ff7a2a` `#ffe6c2` | 0.3 | fire | `assets/effects/2d/legendary/flame-sword/flame-sword.js` |
| **Frost Glaive** — A frozen glaive sweeps wide and leaves a row of ice spikes along the path before shattering at the tip. | `frost-glaive` | 0.85s | `#8fdcff` `#eaffff` | 0.3 · 0.44 | ice | `assets/effects/2d/legendary/frost-glaive/frost-glaive.js` |
| **Void Scythe** — A scythe of pure void sweeps a wide crescent, tearing a rift that pulls soul wisps inward. | `void-scythe` | 0.9s | `#b06bff` `#ffd6f0` | 0.36 | dark | `assets/effects/2d/legendary/void-scythe/void-scythe.js` |
| **Dragon Spear** — A dragon-headed spear pierces forward, its energy coiling around the shaft before bursting at the tip. | `dragon-spear` | 0.8s | `#ffb35c` `#ffe066` | 0.34 | weapon | `assets/effects/2d/legendary/dragon-spear/dragon-spear.js` |

## Utilitaire (5)

Ramassage, sauvegarde, validation de quête, interaction indisponible, apparition et disparition

| Effet | id | Durée | Couleurs | Impacts (0→1) | Son | Fichier |
| --- | --- | --- | --- | --- | --- | --- |
| **Loot Pickup** — A faceted gem pops up from the ground, then bursts into golden sparks as it is collected. | `loot-pickup` | 0.9s | `#ffbc43` `#fff1aa` | — | utility | `assets/effects/2d/utility/loot-pickup/loot-pickup.js` |
| **Save Point** — A cyan beacon lights up over a ground seal, sending soft rings upward to confirm a save. | `save-point` | 1.35s | `#55cbff` `#d3faff` | — | utility | `assets/effects/2d/utility/save-point/save-point.js` |
| **Quest Complete** — A green check mark draws itself inside a bright badge, followed by a small fan of celebratory sparks. | `quest-complete` | 1.15s | `#5ee48b` `#d9ffe1` | — | utility | `assets/effects/2d/utility/quest-complete/quest-complete.js` |
| **Interaction Unavailable** — A red prohibition sign gives a quick side-to-side shake and fades, signaling that an action is unavailable. | `interaction-unavailable` | 0.65s | `#ff625c` `#ffd2bb` | — | utility | `assets/effects/2d/utility/interaction-unavailable/interaction-unavailable.js` |
| **Spawn & Despawn** — Particles gather into a lit silhouette and scatter again, showing an entity appearing and disappearing. | `spawn-despawn` | 1.45s | `#ac83ff` `#f3dcff` | — | utility | `assets/effects/2d/utility/spawn-despawn/spawn-despawn.js` |

## Paramètres runtime

| Option | Type | Défaut | Rôle |
| --- | --- | --- | --- |
| `colors` | `[hex, hex]` | `meta.colors` | 2 codes max, repeints sur tout l'effet. |
| `hits` | 1–16 | `impact.count` | Répète l'effet N fois, chaque passe a son impact. |
| `spread` | 0–120 px | `impact.spread` | Dispersion des positions et de la rotation de départ des coups. |
| `damage` | bool | `false` | Dessine un damage text au moment de chaque impact. |
| `sfx` (fiche) | bool | `false` | Joue le bruitage synthétisé à chaque impact. |

```js
fx.onImpact(({ index, time, x, y }) => { /* ton moteur : dégâts, son, hitstop */ });
fx.impacts(); // [{ index, time, x, y, value }]
```

## Intégration

```html
<script src="web/js/core.js"></script>
<script src="assets/effects/2d/combat/slash-arc/slash-arc.js"></script>
<script>
  const p = EffectLab.player(canvas, { id: "slash-arc", duration: 0.45, blend: "lighter" }, { loop: true });
  p.play();
</script>
```
