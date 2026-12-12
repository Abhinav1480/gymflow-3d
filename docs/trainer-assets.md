# Trainer assets

The trainer generates its body, articulated joints, muscle overlays, gym equipment and exercise movements from source in [the offline stage](../mobile/src/trainer/stage.ts). The stage contains original procedural geometry and animation code created for GYMFLOW. It requires no third-party model, motion capture, asset subscription or remote download. React Native WebView hosts the renderer and retains its upstream license.

![Sixteen poses rendered by the GYMFLOW stage](trainer-preview.jpg)

The contact sheet shows one selected phase from each of the 15 exercises and a rear view of the muscle explorer. The camera angle and playback phase vary by tile to make movement and equipment visible. The dead hang is an isometric hold.

## Reproduce the preview

Use Node.js 24+, Chromium and Python with Pillow. From the repository root:

```powershell
$env:CHROME_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
node tools/render-trainer-preview.mjs
node mobile/tests/trainer.mjs
```

The preview generator draws the same WebGL stage as the mobile viewer. The graphics test renders five phases of every exercise, checks that all muscle groups have selectable pixels, exercises camera and playback state, and measures foot and kettlebell floor contact. The review covers geometry, equipment placement and rendered movement. Professional biomechanical assessment and physical-device performance measurements remain outstanding.
