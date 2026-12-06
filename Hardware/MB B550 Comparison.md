# B550 Motherboard

B550 boards for the AM4 dual-RTX build (see [PC Upgrade.md](PC%20Upgrade.md) and
[CPU comparison.md](CPU%20comparison.md)). **ONLY ATX format** — no mATX/mini-ITX boards here.
Prices are rough used prices in the EU.

**What all B550 boards share**

- First GPU slot: PCIe **4.0 x16 from the CPU** (with a Ryzen 3000/5000 CPU; a G-series APU drops it to 3.0).
- The chipset link is PCIe **3.0 x4**, so every chipset slot is Gen 3 — unlike X570, where chipset slots
  are Gen 4. A second GPU on a chipset slot gets **~3.9 GB/s**, half of the ~7.9 GB/s on the X570 Gaming Plus.
- **NVMe:** only the **first M.2 is full speed** (PCIe 4.0 x4, ~7 GB/s, wired to the CPU). Every second
  M.2 is PCIe **3.0 x4** (~3.5 GB/s) from the chipset — half speed. No B550 gives two full-speed Gen4
  M.2 slots; X570 can.
- **RAM issues:** all these boards have 4 DDR4 DIMM slots (dual channel, max 128 GB) and daisy-chain
  wiring, so 2 sticks clock higher than 4. The CPU decides the ceiling: Zen 3 usually holds 3600 MT/s
  with 4 single-rank sticks (~3200-3466 with 4 dual-rank); Zen 2 often drops to ~2933-3200 with 4
  (see the CPU comparison note).
- Chipset draws ~5-7 W, passive, **no fan** — vs ~10 W plus an always-on small fan on X570.

## The one column that matters: where the second GPU slot is wired

Two groups. Boards with **x8/x8** split the 16 CPU lanes between both slots: each card gets PCIe 4.0 x8
(~15.8 GB/s, same as 3.0 x16) — the right layout for two RTX cards. All other boards wire the second
x16-length slot to the chipset at 3.0 x4.

### Group 1 — x8/x8 PCIe 4.0, both slots from the CPU

| Model                        | x8/x8 | M.2 slots (speed)     | LAN         | WiFi   | Used price | Notes                                                    |
| ---------------------------- | ----- | --------------------- | ----------- | ------ | ---------: | --------------------------------------------------------- |
| ASUS ROG Strix B550-E Gaming | yes   | 1× 4.0 x4 + 1× 3.0 x4 | 2.5GbE      | WiFi 6 |   ~130 EUR | Cheapest common x8/x8 board. M.2_2 shares with SATA 5/6. |
| ASUS ROG Strix B550-XE Gaming WiFi | yes | 1× 4.0 x4 + 1× 3.0 x4 | 2.5GbE   | WiFi 6 |   ~150 EUR | Bundled Hyper M.2 card. Big VRM.                         |
| Gigabyte B550 Vision D       | yes   | 1× 4.0 x4 + 1× 3.0 x4 | 2× 1GbE     | WiFi 6 |   ~140 EUR | Thunderbolt 3. Only 1GbE LAN — the weak spot.            |
| ASRock B550 Taichi           | yes   | 1× 4.0 x4 + 1× 3.0 x4 | 2.5GbE      | WiFi 6 |   ~150 EUR | Strong VRM, takes a 5950X at stock.                      |
| ASUS ProArt B550-Creator     | yes   | 1× 4.0 x4 + 1× 3.0 x4 | 2× 2.5GbE   | no     |   ~160 EUR | 2× Thunderbolt 4. M.2_2 shares with the x1 slots.        |

### Group 2 — second GPU slot from the chipset, PCIe 3.0 x4 (~3.9 GB/s)

| Model                        | x8/x8 | M.2 slots (speed)     | LAN         | WiFi   | Used price | Notes                                                    |
| ---------------------------- | ----- | --------------------- | ----------- | ------ | ---------: | --------------------------------------------------------- |
| ASUS Prime B550-Plus         | no    | 1× 4.0 x4 + 1× 3.0 x4 | 1GbE        | no     |    ~65 EUR | Basic ATX. Weakest VRM here, fine up to a 5600/5700X.    |
| MSI MPG B550 Gaming Plus     | no    | 1× 4.0 x4 + 1× 3.0 x4 | 1GbE        | no     |    ~70 EUR | Second GPU slot disabled when M.2_2 is populated.        |
| ASUS TUF Gaming B550-Plus    | no    | 1× 4.0 x4 + 1× 3.0 x4 | 2.5GbE      | no*    |    ~75 EUR | *WiFi 6 on the WiFi / WiFi II variant. Good VRM.         |
| MSI MAG B550 Tomahawk        | no    | 1× 4.0 x4 + 1× 3.0 x4 | 2.5GbE + 1GbE | no   |    ~80 EUR | M.2_2 kills the second GPU slot. Good VRM.               |
| Gigabyte B550 Aorus Pro      | no    | 1× 4.0 x4 + 1× 3.0 x4 | 2.5GbE      | no*    |    ~85 EUR | *AC variant: WiFi 5; AX variant: WiFi 6. Second M.2 disables the PCIEX4 slot. |
| ASUS ROG Strix B550-A Gaming | no    | 1× 4.0 x4 + 1× 3.0 x4 | 2.5GbE      | no     |    ~90 EUR | White/silver Strix.                                      |
| ASUS ROG Strix B550-F Gaming | no    | 1× 4.0 x4 + 1× 3.0 x4 | 2.5GbE      | no*    |    ~90 EUR | *WiFi / WiFi II variant exists. GPU slot 2 drops to x1 if any x1 slot is used. |

## How to read this for a two-GPU inference build

- **Bandwidth to the second card** decides model-load time and any traffic between host and card.
  For llama.cpp with layers split per card, steady-state traffic is small, so even 3.0 x4 works —
  but x8/x8 loads models faster and leaves headroom.
- **Group 2 + both M.2 filled can mean no second slot at all** (MSI boards). Check the manual's
  lane-sharing table before buying.
- A B550 board with x8/x8 gives the second card **double** the bandwidth of the X570 Gaming Plus
  bundle (4.0 x8 = ~15.8 GB/s vs 4.0 x4 = ~7.9 GB/s), and drops the chipset fan and ~3-5 W.
- All these boards take every AM4 CPU in the CPU comparison after a BIOS update; boards made in
  2020 may need the update before a 5600/5700X3D boots. Prefer boards with a USB BIOS-flash button.

## Pick order for this build

1. **ASUS ROG Strix B550-E Gaming** — cheapest way to x8/x8, if the used price holds.
2. **ASUS ProArt B550-Creator** — when dual 2.5GbE or Thunderbolt 4 is worth ~30 EUR more.
3. **ASUS TUF Gaming B550-Plus / MSI B550 Tomahawk** — single GPU now, second card later at 3.0 x4
   (MSI: leave M.2_2 empty).
4. **X570 Gaming Plus bundle** — still fine: 4.0 x4 to the second card beats any Group 2 B550,
   and the bundle includes CPU, RAM and cooler.
