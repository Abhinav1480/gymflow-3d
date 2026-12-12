module.exports = {
  extraSources: [
    // Public sources used by the custom native module and SQLCipher packaging plugin.
    {
      type: 'dir',
      filePath: 'modules/gymflow-vision',
      reasons: ['GYMFLOW native module'],
    },
    {
      type: 'dir',
      filePath: 'plugins',
      reasons: ['Native build configuration'],
    },
  ],
  ignorePaths: [
    'android/**/*',
    'ios/**/*',
    'modules/gymflow-vision/android/build/**/*',
    'modules/gymflow-vision/android/.gradle/**/*',
    'modules/gymflow-vision/android/.cxx/**/*',
    'modules/gymflow-vision/android/.kotlin/**/*',
  ],
};
