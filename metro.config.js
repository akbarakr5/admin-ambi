const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

config.resolver.alias = {
  '@': path.resolve(__dirname, './'),
};

// custom resolver to map absolute paths for empty-module.js to actual location
const originalResolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (typeof moduleName === 'string' && moduleName.includes('metro-runtime')) {
    console.log('resolver called for', moduleName);
  }
  if (
    typeof moduleName === 'string' &&
    moduleName.includes('metro-runtime') &&
    moduleName.includes('empty-module.js')
  ) {
    console.log('redirecting empty-module import to file');
    const target = path.resolve(
      __dirname,
      '..',
      'node_modules',
      'metro-config',
      'node_modules',
      'metro-runtime',
      'src',
      'modules',
      'empty-module.js'
    );
    return {
      type: 'sourceFile',
      filePath: target,
    };
  }
  if (originalResolve) {
    return originalResolve(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

// Exclude parent node_modules from watchFolders
config.watchFolders = [
  path.resolve(__dirname, '.'),
  // allow metro to resolve modules installed at the repository root
  path.resolve(__dirname, '..', 'node_modules'),
];

module.exports = config;
