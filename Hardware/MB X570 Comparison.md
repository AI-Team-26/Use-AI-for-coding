# X570 Motherboard

X570 boards for the AM4 dual-RTX build (see [PC Upgrade.md](PC%20Upgrade.md) and [CPU comparison.md](CPU%20comparison.md)).  
**ONLY ATX format** — no mATX/mini-ITX boards here. Companion doc: [MB B550 Comparison.md](MB%20B550%20Comparison.md).

The four boards tracked here all wire the second x16-length slot to the **chipset**, so none splits the CPU
lanes x8/x8. If an x8/x8 X570 shows up cheap (e.g. ROG Strix X570-E, see bundle #5 in PC Upgrade.md), it beats
all of these on second-card bandwidth.

**What all X570 boards share**

- First GPU slot: PCIe **4.0 x16 from the CPU** (with a Ryzen 3000/5000 CPU; a G-series APU drops it to 3.0).
- The chipset link is PCIe **4.0 x4**, so every chipset slot runs at Gen 4 speeds — unlike B550, where chipset
  slots are Gen 3. But all chipset traffic funnels through that one x4 pipe (~7.9 GB/s total): a second GPU in
  a chipset slot gets ~7.9 GB/s (double any Group 2 B550 board), yet shares the budget with the chipset M.2
  and SATA ports.
- **NVMe:** the first M.2 is full speed (PCIe 4.0 x4, ~7 GB/s, wired to the CPU). Where there is a second M.2,
  it comes from the chipset, so it shares the same ~7.9 GB/s pipe as the chipset GPU slot.
  (Exception below: the X570 UD has only one M.2.)
- **RAM issues:** same story as B550 — 4 DDR4 DIMM slots (dual channel, max 128 GB), daisy-chain wiring, so 2
  sticks clock higher than 4. The CPU decides the ceiling: Zen 3 usually holds 3600 MT/s with 4 single-rank
  sticks (~3200-3466 with 4 dual-rank); Zen 2 often drops to ~2933-3200 with 4.
- Chipset draws ~10 W and needs an **active fan on every board** — there is no passive option, unlike B550/B650.

## The four boards

| Model                        | Second GPU slot             | M.2 slots                              | Both M.2 with two GPUs | WiFi  | Notes                                                    |
| ---------------------------- | --------------------------- | -------------------------------------- | ---------------------- | ----- | --------------------------------------------------------- |
| ASUS ROG Crosshair VIII Dark Hero X570 | chipset x4 (~7.9 GB/s) | 2× 4.0 x4 (CPU + chipset) | yes | yes* | High-end: 14+2 VRM, premium build, WiFi. No x8/x8 split — second card same bandwidth. |
| Gigabyte X570 Aorus Elite    | chipset, 4.0 x4 (~7.9 GB/s) | 2× 4.0 x4 (one per source)             | yes                    | no*   | No port sharing between the M.2 slots. *WiFi variant adds Intel AC (WiFi 5). |
| X570S / X570 — CI split (e.g. ROG Strix X570-E) | **CPU x8/x8** | varies — check per model | depends on split | varies | VRM: 14+2 to 16+2. Splits CPU lanes x8/x8 → second card ~15.8 GB/s vs ~7.9 GB/s chipset. Check manual — not all X570S do this. |
| X570S (chipset-slot models)     | chipset x4 (~7.9 GB/s)     | varies — check per model               | depends on split       | varies | VRM: 12+2 to 16+2; better cooling, sustained load. No CPU split — second card same ~7.9 GB/s as other chipset boards. |
| MSI MPG X570 Gaming Plus     | chipset, 4.0 x4 (~7.9 GB/s) | 1× 4.0 x4 (CPU) + 1× 3.0 x4 (chipset)  | yes                    | no    | Bundles #2 and #4 (with 5800X, RAM). Cheapest per part.   |
| ASUS Prime X570-P            | chipset, 4.0 x4 (~7.9 GB/s) | 1× 4.0 x4 (CPU) + 1× 4.0 x4 (chipset)  | yes                    | no    | Basic board, weakest VRM here, fine up to 5600/5700X.     |
| Gigabyte X570 UD             | chipset, 4.0 x4 (~7.9 GB/s) | 1× 4.0 x4 (CPU) only                   | n/a                   | no    | Budget board: no second NVMe at all. 10+2 phase VRM.      |
| X570 UD / X570S UD (budget)  | chipset x4 (~7.9 GB/s)     | 1× 4.0 x4 (CPU) only                   | n/a                   | no    | VRM: 10+2 to 12+2, weaker than X570S non-UD; okay to ~5600/5700, not for sustained high-watt load. No x8/x8 split; second card same bandwidth as other chipset boards. |

All four give the second card the same ~7.9 GB/s, which is double what any Group 2 B550 gives (3.9 GB/s).
The differences are in storage and value:

- **Both M.2 stay available with two GPUs installed**, confirmed in every manual checked: populating the
  chipset GPU slot does not disable or reduce either M.2.
- **Aorus Elite** has two full-speed 4.0 M.2 slots without port sharing — best storage of the group.
- **MSI X570 Gaming Plus** loses one M.2 generation (second slot 3.0 x4), but the used bundles include CPU,
  RAM and cooler, so it lands cheapest per part.
- **Prime X570-P** is the basic board: fine hardware for a single or modest dual build, nothing extra.
- **X570 UD** drops the second M.2 entirely: one drive plus SATA. Fine if one NVMe covers the workload.

## How to read this for a two-GPU inference build

- **Bandwidth to the second card** decides model-load time and any traffic between host and card.
  For llama.cpp with layers split per card, steady-state traffic is small, so 4.0 x4 works — an x8/x8 board
  would load models twice as fast, but none of these offers it.
- **The chipset pipe is shared.** Where a board has a chipset M.2, it and the chipset GPU slot draw from the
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
4. **Gigabyte X570 UD** — only when price is right and one NVMe is enough; no second M.2 slot.
