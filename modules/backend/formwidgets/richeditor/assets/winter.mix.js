/* eslint-disable */
const mix = require('laravel-mix');
const path = require('path');
/* eslint-enable */

// Copies the Jodit editor from npm into vendor/jodit. To update Jodit, change its version in
// modules/backend/package.json, then run `php artisan mix:install` and `php artisan mix:compile -p module-backend.formwidgets.richeditor`
const jodit = path.dirname(require.resolve('jodit/package.json'));

mix.setPublicPath(__dirname);

mix.copy(
    [
        path.join(jodit, 'es2021/jodit.min.js'),
        path.join(jodit, 'es2021/jodit.min.css'),
        path.join(jodit, 'LICENSE.txt'),
    ],
    path.join(__dirname, 'vendor/jodit'),
);
