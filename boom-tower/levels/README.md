# Decoded levels 1-20 (real game files)
- L1..L20.json: every object of the BinaryLevelData asset (BDR1). `p` parent id, `c` = [component, index, values]. `@id:Type` = reference to an object in the same file, `mesh:key` = key in meshes.json, `mat:name` = Unity material.
- meshes.json: key -> copied file in ../meshes and its sourceRip.
- Transforms are Unity left-handed. The mesh files in ../meshes were exported with X NEGATED (right-handed). To put both in one right-handed scene: pos.x = -pos.x; quaternion (x,y,z,w) -> (x,-y,-z,w); same for localPoint/targetPoint/centers. Do not flip the meshes again.
- SM_man1 (enemy body) is not in the rip as a file; the enemy is new art.
- dec.py = decoder of the original bundle (needs UnityPy); export.py = trimming/export script (paths are local to the run).
- A null break force (bf/bt) means unbreakable (Unity Infinity). ConfigurableJoints and capsules in L8 are only the serialized enemy ragdolls (15 joints x 11), not building parts.

# Levels 21-600 (D2)
- All 600 original bundles were decoded with dec.py and compiled by `.work/gen_all.py` into `../data/lv/L{n}.js` (one `BD_LV(n,{...})` call each, lazy-loaded). `../data/levels.js` holds the index (difficulty, backdrop, boss, elements).
- The mechanic components are read from the decoded level files. Their runtime behaviour in `../js/mech.js` follows the decompiled MonoBehaviours. Confidence: 🟢 verified = the serialized values (offsets, delays, cycles, ranges, hp, countdowns, link tolerances). 🟡 inferred = fan rotor speed (speed*6 deg/s), the airship cruise height (top + h*0.45), the oil spread/burst timing. 🔴 authored = a turret hit while it is off breaks it, and hostage damage thresholds.
- First level of each element: gate 21, tnt 31, patrol 41, balloon 51, ice 61, parachute 71, cliff 81, metal 91, shield 101, fan 121, jetpack 141, airship 171, turret 201, lift 251, hostage 301, missile 381, oil 481.
- Winnability probe: `sonarQA.solve(n, tries)` plays a clean save of level n with the scripted player (js/bot.js). The player knows the elements: gate switches, TNT, balloons, oil, lift buttons and airships, and it never aims near a hostage. It may take the free revive. Won: 21 22 31 41 51 61 71 81 88 91 101 121 133 141 166 171 201 222 251 301 333 381 399 444 481 533 577. Ended 1-3 enemies short (the scripted player uses no boosters): 57 277 499 600. That is a limit of the scripted player, not checked by hand.
