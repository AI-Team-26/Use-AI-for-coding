# X570 Motherboard

X570 boards for the AM4 dual-RTX build (see [PC Upgrade.md](PC%20Upgrade.md) and [CPU comparison.md](CPU%20comparison.md)).  
**ONLY ATX format** — no mATX/mini-ITX boards here. Companion doc: [MB B550 Comparison.md](MB%20B550%20Comparison.md).

The three boards tracked here all wire the second x16-length slot to the **chipset**, so none splits the CPU
lanes x8/x8. If an x8/x8 X570 shows up cheap (e.g. ROG Strix X570-E, see bundle #5 in PC Upgrade.md), it beats
all of these on second-card bandwidth.

**What all X570 boards share**

- First GPU slot: PCIe **4.0 x16 from the CPU** (with a Ryzen 3000/5000 CPU; a G-series APU drops it to 3.0).
- The chipset link is PCIe **4.0 x4**, so every chipset slot runs at Gen 4 speeds — unlike B550, where chipset
  slots are Gen 3. But all chipset traffic funnels through that one x4 pipe (~7.9 GB/s total): a second GPU in
  a chipset slot gets ~7.9 GB/s (double any Group 2 B550 board), yet shares the budget with the chipset M.2
  and SATA ports.
- **NVMe:** the first M.2 is full speed (PCIe 4.0 x4, ~7 GB/s, wired to the CPU). The second M.2 comes from the
  chipset, so it shares the same ~7.9 GB/s pipe as the chipset GPU slot.
- **RAM issues:** same story as B550 — 4 DDR4 DIMM slots (dual channel, max 128 GB), daisy-chain wiring, so 2
  sticks clock higher than 4. The CPU decides the ceiling: Zen 3 usually holds 3600 MT/s with 4 single-rank
  sticks (~3200-3466 with 4 dual-rank); Zen 2 often drops to ~2933-3200 with 4.
- Chipset draws ~10 W and needs an **active fan on every board** — there is no passive option, unlike B550/B650.

## The three boards

|                          | ASUS Prime X570-P             | MSI MPG X570 Gaming Plus      | Gigabyte X570 Aorus Elite     |
| ------------------------ | ----------------------------- | ------------------------------ | ------------------------------ |
| Second GPU slot          | chipset, 4.0 x4 (~7.9 GB/s)   | chipset, 4.0 x4 (~7.9 GB/s)    | chipset, 4.0 x4 (~7.9 GB/s)    |
| M.2 slots                | 1× 4.0 x4 (CPU) + 1× 4.0 x4 (chipset) | 1× 4.0 x4 (CPU) + 1× 3.0 x4 (chipset) | 2× 4.0 x4 (one per source), no port sharing between them |
| Both M.2 with two GPUs   | yes                                       | yes                                  | yes                                |
| WiFi                     | no                            | no                             | no*                            |
| LAN                      | 1 GbE                         | 1 GbE                          | 1 GbE (*WiFi variant adds Intel AC, that is WiFi 5) |
| VRM                      | weakest here, fine up to 5600/5700X | mid-range                    | mid-range                      |
| Where it shows up        | board only                    | bundles #2 and #4 (with 5800X, RAM) | board only                    |

All three give the second card the same ~7.9 GB/s, which is double what any Group 2 B550 gives (3.9 GB/s).
The differences are in storage and value:

- **Both M.2 stay available with two GPUs installed**, confirmed in all three manuals: populating the
  chipset GPU slot does not disable or reduce either M.2.
- **Aorus Elite** has two full-speed 4.0 M.2 slots without port sharing — best storage of the three.
- **MSI X570 Gaming Plus** loses one M.2 generation (second slot 3.0 x4), but the used bundles include CPU,
  RAM and cooler, so it lands cheapest per part.
- **Prime X570-P** is the basic board: fine hardware for a single or modest dual build, nothing extra.

## How to read this for a two-GPU inference build

- **Bandwidth to the second card** decides model-load time and any traffic between host and card.
  For llama.cpp with layers split per card, steady-state traffic is small, so 4.0 x4 works — an x8/x8 board
  would load models twice as fast, but these three do not offer it.
- **The chipset pipe is shared.** On all three boards the chipset M.2 and the chipset GPU slot draw from the
  same 4.0 x4 link (~7.9 GB/s total): both run at x4 mode, but if saturated together they split the budget.
  Not a problem here — model loads read from the CPU-wired M.2_1 and steady-state GPU traffic is small.
- Against B550: every X570 board doubles the second-card bandwidth (7.9 vs 3.9 GB/s). The price you pay is the
  always-on chipset fan (~10 W) versus passive ~5-7 W on B550/B650.
- All these boards take every AM4 CPU in the CPU comparison after a BIOS update; boards made in 2019 may need
  the update before a 5600/5700X3D boots. Prefer boards with a USB BIOS-flash button.

## Pick order for this build

1. **Gigabyte X570 Aorus Elite** — best standalone board here: two 4.0 M.2 without sharing, solid VRM.
2. **MSI MPG X570 Gaming Plus bundle** — when the bundle price holds near 220 EUR: includes CPU, RAM and cooler,
   and still beats any B550 on the second card. Bundles #2, #4.
3. **ASUS Prime X570-P** — fallback if found cheap; weakest VRM, no extras.
