const { withProjectBuildGradle, withAppBuildGradle } = require('expo/config-plugins');

function alignNativeToolchain(config) {
  return withProjectBuildGradle(config, mod => {
    const marker = '// Align native libraries (including SQLCipher) with the app';
    if (!mod.modResults.contents.includes(marker)) {
      mod.modResults.contents += `
${marker}'s NDK.
subprojects { child ->
  child.plugins.withId("com.android.library") {
    child.androidComponents.finalizeDsl { android ->
      android.ndkVersion = rootProject.ext.ndkVersion
      if (System.getProperty("os.name").startsWith("Windows") &&
          child.name in ["expo-sqlite", "expo-modules-core"]) {
        // Windows short names can make clang++ select the C linker driver.
        android.defaultConfig.externalNativeBuild.cmake.arguments.add(
          "-DCMAKE_CXX_STANDARD_LIBRARIES=-lc++_shared -latomic -lm"
        )
      }
    }
  }
}
`;
    }
    // Keep regenerated and previously prebuilt Windows projects in sync.
    mod.modResults.contents = mod.modResults.contents.replace(
      'child.name in ["expo-sqlite", "expo-modules-core"]',
      'child.name in ["expo-sqlite", "expo-modules-core", "react-native-reanimated", "shopify_react-native-skia"]'
    );
    // Bound parallel C++ jobs on Windows. Ninja otherwise launches one heavy
    // compiler per logical core alongside Metro, Gradle and the Kotlin daemon.
    if (!mod.modResults.contents.includes('CMAKE_JOB_POOL_COMPILE')) {
      mod.modResults.contents = mod.modResults.contents.replace(
        '// Windows short names can make clang++ select the C linker driver.',
        `if (child.name in ["react-native-reanimated", "shopify_react-native-skia"]) {
          android.defaultConfig.externalNativeBuild.cmake.arguments.addAll([
            "-DCMAKE_JOB_POOLS=compile=2", "-DCMAKE_JOB_POOL_COMPILE=compile"
          ])
        }
        // Windows short names can make clang++ select the C linker driver.`
      );
    }
    // RelWithDebInfo under node_modules leaves too little room for Ninja's object names.
    // Put intermediate CMake output in the ignored Android tree for this checkout.
    if (!mod.modResults.contents.includes('buildStagingDirectory = rootProject.file(".cxx/rea")')) {
      const anchor = '// Windows short names can make clang++ select the C linker driver.';
      mod.modResults.contents = mod.modResults.contents.replace(anchor, [
        'if (child.name == "react-native-reanimated") {',
        '          android.externalNativeBuild.cmake.buildStagingDirectory = rootProject.file(".cxx/rea")',
        '        }',
        '        ' + anchor
      ].join('\n'));
    }
    return mod;
  });
}

function configureSigning(config) {
  return withAppBuildGradle(config, mod => {
    let gradle = mod.modResults.contents;
    // The legacy RN renderer does not apply the architecture filter to AARs.
    if (!gradle.includes('ndk.abiFilters.addAll(architectures')) {
      gradle = gradle.replace(/defaultConfig\s*\{/, match => match + `
        def architectures = findProperty("reactNativeArchitectures")
        if (architectures) ndk.abiFilters.addAll(architectures.split(",").toList())
`);
      mod.modResults.contents = gradle;
    }
    if (!gradle.includes('plugins/openssl-runtime.gradle')) {
      gradle += "\napply from: file('../../plugins/openssl-runtime.gradle')\n";
      mod.modResults.contents = gradle;
    }
    if (gradle.includes('System.getenv("GYMFLOW_KEYSTORE")')) return mod;
    const signingBlock = /signingConfigs\s*\{/;
    const previewKey = `
        if (System.getenv("GYMFLOW_KEYSTORE")) {
            gymflow {
                storeFile file(System.getenv("GYMFLOW_KEYSTORE"))
                storePassword System.getenv("GYMFLOW_STORE_PASSWORD")
                keyAlias System.getenv("GYMFLOW_KEY_ALIAS")
                keyPassword System.getenv("GYMFLOW_KEY_PASSWORD")
            }
        }`;
    const releaseKey = /(release\s*\{(?:(?!\n\s*}).)*?)signingConfig signingConfigs\.debug/s;
    if (!signingBlock.test(gradle) || !releaseKey.test(gradle)) {
      throw Error('The native Android template changed; review the signing configuration.');
    }
    gradle = gradle.replace(signingBlock, match => match + previewKey);
    mod.modResults.contents = gradle.replace(releaseKey, '$1if (signingConfigs.findByName("gymflow")) signingConfig signingConfigs.gymflow');
    return mod;
  });
}

module.exports = config => configureSigning(alignNativeToolchain(config));


