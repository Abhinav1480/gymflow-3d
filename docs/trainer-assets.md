# Offline trainer and muscle atlas

GYMFLOW ships an original [glTF 2.0 binary model](../mobile/assets/athlete.glb). Its 18,022 vertices form one connected surface of 36,040 triangles. Each vertex blends up to four influences from a 25-joint skeleton. The spine, clavicles, head, arms, hands, thighs, shins and feet move together. Finger spread and curl use two finger-pair bones and a thumb bone per hand. The rig supports regional motion cues and equipment placement for the exercise catalog. The hand rig couples neighboring fingers.

## Visual review

These frames come from the app’s WebGL renderer. The top row shows the earlier model built from rigid parts. The bottom row shows the skinned surface, modeled training kit, floor-contact shadows and new lighting.

![Previous and revised models performing the same movements](trainer-before-after.jpg)

The movement sheet includes front, side and rear views at the listed phases. During review, the sole contact solver was changed to use the bottom of the actual shoe mesh. The cable machine includes its routed cable, moving weight stack and pulleys. The bench press and leg press include their frames and supports. [Earlier 16-frame render](trainer-before.jpg) · [Current 16-frame render](trainer-preview.jpg)

The atlas has 18 independently selectable regions. On the figure, selection uses a color-ID render of the posed triangles. The region buttons provide the same selection. **Focus** follows the selected anatomical landmark. The viewer lists matching movements and links to the corresponding catalog filter.

![Eighteen independently selected anatomical regions](trainer-regions.jpg)

## Asset generation and rendering

The [asset generator](../tools/build-athlete.py) combines original anatomical volumes into a continuous signed-distance surface. It extracts indexed triangles, assigns skin weights and inverse bind matrices, and writes the GLB. The bundled [transport representation](../mobile/src/trainer/athleteData.ts) contains the same bytes so the WebView can start offline on either platform. The asset, movement paths, equipment, muscle weights, color masks and material choices were created for GYMFLOW. No external model or motion-capture library is required. React Native WebView retains its upstream license.

The [skin renderer](../mobile/src/trainer/skin.ts) uploads the static model buffers once and deforms the body in the GPU vertex shader. The body normally takes one indexed draw call. The selection pass groups triangles by anatomical region. Adaptive pixel density limits GPU load, the loop sleeps while paused, and the viewer releases GPU buffers on unload. A continuous scrubber, phase buttons, playback speed, looping, camera presets, orbiting, pinch zoom and panning operate on the same pose.

## Reproduction and checks

Use Node.js 24+, Chromium and Python with NumPy, SciPy and Pillow. From the repository root on Windows, run the following commands.

```powershell
python tools/build-athlete.py
node --test mobile/tests/athlete.mjs
$env:CHROME_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
node mobile/tests/trainer.mjs
node tools/render-trainer-preview.mjs
node tools/render-trainer-preview.mjs --regions
```

The model test decodes the shipped GLB, compares it with the offline transport, checks normalized influences and joint indices, and verifies that the mesh is connected and each undirected edge belongs to two triangles. The graphics test evaluates five normalized cycle positions for every registered demonstration, renders the actual weighted mesh into the pick buffer, checks finite skeletal transforms and verifies visibility. It checks front, side and rear pick coverage for all 18 regions, plus finger deformation, sole contact, kettlebell height and camera/playback state. The graphics checks run in Chromium with a software GPU. Professional biomechanical assessment and physical-device performance measurements remain outstanding.
