# Sound credits

Every sound in the game is published under [Creative Commons 0 (CC0 1.0)](https://creativecommons.org/publicdomain/zero/1.0/). It can be used, changed and sold without permission or credit. We credit the authors anyway, so that anyone can check where each sound came from.

The license was read on each sound's own page on 27 December 2026, unless its entry gives another day. The SHA-256 is the fingerprint of the file as it was downloaded, before editing: download it again, run `sha256sum <file>` and compare.

The files in `src/sounds/` are short parts of the originals, adjusted in volume and saved as MP3. The background and tool sounds are cut into seamless loops.

## `city.mp3`

Cars passing on a busy city road.

- **Original:** "High traffic road sounds" by IgnasD
- **Source:** <https://opengameart.org/content/high-traffic-road-sounds>
- **License:** CC0
- **Downloaded file:** <https://opengameart.org/sites/default/files/gatve%20Varniu_3.ogg>
- **SHA-256:** `1c7ce49677ade7ebc4c7f3bd58657a730b892713382d197ea96a2c0f4ead0c51`
- **Changes:** Seconds 2 to 56, looped, with the lowest rumble removed

## `birds.mp3`

Birds singing.

- **Original:** "Ambient Bird Sounds" by isaiah658
- **Source:** <https://opengameart.org/content/ambient-bird-sounds>
- **License:** CC0
- **Downloaded file:** <https://opengameart.org/sites/default/files/birds-isaiah658.ogg>
- **SHA-256:** `359e4e3f9da9d75aac64cede511c7e3ef8b461f9d9f8c230f8f80e44c4b3e35f`
- **Changes:** Seconds 0.5 to 29.5, looped, in mono

## `washer.mp3`

A pressure washer cleaning a stone patio.

- **Original:** "Pressure Washer" by richwise
- **Source:** <https://freesound.org/people/richwise/sounds/580534/>
- **License:** Creative Commons 0 (CC0)
- **Downloaded file:** <https://cdn.freesound.org/previews/580/580534_1481531-hq.mp3> (Freesound's high-quality preview)
- **SHA-256:** `c734d96d3eae18880f428ad9a3cb9cadee3e5681555f1c598dca900dd36410d6`
- **Changes:** Seconds 55 to 64, looped, in mono, with the lowest rumble removed

## `broom.mp3`

A wide broom sweeping a concrete floor.

- **Original:** "SweepingWithLargeBroom.aif" by klakmart
- **Source:** <https://freesound.org/people/klakmart/sounds/108276/>
- **License:** Creative Commons 0 (CC0)
- **Downloaded file:** <https://cdn.freesound.org/previews/108/108276_179679-hq.mp3> (Freesound's high-quality preview)
- **SHA-256:** `6f0cc3486423e2b09e4425314ad25a4b0a8f92068da4e075a6aee358e1e15126`
- **Changes:** Several strokes with the pauses between them shortened, looped, in mono, with low rumble removed

## `mop.mp3`

A wooden floor being mopped.

- **Original:** "Mopping the floor.wav" by BeeProductive
- **Source:** <https://freesound.org/people/BeeProductive/sounds/395603/>
- **License:** Creative Commons 0 (CC0)
- **Downloaded file:** <https://cdn.freesound.org/previews/395/395603_4298084-hq.mp3> (Freesound's high-quality preview)
- **SHA-256:** `1606fb337d225c54610ec560b346fb44609248c59c30278e784df7863a968bea`
- **Changes:** Seconds 9.7 to 17.6, looped, in mono, with the lowest rumble removed

## `coins.mp3`

A handful of coins, for a stain that pays.

- **Original:** `OGG/handleCoins.ogg` in "50 RPG sound effects" by Kenney
- **Source:** <https://opengameart.org/content/50-rpg-sound-effects>
- **License:** CC0, read on 29 December 2026. The license file in the download says the same.
- **Downloaded file:** <https://opengameart.org/sites/default/files/RPGsounds_Kenney.zip>
- **SHA-256:** `3ae398ad63e293f9c450bda22d5d81c3af69c74df66fc1400f33c012c0bbc231`
- **Changes:** The silence at the start removed, the end faded out, the highest tones softened, the quiet parts made louder, in mono

## `clink.mp3`

A few coins, for a piece of trash that pays.

- **Original:** `OGG/handleCoins2.ogg` in "50 RPG sound effects" by Kenney
- **Source:** <https://opengameart.org/content/50-rpg-sound-effects>
- **License:** CC0, read on 29 December 2026. The license file in the download says the same.
- **Downloaded file:** <https://opengameart.org/sites/default/files/RPGsounds_Kenney.zip>
- **SHA-256:** `3ae398ad63e293f9c450bda22d5d81c3af69c74df66fc1400f33c012c0bbc231`
- **Changes:** The silence at the start removed, the end faded out, the highest tones softened, in mono

## Adding a sound

1. Check that the sound's own page says CC0. Search filters and collections can be wrong, and "royalty-free" is not CC0.
2. Add the file to `src/sounds/` and to the list in `src/sounds.js`.
3. Add a section here with the same lines as above. `npm test` fails if a sound file has no source link and CC0 license here.
