/* eslint-disable */
const mix = require('laravel-mix');
const path = require('path');
/* eslint-enable */

// Copies the Jodit editor from npm. To update Jodit, change its version in
// modules/backend/package.json, then run `php artisan mix:install` and `php artisan mix:compile -p module-backend.formwidgets.richeditor`
const jodit = path.dirname(require.resolve('jodit/package.json'));

mix.setPublicPath(__dirname);

mix
    // As with Froala, js/build-min.js is the editor itself, and the asset combiner builds Winter's code into
    // js/build-plugins-min.js. The editor is copied as it is, as the combiner's minifier would change it
    .copy(path.join(jodit, 'es2021/jodit.min.js'), path.join(__dirname, 'js/build-min.js'))
    // Its styles are included in css/richeditor.css
    .copy(
        [
            path.join(jodit, 'es2021/jodit.min.css'),
            path.join(jodit, 'LICENSE.txt'),
        ],
        path.join(__dirname, 'vendor/jodit'),
    );
