# Exercise motion review

The eight contact sheets show the production trainer at 33% of each exercise cycle. Each exercise uses its default camera, skinned athlete and equipment. The images follow trainer registry order.

| Exercise numbers | Sheet |
| --- | --- |
| 1–42 | [Sheet 1](exercises-01.jpg) |
| 43–84 | [Sheet 2](exercises-02.jpg) |
| 85–126 | [Sheet 3](exercises-03.jpg) |
| 127–168 | [Sheet 4](exercises-04.jpg) |
| 169–210 | [Sheet 5](exercises-05.jpg) |
| 211–252 | [Sheet 6](exercises-06.jpg) |
| 253–294 | [Sheet 7](exercises-07.jpg) |
| 295–330 | [Sheet 8](exercises-08.jpg) |

Set `CHROME_PATH` to a local Chromium executable and run `node tools/review-motion-atlas.mjs` from the repository root to regenerate the sheets. Visual review covered one frame for every exercise. Corrections included hip thrust position, cable mast visibility and default camera angles.

`node mobile/tests/motionPaths.mjs` samples the 315 added animations at 25 positions per cycle. The checks cover joint coordinates, segment length, ground clearance, movement and equipment geometry. `node mobile/tests/trainer.mjs` exercises the complete production renderer. These are engineering checks. Exercise technique and medical suitability have not been independently validated.
