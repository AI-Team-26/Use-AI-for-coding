# X570 Motherboard

X570 boards for the AM4 dual-RTX build (see [PC Upgrade.md](PC%20Upgrade.md) and [CPU comparison.md](CPU%20comparison.md)).  
**ONLY ATX format** — no mATX/mini-ITX boards here. 

**ONLY ATX format** — no mATX/mini-ITX boards here. Companion doc: MB B550 Comparison.md.

Most boards here wire the second x16-length slot to the **chipset** (~7.9 GB/s to a second card). Two split the CPU lanes **x8/x8** instead (Crosshair VIII Dark Hero, ROG Strix X570-E): those give the second card ~15.8 GB/s and beat every chipset-slot board on bandwidth. The Strix X570-E is bundle #5 in PC Upgrade.md.

**What all X570 boards share**

*   First GPU slot: PCIe **4.0 x16 from the CPU** (with a Ryzen 3000/5000 CPU; a G-series APU drops it to 3.0).
*   The chipset link is PCIe **4.0 x4**, so every chipset slot runs at Gen 4 speeds — unlike B550, where chipset slots are Gen 3. But all chipset traffic funnels through that one x4 pipe (~7.9 GB/s total): a second GPU in a chipset slot gets ~7.9 GB/s (double any Group 2 B550 board), yet shares the budget with the chipset M.2 and SATA ports.
*   **NVMe:** the first M.2 is full speed (PCIe 4.0 x4, ~7 GB/s, wired to the CPU). Where there is a second M.2, it comes from the chipset, so it shares the same ~7.9 GB/s pipe as the chipset GPU slot. (Exception below: the X570 UD has only one M.2.)
*   **Chipset fan:** the X570 chipset draws ~10 W, and nearly all boards cool it with a **small active fan**. There are two exceptions on this list and elsewhere:
    *   **Crosshair VIII Dark Hero** — passive chipset heatsink, no fan. The only fanless board here.
    *   The 2021 **"X570S"** variants (X570S Aorus Elite/Master, MSI X570S Edge MAX WiFi, ASRock X570S PG Riptide, …) are the same chipset with passive cooling, but they are separate products and none is listed below. Watch the exact model name: "X570S Aorus Elite" is not the "X570 Aorus Elite".
    *   Every other board here (Aorus Elite, Strix X570-E, MSI Gaming Plus, Prime X570-P, X570 UD) has the small chipset fan. It is audible under load on most of them; a fan failure is also a known long-term risk on used boards, so check it spins before buying second-hand.
*   **RAM issues:** same story as B550 — 4 DDR4 DIMM slots (dual channel, max 128 GB), daisy-chain wiring, so 2 sticks clock higher than 4. The CPU decides the ceiling: Zen 3 usually holds 3600 MT/s with 4 single-rank sticks (~3200-3466 with 4 dual-rank); Zen 2 often drops to ~2933-3200 with 4.

## The boards

| Model                             | Second GPU slot             | M.2 slots                             | Both M.2 with two GPUs | WiFi | Notes                                                                                                                            |
| --------------------------------- | --------------------------- | ------------------------------------- | ---------------------- | ---- | ---------------------------------------------------------------------------------------------------------------- |
| ASUS ROG Crosshair VIII Dark Hero | **CPU x8/x8** (~15.8 GB/s)  | 2× 4.0 x4 (CPU + chipset)             | yes                    | yes  | High-end: 14+2 VRM, premium build, built-in WiFi 6. Two CPU-fed x16 slots plus one chipset slot; both cards go in the CPU ones. **Passive chipset, no fan.** |
| Gigabyte X570 Aorus Elite         | chipset, 4.0 x4 (~7.9 GB/s) | 2× 4.0 x4 (one per source)            | yes                    | no\* | No port sharing between the M.2 slots. Chipset fan. \*WiFi variant adds Intel AC (WiFi 5).                        |
| ASUS ROG Strix X570-E Gaming      | **CPU x8/x8** (~15.8 GB/s)  | 2× 4.0 x4 (CPU + chipset)             | yes                    | yes  | Splits CPU lanes x8/x8 → second card ~15.8 GB/s vs ~7.9 GB/s chipset. Built-in WiFi 6. Chipset fan. Bundle #5 in PC Upgrade.md (with 3950X). |
| MSI MPG X570 Gaming Plus          | chipset, 4.0 x4 (~7.9 GB/s) | 1× 4.0 x4 (CPU) + 1× 3.0 x4 (chipset) | yes                    | no   | Bundles #2 and #4 (with 5800X, RAM). Cheapest per part. Chipset fan.                                              |
| ASUS Prime X570-P                 | chipset, 4.0 x4 (~7.9 GB/s) | 1× 4.0 x4 (CPU) + 1× 4.0 x4 (chipset) | yes                    | no   | Basic board, weakest VRM here, fine up to 5600/5700X. Chipset fan.                                                |
| Gigabyte X570 UD                  | chipset, 4.0 x4 (~7.9 GB/s) | 1× 4.0 x4 (CPU) only                  | n/a                    | no   | Budget board: no second NVMe at all. 10+2 phase VRM. Chipset fan.                                                 |


TODO: add "MSI MAG X570S TOMAHAWK MAX WIFI"  

The chipset-slot boards (Aorus Elite, MSI Gaming Plus, Prime X570-P, X570 UD) all give the second card the same ~7.9 GB/s, which is double what any Group 2 B550 gives (3.9 GB/s); the two x8/x8 boards double it again (~15.8 GB/s). Among the chipset-slot boards, the differences are in storage and value:

*   **Both M.2 stay available with two GPUs installed**, confirmed in every manual checked: populating the chipset GPU slot does not disable or reduce either M.2.
*   **Aorus Elite** has two full-speed 4.0 M.2 slots without port sharing — best storage of the group.
*   **MSI X570 Gaming Plus** loses one M.2 generation (second slot 3.0 x4), but the used bundles include CPU, RAM and cooler, so it lands cheapest per part.
*   **Prime X570-P** is the basic board: fine hardware for a single or modest dual build, nothing extra.
*   **X570 UD** drops the second M.2 entirely: one drive plus SATA. Fine if one NVMe covers the workload.

## How to read this for a two-GPU inference build

*   **Bandwidth to the second card** decides model-load time and any traffic between host and card. For llama.cpp with layers split per card, steady-state traffic is small, so 4.0 x4 works — only the Crosshair VIII Dark Hero and Strix X570-E offer x8/x8, which loads models twice as fast.
*   **The chipset pipe is shared.** Where a board has a chipset M.2, it and the chipset GPU slot draw from the same 4.0 x4 link (~7.9 GB/s total): both run at x4 mode, but if saturated together they split the budget. Not a problem here — model loads read from the CPU-wired M.2\_1 and steady-state GPU traffic is small.
*   **The chipset fan is the noise/legacy trade-off** against B550/B650 (~10 W cooled by a small fan vs passive ~5-7 W). The Dark Hero is the one fanless choice here; the X570S models are the fanless family beyond this list.
*   Against B550: every X570 board at least doubles the second-card bandwidth (7.9 GB/s chipset-slot vs 3.9; 15.8 with an x8/x8 split).
*   All these boards take every AM4 CPU in the CPU comparison after a BIOS update; boards made in 2019 may need the update before a 5600/5700X3D boots. Prefer boards with a USB BIOS-flash button (all Gigabyte boards here have Q-Flash Plus; the MSI Gaming Plus has Flash BIOS Button).

## Pick order for this build

An x8/x8 board (Strix X570-E bundle #5, Crosshair VIII Dark Hero) wins on bandwidth if its price is right; see PC Upgrade.md. Among the chipset-slot boards:

1.  **Gigabyte X570 Aorus Elite** — best standalone board here: two 4.0 M.2 without sharing, solid VRM.
2.  **MSI MPG X570 Gaming Plus bundle** — when the bundle price holds near 220 EUR: includes CPU, RAM and cooler, and still beats any B550 on the second card. Bundles #2, #4.
3.  **ASUS Prime X570-P** — fallback if found cheap; weakest VRM, no extras.
4.  **Gigabyte X570 UD** — only when price is right and one NVMe is enough; no second M.2 slot.