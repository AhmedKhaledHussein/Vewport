# Vewport device profile specifications

Schema version: 2  
Reviewed: 2026-11-29

## Measurement model

Vewport stores three separate coordinate systems:

1. **Browser viewport** — CSS pixels, DPR, user agent, mobile/touch flags and optional safe-area metadata.
2. **Physical chassis** — manufacturer body width, height, thickness and/or chassis depth in millimetres.
3. **Display panel** — physical display rectangle. When the manufacturer publishes only a diagonal and native resolution, panel width and height are derived from those values and explicitly marked as derived.

Canvas zoom changes only the visual scale of the shell. It does not change the browser CSS viewport or DPR.

The proportional scale is not a calibrated ruler. It must not be described as guaranteed 1:1 physical size on the user's monitor.

## Curated model profiles

| Profile | Chassis W × H × T (mm) | Display | Browser viewport fallback | DPR | Chassis source |
|---|---:|---:|---:|---:|---|
| iPhone 17 | 71.5 × 149.6 × 7.95 | 6.27 in, 1206 × 2622 native | 402 × 874 | 3 | [Apple](https://support.apple.com/en-us/125089) |
| iPhone 17 Pro | 71.9 × 150 × 8.75 | 6.27 in, 1206 × 2622 native | 402 × 874 | 3 | [Apple](https://support.apple.com/en-us/125090) |
| iPhone 16 | 71.6 × 147.6 × 7.8 | 6.12 in, 1179 × 2556 native | 393 × 852 | 3 | [Apple](https://support.apple.com/en-us/121029) |
| iPhone 15 | 71.6 × 147.6 × 7.8 | 6.12 in, 1179 × 2556 native | 393 × 852 | 3 | [Apple](https://support.apple.com/en-us/111831) |
| iPhone 14 Pro | 71.5 × 147.5 × 7.85 | 6.12 in, 1179 × 2556 native | 393 × 852 | 3 | [Apple](https://support.apple.com/en-us/111849) |
| iPhone 13 | 71.5 × 146.7 × 7.65 | 6.06 in, 1170 × 2532 native | 390 × 844 | 3 | [Apple](https://support.apple.com/en-us/111872) |
| iPhone SE (3rd gen) | 67.3 × 138.4 × 7.3 | 4.7 in, 750 × 1334 native | 375 × 667 | 2 | [Apple](https://support.apple.com/en-us/111866) |
| Galaxy S25 | 70.5 × 146.9 × 7.2 | 6.2 in, 1080 × 2340 native | 384 × 832 | 3 | [Samsung Mobile Press](https://www.samsungmobilepress.com/media-assets/galaxy-s25?tab=specs) |
| Galaxy S24 | 70.6 × 147 × 7.6 | 6.2 in, 1080 × 2340 native | 384 × 832 | 3 | [Samsung Egypt](https://www.samsung.com/eg/business/smartphones/galaxy-s/galaxy-s24-sm-s921bzacmea/) |
| Pixel 9 | 72 × 152.8 × 8.5 | 6.3 in, 1080 × 2424 native | 412 × 924 | 2.625 | [Google](https://support.google.com/pixelphone/answer/7158570) |
| Pixel 7 | 73.2 × 155.6 × 8.7 | 6.3 in, 1080 × 2400 native | 412 × 915 | 2.625 | [Google](https://support.google.com/pixelphone/answer/7158570) |
| iPad (10th gen) | 179.5 × 248.6 × 7 | 10.86 in, 1640 × 2360 native | 820 × 1180 | 2 | [Apple](https://support.apple.com/en-us/111840) |
| iPad Air 11 M2 | 178.5 × 247.6 × 6.1 | 10.86 in, 1640 × 2360 native | 820 × 1180 | 2 | [Apple](https://support.apple.com/en-us/119894) |
| Galaxy Tab S9 | 165.8 × 254.3 × 5.9 | 11 in, 1600 × 2560 native | 800 × 1280 | 2 | [Samsung Mobile Press](https://www.samsungmobilepress.com/media-assets/galaxy-tab-s9?tab=specs) |
| MacBook Air 13 M3 | 304.1 × 197.7 lid estimate × 11.3; chassis depth 215 | 13.6 in, 2560 × 1664 native | 1470 × 956 | 2 | [Apple](https://support.apple.com/en-us/118551) |
| Surface Laptop 5 13.5 | 308 × 210 display-assembly estimate × 14.5; chassis depth 223 | 13.5 in, 2256 × 1504 native | 1280 × 853 | 1.5 | [Microsoft](https://support.microsoft.com/en-us/surface/models/surface-laptop-5-specs-and-features) |

### Accuracy notes

- Chassis dimensions are copied from the cited manufacturer specification pages.
- Display panel width and height are derived from the published diagonal and native pixel aspect ratio where only the diagonal is published. They are not separately advertised manufacturer measurements.
- Laptop open-lid assembly height is not a universal manufacturer dimension because hinge angle changes the projected outline. Values explicitly marked as estimates are renderer geometry, not a claim about the closed chassis depth.
- Viewport dimensions and DPR are browser emulation presets. When a matching Playwright descriptor exists, Vewport imports its viewport, DPR, touch, mobile and user-agent values. Otherwise the stored fallback is a Vewport profile and must be verified against the target browser/OS version.
- Playwright viewport descriptors do not contain physical hardware measurements. They are retained as **viewport-only** profiles and are never assigned invented millimetre dimensions.
- Custom devices are user-defined and remain labelled approximate/user-defined.

## Emulation capabilities and limitations

| Capability | Chromium Local Engine | WebKit Local Engine | Firefox Local Engine | Hosted iframe |
|---|---|---|---|---|
| CSS viewport width/height | Yes | Yes | Yes | Yes, limited by host browser |
| DPR | Yes | Yes, when supported by installed Playwright/WebKit | Not applied by the companion in this build | No reliable override |
| Touch | Yes | Yes, when supported by installed Playwright/WebKit | Not applied by the companion in this build | No reliable override |
| User agent | Yes | Yes | Yes | No |
| Mobile viewport behavior | Chromium `isMobile` + viewport | Viewport + UA + touch; no Chromium-only `isMobile` flag | Viewport only | Browser-dependent |
| Native hardware safe-area env values | Not directly emulated | Not directly emulated | Not directly emulated | Host-browser-dependent |

Safe-area metadata is nullable by design. Vewport does not invent exact `env(safe-area-inset-*)` values or claim native notch safe-area emulation when the browser engine cannot provide it.

## Adding a profile

Add a profile to `src/device-profiles.js` with:

- Exact model identity and manufacturer.
- CSS viewport dimensions and DPR, with the viewport source identified.
- Manufacturer body dimensions and official specification URL.
- Display diagonal and native resolution, or explicit panel dimensions with their source.
- Bezel, corner radius, cutout, button and speaker layout.
- `metadata.accuracy` and `metadata.physicalAccuracy` reflecting what is actually known.

Do not promote an approximate profile to verified without a manufacturer specification source. Do not fill physical fields from a generic category default.
