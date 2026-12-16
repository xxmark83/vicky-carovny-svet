# Vikoušek · Forest development log

**Beta 1.7** · Barvy, vzory, štětec, kbelík, hudební kostky a dvě nové předlohy. [Barevná dílna](README.md)

**Beta 1.6** · Jednoduchá nabídka, stavění u meče, zeď tahem, květná brána a altánek. [Jak stavět](README.md)

**Beta 1.5** · Zlaté tlačidlo Stavět, ukážka prvého ťuknutia, krumpáč, tri vrstvy terénu, zasypanie a dúhová odmena. [Ako stavať](README.md)

**Beta 1.4** · Stavanie ťahom, štyri predlohy, ťažba, priehľadné steny a úspornejšie vykresľovanie. [Ovládanie a pravidlá](README.md)

**Beta 1.2** · Vydanie s novým označením v menu, názve stránky a samostatnom súbore HTML. Pravidlá hry a formát uloženého postupu zostávajú rovnaké ako v Bete 1.1.

[Beta 1.1 · Stiahnutie celej hry a hranie bez pripojenia](docs/offline-beta11/README.md)

[Phase 5 · Character motion, foot placement and replay](docs/motion-phase5/README.md)

[Phase 4 · Forest light, shadows, waterfalls and review](docs/light-water-phase4/README.md)

[Phase 3 · WebGPU and simulation measurements, screenshots and rollback](docs/webgpu-phase3/README.md)

Development branch `dev/valley-gauntlet` · baseline [23b6d12](https://github.com/xxmark83/vicky-carovny-svet/commit/23b6d12) · production branch unchanged.

The first route follows the player from the forest gate to the pond. The goal is to keep the child and wolf legible in a dense forest, make the next step easier to read, and lower submission cost at the same camera and resolution.

## Reference and scope

The [original prompt](https://github.com/mshumer/Claude-of-Duty/blob/main/prompt.md) and [Gauntlet Loop method](https://somethingbig.ai/gauntlet-loop) call for fresh critics and real comparisons. We used the publisher’s [village](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1954200/ss_acdc7b071849012ece36e949f2961c7fd5bfa5da.1920x1080.jpg) and [clearing](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1954200/ss_ded6a9c622877392edb15be991dd0160abd33135.1920x1080.jpg) stills from Kena: Bridge of Spirits to evaluate how warm paths, cool shadows and layered vegetation direct attention. No reference assets ship with the game.

## Baseline

| Gate | Walk | Pond |
|---|---|---|
| ![Original gate](docs/gauntlet/gate.png) | ![Original walk](docs/gauntlet/walk.png) | ![Original pond](docs/gauntlet/pool.png) |

Chromium 156, software SwiftShader, WebGPU, fixed Balanced, 640 × 360, DPR 1. Sixteen-bit or floating-point intermediate buffers are not included in the memory counts. The lab pins the simulation clock and replays inputs. Four measured callbacks per view follow warm-up and a separate diagnostic frame. Browser callbacks can run ahead of GPU work. A screenshot is read directly from the WebGPU swapchain after sampling. It can take much longer to arrive than the callback timings suggest. No hardware FPS claims.

## Candidate

- Group opaque receiver-only decorations by shape and page. Preserve cell reach and frustum bounds. Watch upload spikes when crossing cells.
- Seat cobbles and plants against the rendered triangles. Blend the trail into cooler vegetation and vary clusters along the banks.
- Refine the lighting of the companions and use existing depth for atmospheric separation.
- Replace the floating guide with a gold inlay following the ground. Give the existing collision-safe paw path priority.
- Recompose the Czech opening screen around the live game. Keep both worlds, playable characters, saves and optional activities.

## Blind review and measurements

| First candidate | Walking | Pond |
|---|---|---|
| ![Gate](docs/gauntlet/candidate-gate.png) | ![Walk](docs/gauntlet/candidate-walk.png) | ![Pond](docs/gauntlet/candidate-pool.png) |

[Baseline offline replay](docs/gauntlet/before.mp4) · [Paired measurement details](docs/gauntlet/compare.json). The replay uses WebGL2 Balanced at 20 simulation steps per second and is silent. The following WebGPU comparison checks identical movement, matrices, pass dimensions and targets.

| View | Draws | Triangles | Uploaded bytes/frame | CPU submit median ms |
|---|---:|---:|---:|---:|
| Gate | 464 → 446 | 912938 → 910294 | 391618 → 383622 | 48.35 → 89.30 |
| Walk | 468 → 449 | 927121 → 924477 | 226783 → 216787 | 101.75 → 122.35 |
| Pond | 380 → 380 | 794383 → 794253 | 448502 → 448198 | 1599.45 → 2051.65 |

CPU timings regressed in this small, contended software sample. Other QA work ran concurrently on two cores. The evidence supports fewer submissions and bytes, with no demonstrated speedup. GPU time on physical hardware, actual overdraw, shader instruction counts and VRAM remain unknown.

An independent reviewer selected the redesigned menu in all four randomized pairs (1280, 844, 390 and 320 px wide). The original forest won at the gate and walk for continuous paving and flower colour. The candidate won narrowly at the pond for framing the waterfall. The reviewer also noticed foliage hiding the wolf on wide menus. The follow-up moved the duo to the path, widened the stones and restored flower size. A separate code review caught a hidden cave marker when no paw renderer was mounted. These follow-ups postdate the measurement table.

## Reproduction and next pass

Build with `VICKY_LAB=1 npm run build` and serve with `npm run preview -- --port 4175`. With a disposable Chromium on CDP port 9349 run the following.

```sh
CDP_PORT=9349 READBACK=1 WIDTH=640 HEIGHT=360 SAMPLES=4 SHOTS=gate,walk,pool node qa/frame-audit.mjs 4175 /tmp/current forest balanced
CDP_PORT=9349 node qa/title-review.mjs 4175 /tmp/menu webgl
```

Repeat on physical devices with long isolated runs and inspect cell-boundary uploads before merging. Recheck the pond camera crop, narrow menu scrolling, desert, cave, night and reduced motion. The mobile difficulty selector was corrected but the full touch flow needs a fresh run. The next comparison should include final gameplay footage and audio. For rollback, retain main at the baseline and discard the preview branch or revert its commits newest first.
