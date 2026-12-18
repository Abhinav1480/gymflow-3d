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

## Equipment inventory

The 330 demonstrations use **45 visually distinct equipment families**. Each numbered entry below represents one identifiable implement, support or station. Multiple copies, attachment changes, bench angles, body positions and combinations of listed items count once. This is a family count for the exercise scenes. The renderer uses **three shared equipment geometry buffers** (box, cylinder and sphere) and **zero imported equipment models**. It builds the equipment procedurally at runtime.

| Group | Families | Inventory |
| --- | ---: | --- |
| Weights and loaded bars | 9 | 1. Dumbbell · 2. Straight barbell · 3. EZ curl bar · 4. Trap bar · 5. Pivoting landmine bar · 6. Kettlebell · 7. Loose weight plate · 8. Medicine ball · 9. Offset forearm lever |
| Portable resistance and accessories | 9 | 10. Long resistance band · 11. Mini loop band · 12. Finger loop band · 13. Suspension straps · 14. Stretching strap · 15. Towel · 16. Hand gripper · 17. Stability ball · 18. Sliding discs |
| Supports and fixtures | 10 | 19. Training bench · 20. Upright seat or stool · 21. Rack with fixed bar · 22. Support rail · 23. Step, block or riser · 24. Heel wedges · 25. Floor mat · 26. Wall or wall rail · 27. Doorway frame · 28. Preacher arm pad |
| Strength stations | 13 | 29. Cable tower · 30. Weight-stack lever station · 31. Pec deck · 32. Smith machine · 33. Hack squat sled · 34. Leg press sled · 35. Knee extension or curl station · 36. Hip abduction station · 37. Calf raise station · 38. Back extension bench · 39. Assisted pull-up or dip station · 40. Captain’s chair · 41. Push or drag sled |
| Cardio machines | 4 | 42. Treadmill · 43. Exercise bike · 44. Elliptical trainer · 45. Rowing ergometer |

**Shared setups.** Bench presses, chest-supported rows, elevated push-ups and hip thrusts use variations of the padded bench. Squat boxes, low steps and bell risers use raised blocks or padded supports. The fixed rack supplies the overhead grip for hangs and pull-ups and the low bar for inverted rows. The assisted pull-up and dip station adds a weight stack and knee support. Smith presses and squats share the guide rails.

Cable presses, flies, rows, pulldowns, curls, pushdowns, chops and standing ankle exercises use the tower with different anchor heights, grips or ankle attachments. Rope ends, bars, cuffs and pulleys are included in that family. Machine shoulder presses, chest presses, rows, curls, pullovers, raises and reverse flies reuse a pivoting lever arrangement with exercise-specific positions. The forward pec deck has its own overhead linkage. Leg extensions and leg curls share the knee-pivot roller. Seated and standing calf machines share a count, as do upright and recumbent bikes. The sled adds straps for dragging. Straps used for suspension rows and stretching are counted separately because their attachment and support arrangements differ.

**Verification and limits.** Inventory entries were traced through the production [base renderer](../../mobile/src/trainer/stage.ts), [station builder](../../mobile/src/trainer/motionEquipment.ts) and [equipment builder](../../mobile/src/trainer/atlasEquipment.ts), then compared with the exercise contact sheets above. Bars, bands, seats, handles, frames, moving pads and weights use schematic geometry. Some machines share the same frame or omit commercial-machine details. Cable segments connect directly to grips, and handheld weights follow the animated hand position. The renderer does not simulate load, collision forces or cable routing through a full pulley system.

