# BMW MGU apps: RideTube, Waze HUD and YouTube

Custom apps for a BMW MGU head unit with root SSH access and **MGU Store**. Built around the app and helper structure provided by [mgu-store](https://github.com/robertnisipeanu/mgu-store). Target platform: the tested 2023 BMW iX1 U11 with OS8 (ID8-BCP, x86-64).

| App | Status | What does it do? |
|---|---|---|
| **RideTube** 0.7.1 | Dual ID7/ID8 source complete; ID8 startup verified; catalog release still blocked | Full on-car YouTube client with feeds, search, sign-in, playback, downloads, and a podcast view while driving. |
| **Waze HUD (test)** 0.1.2 | Tested on that iX1, with limitations | Copies the visible Waze maneuver card from CarPlay to the HUD. |
| **YouTube (test)** 0.1.4 | **Local prototype, not ready for use** | Provides a UI and playback service for video while parked or charging. Native playback software, BMW audio, and vehicle signals still require setup and testing on the car. |

**Installing YouTube does not currently give you a working video player.** The yt-dlp and FFmpeg binaries are not included. Playback cannot start without a verified audio configuration and current parking status. Charging mode remains blocked until the actual charging signal is connected. See the [YouTube documentation](youtube/README.md).

## Add to MGU Store

1. Open **Settings → Add source**.
2. Enter `DohmenICT/mcu` and select **Releases**.
3. Install the app you want and its helper. Once the complete RideTube 0.7.1 release is published, it appears here beside Waze HUD and the experimental YouTube app. The catalog lists the required renderer and deployer; keep the default Store sources available for these dependencies.
4. Restart the head unit through the Store when OS8 requests it.

Alternatively, add the [direct catalog](https://raw.githubusercontent.com/DohmenICT/mcu/main/catalog.json) as an HTTPS source. Do not select a Branch/Tags source: this repository distributes installation packages through Releases.

All published downloads are in the [catalog release](https://github.com/DohmenICT/mcu/releases/tag/catalog). The catalog includes each package's size and SHA-256 checksum. RideTube is not added to the live catalog until the dual-ID7/ID8 app and matching 0.5.10 service are both reproducible and verified. The existing upstream 0.7.0 package is ID7-only and is deliberately not reused.

## USB or cable?

A correctly prepared USB source can be installed through MGU Store's USB page. Use the existing mgu-store installation script:

```powershell
node mgu-install.js usb-repo D:\ github:DohmenICT/mcu
```

**ENET/SSH is recommended for the first YouTube test**, so that dependencies, audio, vehicle status, and logs can be checked. Never copy an SSH key into this repository or onto the installation drive. These packages do not perform another root flash.

## Build locally

Requires Node.js; no npm installation is needed:

```powershell
node waze/build.js
node youtube/build.js
node youtube/test/run.js
node youtube/test/player.js
node youtube/test/package.js
node youtube/preview.js
node test/build-release.js
```

To build the existing combined catalog and release assets, run `node build-release.js`.

RideTube's complete GPL source is in [`ridetube/`](ridetube/README.md), imported from upstream commit `027b501`; see [source provenance](RIDETUBE_UPSTREAM.md). Its release requires a local `ridetube/oap-sdk` extracted from a BMW app you own. That proprietary SDK must never be committed:

```powershell
node ridetube/kit/tools/extract_sdk.js <path-to-owned-bmw-app.js>
python ridetube/kit/tools/build.py jap_ridetube
# Build jap-ridetube-d and run ridetube/tools/release.py as documented in ridetube/README.md.
node build-release.js --ridetube-assets ridetube/dist/release
```

The release builder rejects a RideTube app package unless it is version 0.7.1, contains both ID7 and ID8 RHMI descriptions, and contains no BMW SDK files. It also verifies reused Node.js, icon, and optional ID7 full-width-touch assets byte-for-byte before writing the catalog. The RideTube app and service declare both `ID7` and `ID8`; optional `mgu-render-id7-touch` remains correctly limited to `ID7`.

On MGU firmware 23w50.3, RideTube also exposed a bug in `mgu-deploy` 0.8.36: ID8's package path skipped the SDK-reconstruction preparation step for SDK-free npm packages. With the one-line deployer correction (`id8Package` prepares every package whose `prepare` field is set), the car reconstructs `oap-sdk` from its own donor app and installs the SDK-free artifact. A public RideTube catalog entry must require a deployer release containing that correction; the repository does not distribute BMW SDK files as a workaround.

`node youtube/preview.js` starts a local UI simulator at `http://127.0.0.1:8788`; it does not control the car or play real video. Build output is written to each app's `dist` directory. The car links the app against its own BMW SDK. This repository contains the custom source code and required open-source build and drawing components, with no BMW SDK, vehicle keys, private images, or vehicle logs.

RideTube has been tested upstream on one physical ID7 car. On a physical 2023 BMW iX1 U11 running MGU 23w50.3, the 0.7.1 app starts on ID8, registers its entry point, connects to the installed RideTube service, renders through `mgu-render` at 1920×720 logical pixels mapped to the 1920×960 display with touch routing active, and starts video with BMW audio. Do not install or run BeeMTube2 (`jap_ridetube8`) beside RideTube: both apps use the same single-client `jap-ridetube-d` control socket and continuously disconnect each other, causing black video flashes and false service-offline warnings. Sustained playback still requires confirmation, and the matching 0.5.10 service release remains blocked by its upstream test timeout. See [RideTube](ridetube/README.md), [Waze HUD](waze/README.md), [YouTube](youtube/README.md), and [licenses and provenance](youtube/THIRD_PARTY.md). This project is not affiliated with BMW, Waze, or YouTube.
