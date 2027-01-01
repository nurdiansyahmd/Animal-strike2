# Animal Strike — Changelog

All notable changes to the game. The newest version is on top.
The in-game **📰 News** popup shows the same list.

## v6.6.0 — Character FPS arms (2027-01-01)

- Give all ten animals distinct arm markings, fingertip colors and forearm contours on a shared animated glove rig. Select a separate outfit for each animal in Locker → Character Skins.
- Move the support arm under the rifle, support pistols with both hands and open the free hand when a knife is equipped. Preserve the existing Butterfly Knife clips and ADS alignment.
- Use Character Studio → FPS Arms for position, elbow, wrist, finger, material and wrist effects. Sample a rigged forearm from FBX or GLB. Try local settings, publish one profile or apply a common profile to the roster.
- See PANDUAN-v6.6.0.md for installation, controls and transfer limits.

## v6.5.2 — Weapon effects follow the barrel (2027-01-01)

- Align the first visible tracer segment with the animated muzzle in FPS and third person. Account for separate world and weapon fields of view, recoil, crouch, and character scale.
- Keep the remaining path independent of weapon movement. Preserve shot targets, hitboxes and the existing multiplayer camera limits.
- Preview flashes and tracers in both views of the Shoot clip in Character Studio. Test live fire at the range.
- See PANDUAN-v6.5.2.md for installation and camera settings.

## v6.5.1 — Publish character size (2026-12-30)

- Publish the visible character scale from Model or Presets. Show current and server XYZ, verify the saved values and report failures in the panel.
- Accept positive, renderable scale values beyond the previous range. Press F to frame a resized character.
- Show scale in the lobby and Inspect 3D. Update living Classic and Detailed models in matches on the same server. Keep gameplay hitboxes unchanged.
- See PANDUAN-v6.5.1.md for installation and troubleshooting.

## v6.5 — Per-character FPS cameras (2026-12-30)

- Calibrate Auto Eye, Head Bone or Manual in a split FPS and TPP view. Pick a point on the face or use the keyboard and transform gizmo.
- Adjust world and weapon FOV, crouch, sway, landing, smoothing and obstacle clearance. Preview animation tracks and try the camera in Test Play.
- Apply a profile offline or publish a built-in character camera as a developer or admin. Online play limits camera displacement and keeps existing hitboxes.
- See PANDUAN-v6.5.md for installation, calibration and publishing.

## v6.4 — Training Ground and Character Studio (2026-12-30)

- Open Training Ground from the lobby. Play as a guest, try the range, compare character sizes with the 1.80 m reference, inspect poses or test dynamic props.
- Enter Character Studio as a developer or admin to use FPS and TPP previews, FBX and GLB import, skeleton markers, skin weights, animation tracks, spring settings, IK and GLB export.
- Save presets in the browser, as JSON or in SQLite or PostgreSQL. Publish built-in character visual scales separately. Match hitboxes are unchanged.
- Run `npm run studio` for local authoring. See PANDUAN-v6.4.md.

## v5.79 — Fox (2026-12-29)

- Try 16 animations in Inspect 3D. Fox remains selectable from level 12 with the existing movement rules and hitboxes.
- Use a 33-joint rig for Fox with weapon grips, a six-joint tail and two levels of detail in WebGL 2 and WebGPU.
- Match Emberclaw gloves to Fox with copper fur and teal accents. Classic and ghost rendering retain the original character.

## v5.78 — Emberclaw FPS gloves (2026-12-29)

- Equip fingerless gloves with a silver pelt, raised knuckle guards, stitched cuffs and amber claw marks in first person.
- Press H in a match to inspect both hands. Shooting, aiming, switching weapons and reloading take priority.
- Drive the same model from the gun grips and the animated balisong. Keep legacy hands while loading, in Classic or when disabled in Graphics & FPS.

## v5.77 — Butterfly Knife (2026-12-29)

- Select Butterfly Violet, Tactical Base or Original knife in the Melee tab. The choice persists locally.
- Play the closed-to-open Equip on switch, V for a quick spin, the active slot for a full Flip and I for the longer Inspect. Touch players can use the reload button.
- Add animated first-person gloves, an open third-person model, and two blade and handle trails in WebGL 2 and WebGPU. Keep the original on Classic and during loading.
- Allow attacks to cancel cosmetic movements. Keep knife stats, hit timing and multiplayer messages unchanged. See PANDUAN-v5.77.md.

## v5.76 — AK17 Glacial Rift (2026-12-28)

- Add an optional level-one Frost Edition finish with ceramic panels, cold titanium, raised sapphire facets, illuminated vents and a translucent ice magazine. Preserve AK17 attachments, statistics and the separate AK-47.
- Anchor the glow and mist to the handguard, receiver, factory stock and moving magazine. Fade mist during ADS. Add a dedicated vapor toggle in Graphics & FPS.
- Count only physical attachments for the AK17. Validate all 1,536 Glacial Rift builds, room replication and preset persistence. See PANDUAN-v5.76.md.

## v5.66–v5.75 — AK17 Ancient Core (2026-12-28)

- Add two-sided inspection, hand placement by grip, distinct reload paths and spent magazine physics.
- Add heat, smoke, muzzle accents, emissive inlays, animated crystals and a local finisher on every third AK17 elimination with a Core finish.
- Preview three cosmetic finishes, charge levels, reload and inspect in Gunsmith. Keep existing attachment IDs and validate skin selection in the room and profile.
- Reuse geometry, bound effect pools and expose independent toggles and device diagnostics. See PANDUAN-v5.75.md for installation and testing.

## v5.65.1 — AK17 optics (2026-12-28)

- Rebuild the mechanical sights, compact red dot, wide holographic hood and 3.5× prism. Give each a clear aperture and a matching reticle.
- Add a hinged 1× / 4× Hybrid Flip and a 6–10× High-Power scope. Use the wheel in ADS to change zoom. Preserve AK-47 and existing AK17 preset IDs.
- Update catalog renders, practice optics, both model LODs and WebGL 2 / WebGPU exit-pupil rendering. Check 1,536 configurations, clear sight lines and zoom limits.

## v5.65 — Weapon performance (2026-12-28)

- Share AK17 buffers, textures and animation tracks. Reuse actor rigs, prewarm the shader when possible, and scale model detail with distance and workload.
- Compress the GLB in transit and cache its compressed response. Keep a procedural fallback for Classic WebGL 2 and failed loads.

## v5.64 — Interactive Gunsmith (2026-12-28)

- Show rendered AK17 catalog thumbnails, animated attachment changes, factory reset, exploded view and range preview.
- Reuse the five preset slots, per-player storage and lobby-approved configurations. Test cloud persistence with a simulated database.

## v5.63 — Weapon animation (2026-12-28)

- Play the embedded fire and two reload tracks. Align the hands, muzzle and optics, animate weapon lowering and replicate the visual reload phase for other players.

## v5.62 — Weapon surfaces (2026-12-28)

- Add an embedded PBR atlas with normal, occlusion, roughness, metallic and emission channels. Use the existing glass and reticle pass for optics.

## v5.61 — Five-slot Gunsmith (2026-12-28)

- Provide 15 AK17 attachments and five factory options. Apply validated stat modifiers and support 3× zoom, a 50-round magazine and the underbarrel laser.

## v5.60 — AK17 (2026-12-28)

- Add the AK17 as its own rifle, keeping the AK-47, weapon XP, build keys and existing network indices intact.

## v5.59 — Advanced VFX (2026-12-23)

- Anchor cyan mist, branching cracks and sparks to the planted Spike. Match pulses to the fuse and fade or discharge energy when the round ends.
- Add weapon vapor, metal impact sparks, hot blast plumes and expanding ground rings. Reuse the existing particle pool and adapt instance density to distance and frame time.
- On Three.js WebGL 2, isolate the Spike's emissive surfaces for bloom. Add optional HDR and depth-softened smoke at High or Ultra with post-processing. WebGPU and Classic WebGL 2 use procedural glow.
- Add the Advanced VFX controls under Graphics & FPS and record the effective quality, effect counts, HDR and softened particles in F8 diagnostics.

## v5.58 — Bomb Mission Spike (2026-12-23)

- Added the animated Spike to Bomb Mission. The carried model, placement, active loop, dropped and defused poses use the same asset.
- Pick one living human attacker each round, with a bot fallback. Press G to drop, walk over it as an attacker to recover and hold E to plant.
- The host validates remote drops, sends ownership and location updates and rejects duplicate or expired requests.
- Load the asset on demand. Use a single indexed draw nearby and a compact model at distance, with the existing WebGL 2 and WebGPU renderers.

## v5.57.1 — Mirage Relay sandstone and fountains (2026-12-22)

- Replaced tiled masonry marks and diagonal streaks on plaster with low-contrast sandstone in all three renderers. WebGPU uses back faces for the solid wall shadow pass.
- Enlarged the basins in Mid Bazaar and B Fountain to 6 × 6 m, and Bath Garden to 4 × 4 m. Updated cover, navigation and the Bath Garden callout.
- Animated the centre spray, arching jets, droplets and pool ripples. Water streams follow the match clock, reduce detail by distance and never block shots.
- Added regression checks for basin footprints, cover height, water animation, view culling and distance-based detail.

## v5.57 — Mirage Relay (2026-12-22)

- New desert market for Bomb, Team Deathmatch and Free for All. The 31 callouts include Mid Bazaar, B Window, Hookah Stairs, A Tower and Bath Garden.
- Two one-way gates link A Short to B Exit and B Long to A Exit. Dual lanes, alternate landing points and discontinuous network poses keep each transfer local to its entrance and exit.
- Instanced walls and props, a shared mipmapped surface atlas, occlusion culling and reduced trim on Low. WebGL 2 and WebGPU share the same map coordinates.
- Retain the v5.56.13 optic and sideways jump fixes. See PANDUAN-v5.57.md for installation and test details.

## v5.56.13 — Gunsmith (2026-12-22)

- Select compatible attachments across 39 firearms, compare build stats, save five presets and test locked parts at a practice range.
- Apply per-weapon changes to gameplay and share validated builds in the room. Add weapon XP and per-account builds to the existing cloud profile.
- Keep legacy Inventory modifiers available when the active build is removed. See PANDUAN-v5.56.13.md for installation and controls.

## v5.55.17 — Modular weapons and optics (2026-12-22)

- Add procedural weapon parts, surface shading, weapon inspection, moving actions and a supporting hand that follows attachments and reloads.
- Add clear lenses, projected reticles, adaptive detail, variable zoom and optional scoped picture-in-picture on Three.js WebGL 2.

## v5.54.10 — Combat effects and room map selection (2026-12-21)

- Combine v5.54.1–5.54.10 in one update for v5.50. Add pooled impact particles, layered muzzle flashes, smoke, fire, toxic gas, explosions, ejected shells, tapered tracers, flyby sound and local heat shimmer.
- Add four quality levels, adaptive limits, a diagnostic report and tests for local and replicated events. Keep gameplay cloud logic independent of the effects budget.
- Improve native map select contrast in both room menus. Retire Oceanliner, Feedworks, Midnight Library and Arena 01 while preserving the remaining map IDs. Reject retired IDs on the server and skip retired GLBs during import.
- Add an optional npm run clean:maps command to remove the two unmodified legacy map assets on existing installations.

## v5.50 — IceRush (2026-12-21)

- Add the Arctic terminal to Bomb, Team Deathmatch and Free for All in local matches and online rooms. Route bots through 24 named locations across the reactor gallery, frozen fountain and cargo yard.
- Render filtered snow, ice, painted alloy, illuminated grilles and an aurora on WebGL 2 and WebGPU. Reuse the existing texture atlas for soft floor contact shadows and batch the static scenery for culling.
- Connect terrain height to navigation, hit tests, radar, footstep materials and weather cover. Exercise stairs, the tower drop, both bomb sites and switching maps in the regression suite.

## v5.49 — Adaptive workload (2026-12-21)

- Use repeated p95 samples and recovery delays to scale radar frequency, idle AI perception and local light counts. Add seven switches in Graphics & FPS and engine counters in the diagnostics export.

## v5.48 — Compact snapshots (2026-12-21)

- Negotiate binary WebSocket snapshots with sparse metadata, periodic full frames, JSON compatibility and event prioritization under congestion. Keep gameplay on the elected host.

## v5.47 — Navigation worker (2026-12-21)

- Compute ordinary host and solo bot routes on a Web Worker. Ignore stale replies after map or gate changes. Use the same local A* implementation when unavailable, delayed or using temporary Prop Hunt blockers.

## v5.46 — Bot perception scheduling (2026-12-21)

- Stagger idle target scans, cap deferrals and keep active targeting and the fixed simulation tick.

## v5.45 — HUD refresh scheduling (2026-12-21)

- Limit radar, status and slot refreshes independently. Keep hit points, ammo and aiming updates on the display frame.

## v5.44 — Memory reuse (2026-12-21)

- Retain A* search buffers, heap storage and light records. Calculate FFA rank without copying and sorting the roster.

## v5.43 — Shader and lighting optimization (2026-12-21)

- Test squared point-light distance before doing falloff work, skip zero specular contributions and select a bounded set of light sources.

## v5.42 — Greedy floor meshing (2026-12-21)

- Merge compatible floor runs into rectangles. Preserve water gaps, local wood UVs, collision and hit tests. Rise retains its dedicated floor mesh.

## v5.41 — Static shadow cache (2026-12-21)

- Reuse the static depth map at Medium and High on Three.js WebGL 2 and WebGPU. Redraw moving objects and gates. Invalidate the cached pass when the map, projection or shadow size changes.

## v5.40 — Frame profiler (2026-12-21)

- F8 displays CPU timings for simulation, bots, snapshots, scene assembly, renderer submission and HUD refreshes. Shift+F8 exports the last 180 frames as averages and the latest optional WebGL 2 GPU timer sample.

## v5.39 — Adaptive visibility and comparison (2026-12-21)

- Added four visibility choices. Adaptive adjusts edge margins and filters subpixel cosmetic effects when Auto Performance is under pressure.
- Added a fixed-view Off versus Adaptive comparison outside rooms. F8 shows visibility counters. Shift+F8 exports the last completed comparison and the current culling breakdown.

## v5.38 — Shadows, light volumes and particles (2026-12-21)

- Separate static shadow lists in Three.js WebGL 2 and WebGPU keep off-camera casters when their shadows could enter the frame.
- Test whole light volumes and sprite bounds. Keep nearby splashes and footprints, and continue simulation even when a sprite is skipped.

## v5.37 — Visibility through openings (2026-12-21)

- Clip directions through successive openings in opaque walls. A Tree and B Market react to opening, closing, damage and network state. Windows, breakable panels and low cover do not act as solid walls.

## v5.36 — Occlusion (2026-12-21)

- Check the entire projected height and width of static groups before hiding them. Reuse the result when camera position and gate states are unchanged. Keep geometry visible when the check is inconclusive.

## v5.35 — Camera and distance bounds (2026-12-21)

- Test oriented instances against six camera planes, including zoom, aspect ratio, roll and the current far distance. Keep a margin at screen edges.

## v5.34 — Map sections (2026-12-21)

- Group static geometry by eight-unit cells and elevation across twelve maps. Preserve instance order and reuse existing batches. Feedworks and Oceanliner use separate bounds for visible meshes.

## v5.33 — Combat effects (2026-12-18)

- Added short muzzle flashes, hot tracer cores, impact sparks, expanding explosion fronts and layered smoke shading. Disabling Combat effects keeps gameplay smoke and damage intact.
- Added visible cues for Clone and Poop Bomb pickups in Zombie mode. Clients receive the cast event and draw the effects locally within a separate budget.

## v5.32 — Team and equipment (2026-12-18)

- Added character edge lighting, team patches, glove and armour details. Refined weapon surfaces, procedural receiver details and the finish of supported imported models.
- Character & weapon finish can be toggled independently of scenery. Existing hitboxes, recoil and combat rules are unchanged.

## v5.31 — Adaptive detail (2026-12-18)

- Grouped Rise decorations by location, orientation and size. Prepared instance data at map load and reduced distant detail with separate thresholds for showing and hiding objects.
- Reduced shadow samples and local lights on lower settings. Added arena and effect counters to the diagnostics export.

## v5.30 — Stylized arenas (2026-12-18)

- Added distinct lighting and colour profiles for twelve arenas, including Feedworks and Oceanliner. Introduced subtle strokes and edge shading on procedural building surfaces.
- Added Stylized arenas · all maps and kept the existing Rise preference.

## v5.29.1 — Rise paving and exposure (2026-12-18)

- Replaced the warped paving pattern with a world-aligned stone texture generated at load time. Nine filtered resolutions soften distant seams. Reduced glare from daylight and café lamps.

## v5.29 — Rise lighting and materials (2026-12-18)

- Added the Painted city toggle for Rise, including procedural plaster, exposed brickwork, stone paving, edge shading, sky colours and a mural in Mid. Detailed façades, glazed windows, roof tiles and foliage use distance-based rendering.
- Updated both WebGL 2 paths and WebGPU. Map bounds, gates, navigation, objectives and fall damage remain unchanged.

## v5.28 — Online play (2026-12-18)

- Added Adaptive, High and Economy snapshot rates with ceilings of 30, 60 and 20 Hz. The host adjusts the rate to frame rate, connection quality, queue size and room population.
- Added bounded extrapolation, host collision correction and recent pose history for remote bullet and laser hits. F8 diagnostics track corrections and validation results.

## v5.27 — Frame pacing and visibility (2026-12-18)

- Separated the presentation cap from fixed simulation steps. Added Balanced and Competitive presets, a 144 FPS Auto Performance target and frame-time feedback.
- Grouped Rise façade details for visibility testing, skipped off-camera character models with a safety margin and expanded lobby weapon preparation.

## v5.26 — First-person weapons (2026-12-18)

- Added optional damped weapon motion, aim-down-sights transitions, recoil feedback, reload phases and switching animations. Existing fire cadence, magazine size and reload timers are preserved.

## v5.25 — Player movement (2026-12-18)

- Added Precision ground acceleration, braking and counter-strafing plus an optional smoother stair camera. Existing saved movement preferences are preserved.

## v5.24 — Rise (2026-12-18)

- Added Rise as map 12 in Bomb Mission, Team Deathmatch and Free For All. The playable district spans about 120 × 128 m and has 22 callouts, a stepped catwalk, two bomb sites and an elevated gallery.
- Press M to see callouts and gate states. Press E beside a switch to operate the A Tree or B Market gate. Shots can destroy closed gates, the A Window pane, the wooden partition and ceramic vessels. A new Bomb round restores them.
- Yellow and black stripes mark exposed edges. Falling into the void kills the player and returns a carried bomb to a safe floor tile.
- Added procedural stone streets, arcades, a clock tower, a domed basilica, market stalls, floating islands and distance-scaled details. Rain and puddles follow the different ground heights.
- The host synchronizes destructible objects with the room. Tests cover path connectivity, damage, round resets, host migration, bomb planting and defusing, lethal falls and rain on elevated ground.

## v5.23 — Meet the squad (2026-12-18)

- Crocodile joins the roster at level 1. Its animated tail and snout are cosmetic. All ten animals keep the same hitboxes and movement rules.
- Three.js now renders all ten animals with detailed faces, fitted headgear, articulated limbs, boots and gloves. Choose adaptive or high detail in Graphics & FPS. Classic blocks remain available.
- Use Inspect 3D in the lobby or Locker → Animals to rotate a character, view the face and hide headgear temporarily. Level requirements still apply to selection.
- The weapon editor includes the full roster and updated grip poses. Offline rooms retain animal changes even without a server connection.

## v5.22 — Living environments (2026-12-17)

- Room owners can choose weather and time of day. Changing weather transitions every 75 seconds. Try rain on Harbor Docks or dusk on Grand Valley.
- Grass bends and recovers. Steps, landings and impacts disturb dust, leaves, snow and shallow puddles. Deep water remains blocked.
- New skies, wet highlights, smoke, fire and environmental audio are generated in the game. Indoor areas shelter from rain.
- Graphics & FPS includes environment detail and a menu benchmark. Check the active weather in F8. Lightning is optional.

## v5.21 — Smart Respawn, Death Recap & MVP Showcase (2026-12-17)

- TDM, Free For All and Counter Type now compare respawn points for space, exposure, nearby hazards and recent deaths. The respawn timer and protection are unchanged.
- Death Recap shows the final opponent, cause and actual HP exchanged during your life. The last elimination can also appear on the results screen.
- A new Match MVP card highlights the leading player or bot. All clients follow the host's selection. Existing XP and round awards stay the same.
- Death recap and MVP showcase can be turned off separately in Settings → Game feel.
- WebGPU is available as an experimental option in Graphics & FPS. WebGL 2 remains the default. Press F8 to check which renderer is active.

## v5.20 — Smart AI & bot personalities (2026-12-17)

- Choose Smart or Classic in the room. Tab shows each bot's personality and the difficulty.
- Support, Scout, Anchor and Flanker move at different rhythms and reserve separate destinations. Allies investigate recent sightings.
- One bot handles a dropped objective or a defuse. Teammates escort the carrier and guard nearby routes. Survivors regroup around human players.
- Adaptive is optional in offline TDM, FFA, Bomb Mission and Counter Type. It starts at Normal and adjusts in small steps.
- Online difficulty and AI selection follow the room owner through host changes. A local model estimates short-term HP loss for Smart TDM and FFA bots.

## v5.19 — Movement & character animation (2026-12-16)

- Smooth start and stop for Responsive movement. Classic and ghost hopping are preserved.
- All nine animals have individual idle poses, walking rhythms and head movements. Their movement limits and collision sizes are unchanged.
- New articulated legs, foot placement on steps, body lean, jump tuck and landing compression.
- Move forward and press Jump near low cover to vault or climb onto it when there is enough space.
- Short local physics falls with joint constraints, plus separate switches in Settings → Game feel.
- Online vault poses follow the existing snapshots. Reconnect and host migration remain supported.

## v5.18 — Multiplayer & reconnect (2026-12-16)

- The room owner controls the lobby. The server selects a simulation host when the match starts.
- A temporary disconnect reserves your slot for up to 30 seconds in the same tab while the room is available.
- New host health checks, automatic handoff and idle status. The crown identifies the owner.
- Adaptive interpolation, 10–20 Hz snapshots, actor deltas, queue limits and periodic full updates.
- The HUD shows connection quality. F8 and Shift+F8 include network timing, recovery and host changes.

## v5.17 — Performance & stability (2026-12-16)

- FPS now uses actual time between frames. The 60 Hz simulation stays unchanged.
- Auto Performance adapts visual effects and render scale. Set a target or switch it off in Settings → Graphics & FPS.
- The game loads 3D equipment on demand and reuses short-lived effects.
- Cached sounds and short tap handling from the audio test are included.
- F8 shows frame timing and audio diagnostics. Shift+F8 saves a local JSON report.

## v5.16 — Maps made in Blender (2026-12-04)

- New: maps can be made completely in Blender — list the GLB in Assets/Maps/maps.json and it appears in the map list
- Collision from Blender: boxes named COL_… (hidden in game) · custom properties walkable = 0 and stairs = 1
- Empties SPAWN_T / SPAWN_CT, SITE_A / SITE_B (scaled cube) and ITEM_MEDKIT / ITEM_ARMOR / ITEM_HELMET
- Scene custom properties: name, theme, modes · lighting and baked lighting from v5.15 also work on these maps
- Maps are preloaded in the lobby; if a match starts before the map is ready a short loading screen is shown

## v5.15 — Blender lighting on GLB maps (2026-12-03)

- GLB maps (Feedworks) now show the lighting made in Blender
- Baked lighting: materials named "Baked" / "Lightmap" (or unlit / custom property baked = true) are drawn without game lights, so the Cycles bake looks exactly like in Blender
- Blender Point, Spot and Sun lights are kept (export with Include → Punctual Lights) · max 8 point/spot lights · a Blender Sun replaces the built-in sun
- Map textures are no longer shown too dark (colour textures read the same way as in Blender)
- Settings → Realistic graphics: Blender map lights on/off and Blender light intensity

## v5.14.1 — Hit registration fixes (2026-12-02)

- Fixed: enemies were sometimes not hit although they were close and clearly in the crosshair — at diagonal angles an enemy standing in front of a wall, a box or where the bullet would hit the ground was skipped by the hit check
- Fixed: shots aimed just over a box could hit the box — right after crouching the bullet started up to 30 cm below the camera; bullets now start exactly at the camera eye height

## v5.14 — Realistic sniper scope (2026-12-01)

- Sniper scopes now use a lens effect (Three.js): slight barrel distortion, colour fringing at the edge, coated-glass tint and a soft reflection
- Eye-relief shadow: a dark crescent that lags behind when you move, jump or fire · breathing and movement sway of the scope
- Sharp reticles: Duplex, Mil-dot or Fine cross — always on the real aim point · short fade-in when entering the scope
- Settings → Realistic graphics: Sniper scope (Realistic lens / Classic), Scope reticle, Scope sway & eye-relief shadow · works with post-processing off

## v5.13 — Realistic graphics (2026-12-01)
- New Settings group "Realistic graphics" (Three.js) with presets: Off, Balanced, Realistic, Cinematic, Tactical
- Post-processing: ambient occlusion (Off / Low / High + strength), sun shafts / god rays, bloom from bright highlights, camera motion blur (Off / Low / High)
- Color looks: Neutral, Cinematic (teal & orange), Warm, Cold, Tactical, Vivid · exposure, contrast, saturation, color temperature
- Lens: vignette, film grain, chromatic aberration, sharpen · FXAA when post-processing and Anti-aliasing are on
- Lighting: sunlight intensity, ambient / sky light, reflections / specular, shadow softness, atmosphere / fog density, bloom intensity
- Off by default (identical look) · Graphics quality "Low" and the low-FPS helper turn post-processing off

## v5.12.4 — Enemy names on aim (2026-11-27)

- Aim at an enemy to see their name in red above their head — it disappears when you look away. Walls, smoke, invisible ghosts and disguised props never show a name.

## v5.12.3 — Feedworks: wall visibility fix (2026-11-26)

- Opaque Blender walls now occlude players and bots; the grid remains the gameplay fallback.

## v5.12.2 — Feedworks: players visible again (2026-11-26)

- Fixed: players and bots were invisible on Feedworks when the Blender map was loaded.

## v5.12.1 — Feedworks rendering hotfix (2026-11-26)

- Feedworks now draws the Blender map and player models together in the main Three.js world pass, with depth testing preserved.

## v5.12 — Feedworks: Shift Clash (2026-11-26)

- New TDM-only factory arena with visual GLB support and grid fallback.

## v5.11 — New map: Farm Mart (2026-11-26)

- New map: Farm Mart — an animal supermarket by day (about 76 × 64 m), playable in every mode including Counter Type
- Bomb sites far apart: A = Warehouse (top-left) with pallet racks, a forklift and a mezzanine · B = Checkouts (bottom-right)
- T start in the parking lot, CT start at the loading dock with a delivery truck · staff corridor and back door for quick CT rotations
- Aisles of shelves, glass fridges, chest freezers, a meat counter, fruit & vegetable tables, can displays, feed sacks and shopping trolleys
- Office balcony above the checkouts and a mezzanine above the warehouse — reached by stairs
- Prop Hunt on this map uses shop objects: shopping carts, basket stacks, can pyramids, watermelons, egg cartons, cereal boxes, water packs, wet-floor signs and more

## v5.10 — Game Feel (2026-11-26)
- Responsive movement (default): steady acceleration instead of a slow ease — full speed in ~0.08 s, stop in ~0.06 s, quick counter-strafe, gradual slow-down when crouching / walking while moving · Settings → Game feel → Movement feel → "Classic" restores the old movement (bots always use Classic)
- Enemy hit reaction: the body leans away from the bullet for ~0.14 s and the head snaps back on a headshot (visual only — hitboxes do not move) · online the shooter sees it instantly
- Bullet impacts per surface (particles + sound): wood chips, stone dust with tiny sparks, metal sparks, dirt, sand, snow, water splash, leaves, hay, cloth, glass · bullet holes only on hard surfaces · other players' shots show impacts too
- Footstep and landing sounds per surface: wood, stone, metal, dirt, sand, snow, water
- CS-style kill sound: a short soft thump instead of the two-note jingle · headshot kills add the headshot "dink" and a small red skull next to the crosshair
- Hit marker shifts slightly (max 22 px) toward where the bullet landed
- Low ammo: quiet click on every shot below 25 % of the magazine · ammo counter turns yellow at 25 % and red at 10 %
- New Settings group "Game feel": Movement feel (Responsive / Classic), Hit & kill sounds, Hit effect on players (Red / Green / Off), Weapon sway

## v5.9.2 — Shooting fixes (2026-11-25)
- Fixed: shots at enemies behind low cover were stopped by an invisible box — rocks, cars, fences, hay bales, bushes, tree trunks and library furniture used the whole 2 × 2 m grid cell as bullet collision. Bullets and line of sight now use the visible shape (walking collision unchanged)
- Fixed: crouched hitbox was ~20 cm lower than the crouched model (head 1.15 m → 1.36 m, body top 0.95 m → 1.16 m) · bots aim at the new heights
- Crouched eye height 1.12 m → 1.32 m so the view matches the crouched model (if you can see over cover, you can be seen)
- Balcony / lookout-tower railings ("R" tiles, e.g. Grand Valley) are now a thin 14 cm rail on the open sides instead of a 2 m deep solid block — the rest of the tile is walkable floor, so you can stand at the edge and shoot down

## v5.9.1 — Login improvements (2026-11-24)
- After Register a "Change Nickname" popup appears · 🎲 button picks a random nickname
- "Save password" checkbox on the login screen — email + password are filled in next time (stored on this device only)
- Logins last 24 hours, then the login screen appears again (never in the middle of a match) · checked by the game and by server.js (env SESSION_HOURS, default 24)
- The nickname is stored with the account and restored when logging in on another device
- Logout now ends only this device's session
- Fixed: email / password fields could not be typed in while the server was waking up

## v5.9 — Accounts & Login (2026-11-24)
- New login screen on the first visit (cannot be closed): Continue with Google, Email + Password, or Play as Guest
- Login uses Supabase Auth · server.js verifies every login with Supabase before loading progress
- Logged-in players keep level, stats and Locker on every device · access tokens refresh automatically
- First login moves the guest progress of that browser into the account
- Email: register with confirmation link, Forgot password? reset link, new-password screen
- Profile: account e-mail + Logout (the login screen appears again) · guests get a 🔗 Login / Register button
- New env vars: SUPABASE_URL + SUPABASE_ANON_KEY · new endpoint /auth-config · players table gets auth_uid + email (added automatically)

## v5.8 — Cloud Save (2026-11-23)
- Level, XP and stats are saved in PostgreSQL (Supabase) through `server.js` — set `DATABASE_URL` to enable
- XP is calculated on the server; online matches are reported by the room host and checked against the server-measured match time
- BOT / offline matches give capped XP (max 200 per match, 3000 per day)
- Guest accounts with a secret token · Profile → 🔑 Backup code / 📥 Restore to move devices
- Local v5.6/v5.7 progress is imported once (capped at level 10)
- New `/health` endpoint for keep-alive pings (UptimeRobot / GitHub Actions)
- New files: `cloud.js`, `supabase-setup.sql` · `package.json` now depends on `pg`
- Without a database the game works exactly like before (local progress only)

## v5.7 — Locker & cosmetics (2026-11-23)
- New 🎨 Locker button in the lobby and room: weapon skins, accessories and animals
- 13 weapon skins unlocked by level: Desert (2), Jungle (4), Arctic (7), Urban (10), Crimson (14), Cobalt (18), Tiger (24), Candy (30), Toxic (38), Gold (50), Chrome (65), Neon (80), Dragon (95)
- 12 head accessories: Party Hat (3), Sunglasses (6), Bandana (9), Headphones (13), Flower (17), Cowboy Hat (22), Top Hat (28), Beanie (33), Viking Horns (40), Pirate Hat (48), Crown (58), Halo (75)
- 3 new animals: Cat (5), Fox (12), Panda (20) · locked animals show 🔒 in the lobby
- Hats replace the look of the helmet — helmet protection is unchanged
- Cosmetics are visible to everyone online · some bots wear random cosmetics
- The results screen lists everything you unlocked when you level up
- Cosmetics are visual only — no effect on damage, speed or hitbox

## v5.6 — Player Profile & Progression (2026-11-23)
- New 👤 Profile button in the lobby and room: your level, rank, XP bar and career stats
- Earn XP after every match: kills (+10), assists (+5), headshots (+5), MVPs (+25), result (win +100 / draw +60 / played +40) and time played (+5 per minute, max 15 min)
- 100 levels with ranks from Rookie to General — a level-up banner appears on the results screen
- Career stats: matches, wins, win rate, K/D, headshot %, damage, MVPs, best match and play time
- Stats per game mode and a list of your last 10 matches
- Progress is saved in this browser (Reset button in the Profile) · matches shorter than 30 s give no XP

## v5.5 — Polish & quality of life (2026-11-23)
- Spectator: left click = next player, right click = previous player
- Spectator HUD now shows the player's health and current weapon
- Low FPS helper: if the game runs slowly for a while you get a tip to lower Graphics quality or Render scale (once per session)
- Results screen shows your personal match summary: K / A / D, K/D, headshot %, damage and MVPs
- Server package version is now in sync with the game version (5.6.0)

## v5.4 — Weapon range fixes (2026-11-10)

- Fixed: rifles, machine guns and snipers often missed at long range while SMGs hit — every gun now fires instantly (hitscan) like CS:GO, Valorant and Call of Duty
- Bullets no longer drop or lag behind moving targets — aim where the enemy is and the shot lands
- Each weapon still has its own maximum range and damage falloff: shotguns ~25-40 m, SMGs ~110-120 m, pistols ~115-165 m, rifles & LMGs ~200-270 m, snipers 700-900 m
- Rocket launchers, the grenade launcher and the mortar keep their projectile travel time and arc

## v5.3 — Bug fixes and visual improvements (2026-11-10)

- Fixed: jumping onto a crate or box twice could make you sink inside it
- Wall tops, railings and building roofs (e.g. on Dust II) can no longer be climbed — players who end up there slide off
- Laser Sight: the beam now stays attached to the weapon while aiming down sights
- Laser beam is thinner and see-through, like real light
- Flashlight is much brighter and lights up the area in front of you

## v5.2 — Ghost Mode: easier hop steering (2026-11-10)

- Ghost hop steering: hold A / D (or W) and turn the mouse to curve a hop chain (~115°/s) — direction can now also change while touching down
- Quick start: Ctrl + W / S + Space from standing launches a ghost at ~80% running speed — forward and backward hops are no longer heavy
- Ghosts stay invisible between hops, not only in the air
- A ghost that stands still is now fully invisible, even right next to a soldier (close-range shimmer removed)

## v5.1 — Ghost Mode: slippery CrossFire movement (2026-11-10)

- Ghost Mode: CrossFire-style slippery movement for ghosts — they glide on the ground and slide to a stop
- Ghost hop (bunny hop): jump again right as you land (within 0.1 s) to keep your speed and gain a little more
- Crouch-hops keep full running speed · top speed is capped at 118% of running speed
- Ghost landings are silent · soldiers keep the normal movement

## v5.0 — New mode: Ghost Mode (2026-11-10)

- New mode: Ghost Mode (CrossFire style) — Ghosts vs Soldiers, round based, sides swap at half-time
- Ghosts use melee only and are invisible when standing still or in the air (ghost hop) — faint when walking, more visible when running, attacking or hit
- Smooth fade between visible and invisible · ghosts cast no shadow · clean see-through silhouette with a faint shimmer up close
- Ghosts breathe every ~2 s: louder when close, quieter and muffled behind walls (Assets/Audio/Breath.mp3, synth fallback)
- Soldiers win if every ghost is dead or after 2:30 · soldier flashlights reveal ghosts · Heartbeat Sensor disabled in this mode

## v4.9 — New map: Midnight Library (2026-11-09)

- New map: Midnight Library — a dark library at night (about 128 × 112 m), playable in every mode
- Bomb sites on opposite corners: A = Reading Hall (top-left), B = Rare Books Vault (bottom-right)
- Grand Atrium in the middle with a mezzanine, two staircases and chandeliers
- Packed with bookshelves, reading tables, chairs, sofas, globes, card catalogs, display cases, pillars and a fireplace
- Dim moonlight and warm lamps — a flashlight from the Tactical slot lights the room up
- Prop Hunt on this map uses library objects: book stacks, armchairs, globes, lamps, candelabras, clocks and statues

## v4.8 — Tactical attachments (2026-11-09)

- New 5th Weapon Mod slot: Tactical — Flashlight, Laser Sight, Heartbeat Sensor, Bipod and Sling
- Flashlight lights up where you aim (best with the Three.js renderer) · L or 🔦 toggles it · other players see your light
- Laser Sight: 30% tighter hip-fire and a visible red beam that enemies can see
- Heartbeat Sensor shows running enemies within 15 m on your radar every 3 s (disabled in Prop Hunt)
- Bipod halves recoil while crouched and still · Sling makes weapon switching much faster
- The old Laser Sight in the Sight / Grip slot is now called Holo Sight (same stats)

## v4.7 — Glass scopes and big map (2026-11-09)

- Scopes on the AUG, SG 553, SCAR-20, G3SG1, SSG 08 and SVD now have a see-through glass lens — they no longer block your view when aiming
- New big map: press M (🗺 on phones) to open a large map of the whole level, press again to close
- The big map shows you, your team, spotted enemies, bomb sites, the bomb and pickups — just like the radar
- Snipers show a thin crosshair while the scope is coming up

## v4.6 — Better firing and movement feel (2026-11-09)

- Fresh gun sounds: sharper crack, deeper boom and an echo tail — distant shots sound muffled
- Real weapon recordings are used automatically when placed in Assets/Audio/Weapons/
- Screen kick on every shot, scaled to the weapon (can be turned off in Settings)
- New hit feedback: separate markers and sounds for body, armor, head, helmet and kill
- Smoother movement: camera bob and strafe tilt (Settings), jump buffer and coyote time
- Holding Space no longer bunny-hops automatically

## v4.5 — Bug fixes and stability improvements (2026-11-09)

- Fixed: the match ended when the host (room master) left — another player now takes over and the match continues with the same score, time and round
- Fixed: bots appeared after the host left a room with bots turned off — room settings now stay the same whoever hosts
- Kill limit, number of rounds and zombie waves are now saved with the room
- If too few players remain after the host leaves, the match ends cleanly and everyone returns to the room
- Smaller stability improvements for online play

## v4.4 — Bug fixes and performance improvements (2026-11-09)

- Fixed: players could be killed right after the match started online — everyone now gets 3 s of spawn protection, counted from when the map has loaded
- Spawn protection also applies to every respawn and round start, and ends as soon as you shoot
- Fixed: guns did not fire when you clicked while running — you can now shoot instantly (moving still makes shots spread)
- After the results screen everyone returns to the same room instead of the lobby
- Smaller stability and quality improvements

## v4.3 — Game Guide & News (2026-11-05)

- New 📖 Guide button in the lobby and room: how to play, controls, every game mode, weapons, equipment and more
- New 📰 News popup when you enter the lobby after an update (also available from the News button)
- Project now includes CHANGELOG.md with the full update history

## v4.2 — Prop Hunt: 1 Hunter vs everyone (2026-11-05)

- Each round starts with ONE random Hunter — every other player is a Prop
- A Prop that is found becomes a Hunter on the spot and helps find the rest
- Winner is HUNTERS vs PROPS (rounds won by each side)
- Bots fill the match up to 8 players · hunt time 180 s (270 s on large maps)
- Maps are about twice as full: 14 new objects (38 in total) incl. benches, lamp posts, hydrants, sunflowers, doghouses, snowmen

## v4.1 — New mode: Prop Hunt (2026-11-05)

- Props disguise as any object or plant on the map · Hunters must find them
- 30 s hide phase · Props whistle every 20 s — the whistle gets quieter with distance (Assets/Audio/Whistle.mp3)
- Props: copy aimed object, random object, lock in place, decoys · third-person camera
- Hunters: P90 + Desert Eagle with unlimited reserve + prop scanner

## v4.0 — Gyro aiming & touch layout editor (2026-11-04)

- Gyroscope aiming on phones (always or only while aiming) with sensitivity, smoothing and deadzone
- iPhone fix: correct gyro axes on iOS Safari + manual axis / swap / invert options
- Touch layout editor: move, resize and hide every touch button · button opacity

## v3.9 — Mobile & tablet support

- Touch controls: joystick, look, fire, aim, jump, crouch, reload, grenades
- Fullscreen + landscape on phones, 'rotate your phone' screen

## v3.8 — Nickname

- Choose your own nickname on your first visit

## v3.7 — Music

- Background music in the lobby and room with volume and on/off settings

## v3.6 — CS:GO weapon system & Dust II

- Every CS:GO gun, Incendiary, Decoy and Zeus x27
- CS:GO damage, armor, range and hit groups
- New map: Dust II

## v3.4 — Free For All & match length

- New mode: Free For All
- Kill limit (TDM/FFA) and number of rounds (Bomb Mission)

## v3.2 — Counter Type

- New mode: Counter Type — eliminate enemies by typing the 4-digit code on their head

## v3.1 — Weapon stats

- Full stat sheet for every gun: falloff, spread, recoil patterns, bullet drop, wall penetration

## v3.0 — Lobby first

- The lobby is the first page · BOT room to play offline against bots

## v2.9 — Online lobby & room

- Room browser, room chat, team slots, passwords, ready state, kick

## v2.8 — Big update

- Weapon classes, weapon mods, 2-storey buildings with stairs, special weapons, zombie rounds

## v2.2 — Zombie defenses

- Turrets, mounted guns, traps, barriers, scrap & upgrades · K/D/A, MVP, multi-kills
