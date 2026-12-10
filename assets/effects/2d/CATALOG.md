# Catalogue — Effets 2D

> Généré par `tools/build.mjs` le 2026-12-10 · 76 effets · 12 catégories · 99.56 s cumulées.

Chaque effet vit dans son dossier : `meta.json` décrit la carte du catalogue, `<slug>.js` contient l'implémentation Canvas 2D (stage logique 320×180, temps normalisé 0→1).

## Combat (8)

Coups d'épée, impacts, coups critiques

| Effet | id | Durée | Couleurs | Impacts (0→1) | Son | Fichier |
| --- | --- | --- | --- | --- | --- | --- |
| **Slash Arc** — Croissant d'énergie qui balaie l'écran dans un arc descendant. Le coup d'épée de base : lisible en une frame, chaud, avec des étincelles le long de la lame. | `slash-arc` | 0.45s | `#ff7a2a` `#ffe6c2` | 0.34 | slash | `assets/effects/2d/combat/slash-arc/slash-arc.js` |
| **Slash Cross** — Deux lames se croisent en X avec un impact central. Parfait pour un coup chargé ou une attaque à deux armes, avec un flash au point de croisement. | `slash-cross` | 0.55s | `#ff9a3c` `#fff3d6` | 0.3 · 0.52 | slash | `assets/effects/2d/combat/slash-cross/slash-cross.js` |
| **Triple Slash** — Trois entailles rapides en éventail, de plus en plus larges, avec un cœur blanc glacé. Le combo à trois coups, sans temps mort. | `slash-triple` | 0.62s | `#bfe9ff` `#ffffff` | 0.18 · 0.38 · 0.6 | slash | `assets/effects/2d/combat/slash-triple/slash-triple.js` |
| **Hit Impact** — Impact sec et lumineux : flash blanc, anneau de choc, étincelles et petits débris. Le retour visuel universel quand une attaque touche. | `hit-impact` | 0.34s | `#ffb347` `#fff6d8` | 0.04 | impact | `assets/effects/2d/combat/hit-impact/hit-impact.js` |
| **Critical Impact** — Le coup critique : double anneau de choc, étoile dorée qui tourne, gerbe d'étincelles et poussière. Plus lent et plus large que Hit Impact, pour marquer le coup. | `crit-impact` | 0.7s | `#ffcf72` `#ff6a4a` | 0.05 | impact | `assets/effects/2d/combat/crit-impact/crit-impact.js` |
| **Parry Spark** — Une parade : gerbe d'étincelles métalliques, reflets croisés des lames et petit point chaud au contact. Sec, cristallin, sans fumée. | `parry-spark` | 0.4s | `#ffe9b0` `#dff2ff` | 0.03 | weapon | `assets/effects/2d/combat/parry-spark/parry-spark.js` |
| **Sword Slash** — Un coup d'épée diagonal : large arc d'acier, cœur blanc et gerbe d'étincelles au point d'impact. | `sword-slash` | 0.62s | `#dfe9ff` `#ffffff` | 0.44 | slash | `assets/effects/2d/combat/sword-slash/sword-slash.js` |
| **Sword Strike** — Une estocade droite : la lame traverse l'écran et frappe au centre avec un éclat net. | `sword-strike` | 0.52s | `#e6eefc` `#ffe6b0` | 0.3 | weapon | `assets/effects/2d/combat/sword-strike/sword-strike.js` |

## Armes (7)

Couteaux, shurikens, lances, marteaux, entailles en Z

| Effet | id | Durée | Couleurs | Impacts (0→1) | Son | Fichier |
| --- | --- | --- | --- | --- | --- | --- |
| **Dagger Throw** — Un couteau de lancer traverse l'écran en tournant, avec une traînée de lames fantômes et un impact net. La base des attaques de voleur. | `dagger-throw` | 0.72s | `#cfd8e6` `#ffe6b0` | 0.62 | weapon | `assets/effects/2d/weapons/dagger-throw/dagger-throw.js` |
| **Shuriken Throw** — Un shuriken tournoie en travers de l'écran, laissant une traînée d'étoiles fantômes et une pluie d'étincelles à l'impact. Esprit ninja. | `shuriken-throw` | 0.78s | `#bfe6f0` `#ffffff` | 0.58 | weapon | `assets/effects/2d/weapons/shuriken-throw/shuriken-throw.js` |
| **Spear Thrust** — Une lance traverse l'écran d'un coup sec, hampe en bois et fer étincelant, avec lignes de vitesse et impact au bout. Attaque d'estoc. | `spear-thrust` | 0.62s | `#d8c0a0` `#ffffff` | 0.4 | weapon | `assets/effects/2d/weapons/spear-thrust/spear-thrust.js` |
| **Hammer Slam** — Un marteau s'abat au sol : arc de swing, tête d'acier, onde de choc écrasée, poussière et débris. Pour les coups lourds qui cassent le rythme. | `hammer-slam` | 0.9s | `#d0d8e4` `#ffb45a` | 0.5 | impact | `assets/effects/2d/weapons/hammer-slam/hammer-slam.js` |
| **Z Slash** — Trois entailles qui dessinent un Z : haut, diagonale, bas. Chaque trait a son propre timing, avec étincelles aux angles et flash final. Le combo signature. | `z-slash` | 0.72s | `#bfe9ff` `#ffffff` | 0.3 · 0.48 · 0.62 | slash | `assets/effects/2d/weapons/z-slash/z-slash.js` |
| **Axe Cleave** — Une hache s'abat dans un grand arc, lame courbe et manche de bois, avec éclats et onde de choc au point d'impact. Le coup lourd du barbare. | `axe-cleave` | 0.8s | `#c8d2de` `#ffb45a` | 0.46 | weapon | `assets/effects/2d/weapons/axe-cleave/axe-cleave.js` |
| **Bow Shot** — Un arc se bande, la flèche part et se fiche dans la cible avec un éclat de bois. | `bow-shot` | 0.78s | `#d8b47a` `#ffe6b0` | 0.5 | weapon | `assets/effects/2d/weapons/bow-shot/bow-shot.js` |

## Feu (8)

Boules de feu, explosions, braises

| Effet | id | Durée | Couleurs | Impacts (0→1) | Son | Fichier |
| --- | --- | --- | --- | --- | --- | --- |
| **Fire Impact** — Une boule de feu qui percute sa cible : flash blanc, cœur orange, langues de flammes, braises et fumée tiède. L'impact d'attaque feu de base. | `fire-impact` | 0.75s | `#ff6a1a` `#ffd27a` | 0.06 | fire | `assets/effects/2d/fire/fire-impact/fire-impact.js` |
| **Fireball Cast** — Incantation : une orbe de feu se forme et grossit, des langues de flamme tournent autour, puis la boule part vers l'adversaire en laissant une traînée de braises. | `fireball-cast` | 0.95s | `#ff8a2e` `#ffe0a0` | 0.63 | fire | `assets/effects/2d/fire/fireball-cast/fireball-cast.js` |
| **Flame Ring** — Un anneau de flammes qui s'étend au sol, en perspective écrasée. Parfait pour une attaque de zone ou un sort de zone au sol. | `flame-ring` | 0.95s | `#ff6a1a` `#ffcf6e` | 0.3 | fire | `assets/effects/2d/fire/flame-ring/flame-ring.js` |
| **Explosion** — Grosse explosion : flash, boule de feu multicouche, triple onde de choc, braises projetées, fumée qui monte et débris. Le gros sort qui nettoie l'écran. | `explosion` | 1.2s | `#ff5a14` `#ffd27a` | 0.04 | fire | `assets/effects/2d/fire/explosion/explosion.js` |
| **Ember Storm** — Pluie de braises montantes, en boucle continue. Un fond d'ambiance pour une zone en feu, une forge ou un décor volcanique — sans flash ni impact. | `ember-storm` | 2.4s | `#ff6a22` `#ffb45a` | — | ambient | `assets/effects/2d/fire/ember-storm/ember-storm.js` |
| **Fireball** — Une boule de feu file vers la cible, traînée de braises puis explosion orange au point d'impact. | `fireball` | 0.95s | `#ff9a3c` `#ffe6b0` | 0.52 | fire | `assets/effects/2d/fire/fireball/fireball.js` |
| **Phoenix Mend** — A fire heal: warm embers spiral upward around the target, soft flame feathers and a golden pulse. Mending by controlled flame. | `phoenix-mend` | 1.25s | `#ff9a3c` `#ffe6b0` | 0.45 | heal | `assets/effects/2d/fire/phoenix-mend/phoenix-mend.js` |
| **Meteor** — Un météore enflammé tombe du ciel et explose au sol : traînée de feu, onde de choc et braises. | `meteor` | 1.3s | `#ff8a3c` `#ffe0a0` | 0.58 | fire | `assets/effects/2d/fire/meteor/meteor.js` |

## Glace (5)

Éclats, nova de givre, pics de glace

| Effet | id | Durée | Couleurs | Impacts (0→1) | Son | Fichier |
| --- | --- | --- | --- | --- | --- | --- |
| **Ice Shard Impact** — Un projectile de glace qui éclate : éclats triangulaires projetés, poussière de givre, fissures et flash cyan. Les éclats tournent sur eux-mêmes en s'éloignant. | `ice-shard-impact` | 0.7s | `#6fd6f0` `#e8fbff` | 0.04 | ice | `assets/effects/2d/ice/ice-shard-impact/ice-shard-impact.js` |
| **Frost Nova** — Nova de givre au sol : anneau qui s'étend, cristaux de glace qui poussent sur le pourtour, neige fine et flash bleu-blanc. Une attaque de zone lisible. | `frost-nova` | 1s | `#8fdcff` `#ffffff` | 0.32 | ice | `assets/effects/2d/ice/frost-nova/frost-nova.js` |
| **Ice Spikes** — Des pics de glace jaillissent du sol en série, du plus petit au plus grand, avec de la poussière de givre à la base. Un sort de zone au sol, en perspective latérale. | `ice-spikes` | 0.95s | `#7fd6f4` `#ffffff` | 0.15 · 0.2 · 0.25 · 0.31 · 0.36 · 0.41 · 0.47 | ice | `assets/effects/2d/ice/ice-spikes/ice-spikes.js` |
| **Frost Mist** — Brume glacée en boucle : nappes de brouillard qui dérivent, neige fine qui tombe et scintillements. Une ambiance de donjon gelé, sans impact. | `frost-mist` | 2.6s | `#9fdcf2` `#e8fbff` | — | ambient | `assets/effects/2d/ice/frost-mist/frost-mist.js` |
| **Ice Shard** — Un éclat de glace tournoie vers la cible et se brise en esquilles au point d'impact. | `ice-shard` | 0.85s | `#9fe4ff` `#ffffff` | 0.46 | ice | `assets/effects/2d/ice/ice-shard/ice-shard.js` |

## Foudre (5)

Éclairs, chaînes, arcs électriques

| Effet | id | Durée | Couleurs | Impacts (0→1) | Son | Fichier |
| --- | --- | --- | --- | --- | --- | --- |
| **Lightning Strike** — Un éclair tombe du haut de l'écran, ramifié, avec un impact au sol : flash, anneau électrique, étincelles et rémanence. Le sort foudre signature. | `lightning-strike` | 0.7s | `#a08bff` `#ffffff` | 0.04 | thunder | `assets/effects/2d/lightning/lightning-strike/lightning-strike.js` |
| **Chain Lightning** — La foudre rebondit de cible en cible : arcs dentelés entre quatre points, flash à chaque impact, étincelles. Pour les sorts à cibles multiples. | `chain-lightning` | 0.95s | `#a58cff` `#ffffff` | 0.12 · 0.26 · 0.4 | thunder | `assets/effects/2d/lightning/chain-lightning/chain-lightning.js` |
| **Spark Nova** — Décharge radiale : une gerbe d'arcs électriques jaillit du centre dans toutes les directions, avec un flash et un anneau. Un burst électrique instantané. | `spark-nova` | 0.7s | `#9b7dff` `#ffffff` | 0.05 | thunder | `assets/effects/2d/lightning/spark-nova/spark-nova.js` |
| **Lightning** — Un éclair vertical s'abat, avec branches ramifiées, flash blanc et onde au sol. | `lightning` | 0.8s | `#b9c6ff` `#ffffff` | 0.3 | thunder | `assets/effects/2d/lightning/lightning/lightning.js` |
| **Static Field** — Champ statique en boucle autour d'un personnage : petits arcs qui tournent, pulses lumineux et crépitements. Une aura de buff électrique ou un bouclier chargé. | `static-field` | 1.6s | `#9d86ff` `#ffffff` | — | ambient | `assets/effects/2d/lightning/static-field/static-field.js` |

## Sacré (7)

Soins, lumière divine, boucliers

| Effet | id | Durée | Couleurs | Impacts (0→1) | Son | Fichier |
| --- | --- | --- | --- | --- | --- | --- |
| **Heal** — Soin : colonne de lumière douce, anneaux qui montent, particules vert-doré et petits « + » flottants. Le classique du soigneur, lisible et apaisant. | `heal` | 1.3s | `#6fe08a` `#ffe9a8` | 0.4 | holy | `assets/effects/2d/holy/heal/heal.js` |
| **Holy Light** — Colonne de lumière divine qui descend du ciel, avec rayons latéraux, sol qui s'illumine et poussière dorée qui monte. Pour un soin de zone ou un jugement. | `holy-light` | 1.15s | `#ffe6a8` `#fffdf0` | 0.15 | holy | `assets/effects/2d/holy/holy-light/holy-light.js` |
| **Smite** — A lance of golden light strikes the target from above: flash, shock ring and a cross-shaped flare. The basic holy attack. | `smite` | 0.9s | `#ffe6a8` `#fffdf0` | 0.3 | holy | `assets/effects/2d/holy/smite/smite.js` |
| **Divine Smite** — Un marteau de lumière dorée s'abat du ciel, suivi d'un pilier radiant et d'éclats sacrés. | `divine-smite` | 1.1s | `#ffd98a` `#fff6d8` | 0.55 | holy | `assets/effects/2d/holy/divine-smite/divine-smite.js` |
| **Holy Nova** — A burst of sacred light expands around the caster: bright ring, radiant spokes and rising motes. Offensive AoE or consecration. | `holy-nova` | 0.95s | `#ffd27a` `#ffffff` | 0.16 | holy | `assets/effects/2d/holy/holy-nova/holy-nova.js` |
| **Barrier** — Un dôme de protection translucide se déploie autour de la cible, scintillant de runes. | `barrier` | 1.5s | `#8fd6ff` `#e6ffe0` | 0.35 | holy | `assets/effects/2d/holy/barrier/barrier.js` |
| **Divine Judgment** — A pillar of judgment slams down on a rune circle, pulsing twice. Big holy damage with a ground seal and rising light. | `divine-judgment` | 1.2s | `#ffe0a0` `#fffdf0` | 0.32 · 0.62 | holy | `assets/effects/2d/holy/divine-judgment/divine-judgment.js` |

## Ténèbres (5)

Ombres, malédictions, drain de vie

| Effet | id | Durée | Couleurs | Impacts (0→1) | Son | Fichier |
| --- | --- | --- | --- | --- | --- | --- |
| **Shadow Bolt** — Un trait d'ombre file vers la cible en ondulant, avec une traînée de volutes violettes et un éclat sombre à l'impact. Le projectile de base des ténèbres. | `shadow-bolt` | 0.78s | `#8a4bff` `#e0c8ff` | 0.55 | dark | `assets/effects/2d/dark/shadow-bolt/shadow-bolt.js` |
| **Curse Mark** — Un cercle runique se dessine au sol, pulse, puis projette des pointes d'ombre. Parfait pour une malédiction posée ou un debuff de zone. | `curse-mark` | 1.2s | `#a04bff` `#ffb0d0` | 0.55 | dark | `assets/effects/2d/dark/curse-mark/curse-mark.js` |
| **Drain Life** — Vampirisme : des volutes de vie sont arrachées à la cible et remontent vers le lanceur, avec une aura rouge qui pulse et deux à-coups. Le sort qui soigne en blessant. | `drain-life` | 1.25s | `#c0306a` `#ff9ac0` | 0.35 · 0.65 | dark | `assets/effects/2d/dark/drain-life/drain-life.js` |
| **Void Collapse** — Le vide aspire tout : particules qui convergent vers un noyau noir, puis implosion et onde violette. Un sort ultime qui prend son temps avant de claquer. | `void-collapse` | 1.15s | `#7a3cff` `#e8d8ff` | 0.78 | dark | `assets/effects/2d/dark/void-collapse/void-collapse.js` |
| **Life Drain** — Un lien ténébreux relie la cible au lanceur : des orbes de vie remontent le long du rayon. | `life-drain` | 1.4s | `#c46ad8` `#ff7a8a` | 0.3 | dark | `assets/effects/2d/dark/life-drain/life-drain.js` |

## Nature (9)

Poison, feuilles, lianes

| Effet | id | Durée | Couleurs | Impacts (0→1) | Son | Fichier |
| --- | --- | --- | --- | --- | --- | --- |
| **Poison Bubble** — Une flaque de poison qui bouillonne : bulles vertes qui montent et éclatent, gouttelettes et brume âcre. Le sort de zone toxique de base. | `poison-bubble` | 1.05s | `#7fd45a` `#e0ffb0` | 0.22 | nature | `assets/effects/2d/nature/poison-bubble/poison-bubble.js` |
| **Leaf Swirl** — Un tourbillon de feuilles qui s'ouvre en spirale, avec des éclats verts et un vent léger. Attaque naturelle ou buff de vent, sans violence. | `leaf-swirl` | 0.95s | `#8ad47e` `#eaffc0` | 0.42 | nature | `assets/effects/2d/nature/leaf-swirl/leaf-swirl.js` |
| **Vine Burst** — Des lianes jaillissent du sol et montent en se courbant, avec épines, feuilles et poussière. Pour un sort de contrôle ou une attaque de racines. | `vine-burst` | 0.95s | `#5fbf5a` `#d8ffb0` | 0.18 · 0.23 · 0.28 · 0.33 · 0.38 · 0.43 · 0.48 | nature | `assets/effects/2d/nature/vine-burst/vine-burst.js` |
| **Thorn Whip** — Un fouet d'épines balaie l'écran : lame verte effilée, épines qui se dressent sur l'arc et éclats de feuilles à l'impact. Un slash nature. | `thorn-whip` | 0.75s | `#7fae4a` `#e0ffb0` | 0.42 | nature | `assets/effects/2d/nature/thorn-whip/thorn-whip.js` |
| **Regrowth** — A nature heal: leaves spiral up around the target, soft green rings bloom and golden motes drift. Restoration without violence. | `regrowth` | 1.3s | `#6fe08a` `#eaffc0` | 0.45 | heal | `assets/effects/2d/nature/regrowth/regrowth.js` |
| **Tornado** — Une tornade tournoie sur elle-même : filets de vent, poussières et colonne qui s'effile vers le sol. | `tornado` | 1.8s | `#bcd9e4` `#eafcff` | — | nature | `assets/effects/2d/nature/tornado/tornado.js` |
| **Earth Spike** — Des pointes de pierre jaillissent du sol en trois temps, avec poussière et éclats de roche. | `earth-spike` | 0.95s | `#c9a06a` `#ffe0a0` | 0.26 · 0.4 · 0.54 | nature | `assets/effects/2d/nature/earth-spike/earth-spike.js` |
| **Entangling Roots** — Des racines et lianes épineuses sortent du sol et s'enroulent autour de la cible. | `entangling-roots` | 1.5s | `#8fcf6a` `#d9ffb0` | 0.45 | nature | `assets/effects/2d/nature/entangling-roots/entangling-roots.js` |
| **Regeneration** — Une aura de régénération pulse autour de la cible, avec anneaux verts et particules montantes. | `regeneration` | 1.6s | `#7fe0a0` `#d9ffcf` | 0.4 | heal | `assets/effects/2d/nature/regeneration/regeneration.js` |

## Chaos (4)

Énergie instable, runes, explosions anarchiques

| Effet | id | Durée | Couleurs | Impacts (0→1) | Son | Fichier |
| --- | --- | --- | --- | --- | --- | --- |
| **Chaos Bolt** — Un trait d'énergie instable qui zigzague vers la cible, avec une traînée qui crépite et un impact en étoile irrégulière. Le sort qui ne suit aucune règle. | `chaos-bolt` | 0.86s | `#ff4d8d` `#7dffd4` | 0.6 | dark | `assets/effects/2d/chaos/chaos-bolt/chaos-bolt.js` |
| **Hex Burst** — Un sceau instable apparaît puis explose en pointes et éclats multicolores. Pour un sort de malédiction explosive ou un piège runique. | `hex-burst` | 0.85s | `#ff4d8d` `#ffd27a` | 0.16 | thunder | `assets/effects/2d/chaos/hex-burst/hex-burst.js` |
| **Wild Surge** — Trois colonnes d'énergie brute jaillissent du sol l'une après l'autre, avec arcs instables et projections. Un sort de zone qui s'emballe. | `wild-surge` | 1.15s | `#ff3d7f` `#9dffb0` | 0.28 · 0.52 · 0.76 | thunder | `assets/effects/2d/chaos/wild-surge/wild-surge.js` |
| **Arcane Staff** — Le bâton runique s'illumine, un cercle arcanique apparaît et un trait d'énergie frappe la cible. | `arcane-staff` | 1.05s | `#b48bef` `#e6d4ff` | 0.55 | dark | `assets/effects/2d/chaos/arcane-staff/arcane-staff.js` |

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

## Utilitaire (0)

Niveau supérieur, étourdissement, téléportation

_À venir._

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
