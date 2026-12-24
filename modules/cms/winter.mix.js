/* eslint-disable */
const mix = require('laravel-mix');
/* eslint-enable */

// Copies the CMS vendor libraries from npm. To update one, change its version in modules/cms/package.json, then follow "Updating a vendored library" in AGENTS.md
mix.setPublicPath(__dirname);

mix.copy(require.resolve('diff/dist/diff.js'), `${__dirname}/assets/vendor/jsdiff/diff.js`);
