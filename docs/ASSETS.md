# Assets and third-party data

| Material | Origin and rights |
| --- | --- |
| GYMFLOW mark, icon and splash artwork | Original raster artwork created for this project. No external logo or brand asset was imported. |
| Dashboard equipment photograph-style render | Original 3D scene and materials, rendered with Blender. Rebuild from the repository root with Blender in background mode and the supplied Python script. [Scene generator](../tools/equipment.py) |
| Human trainer, equipment and muscle map | Original procedural geometry, motion definitions and selection regions. The app bundles its WebGL code and requires no model download. [Trainer asset inventory](trainer-assets.md) |
| Interface icons | Feather via @expo/vector-icons. Feather is MIT licensed. Preserve the upstream notices when redistributing. [Feather license](https://github.com/feathericons/feather/blob/main/LICENSE) |
| Encrypted storage | SQLCipher via Expo SQLite and the matching Android OpenSSL runtime. The Android staging script packages the upstream OpenSSL license in the APK. [Runtime packaging](../mobile/plugins/openssl-runtime.gradle) |
| Typography | Device system fonts. The app uses the bundled Feather icon font for symbols. |
| Nutrition data | USDA SR Legacy records, a separately attributed manufacturer label, and calculated recipes. Barcode results retain Open Food Facts attribution. See the source notes for terms and record-level provenance. [Nutrition sources](../mobile/src/wellness/SOURCES.md) |
| Native vision and health services | Android uses bundled ML Kit pose and image labeling. iOS uses Apple Vision. The optional workout export uses the OS health framework. Platform SDK terms apply. |

JavaScript and native dependencies retain their own licenses. Locked dependency versions are listed in the mobile and backend package lockfiles.
