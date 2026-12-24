/* eslint-disable */
const mix = require('laravel-mix');
const fs = require('fs');
const path = require('path');
/* eslint-enable */

// Copies the Storm UI vendor libraries from npm. To update one, change its version in modules/system/package.json, then follow "Updating a vendored library" in AGENTS.md
const npm = (name, file) => path.join(path.dirname(require.resolve(`${name}/package.json`)), file);
const vendor = (file) => path.join(__dirname, 'vendor', file);

mix.setPublicPath(__dirname);

mix
    .copy(
        ['dropdown', 'tab', 'tooltip', 'transition'].map((plugin) => npm('bootstrap', `js/${plugin}.js`)),
        vendor('bootstrap/js'),
    )
    .copy(
        [
            npm('moment', 'moment.js'),
            npm('moment', 'LICENSE'),
            npm('moment-timezone', 'builds/moment-timezone-with-data.js'),
        ],
        vendor('moment'),
    )
    .copy(npm('moment', 'locale'), vendor('moment/locale'))
    .copy(npm('jquery-mousewheel', 'jquery.mousewheel.js'), vendor('mousewheel/mousewheel.js'))
    .copy(npm('mustache', 'mustache.js'), vendor('mustache/mustache.js'))
    .copy(npm('pikaday', 'README.md'), vendor('pikaday/README.md'))
    .copy(npm('pikaday', 'css/pikaday.css'), vendor('pikaday/css/pikaday.css'))
    .copy([npm('pikaday', 'pikaday.js'), npm('pikaday', 'plugins/pikaday.jquery.js')], vendor('pikaday/js'))
    // Select2's styles are Winter's own
    .copy(npm('select2', 'dist/js/select2.full.js'), vendor('select2/js/select2.full.js'))
    .copy(npm('select2', 'dist/js/i18n/*.js'), vendor('select2/js/i18n'))

    // Winter displays Arabic dates with Western digits, see https://github.com/octobercms/october/issues/5213
    .after(() => {
        const arabic = vendor('moment/locale/ar.js');

        fs.writeFileSync(arabic, fs.readFileSync(arabic, 'utf8').replace(/(\d): '[٠-٩]'/g, "$1: '$1'"));

        // Pikaday's npm release marks its files as executable
        ['README.md', 'css/pikaday.css', 'js/pikaday.js', 'js/pikaday.jquery.js']
            .forEach((file) => fs.chmodSync(vendor(`pikaday/${file}`), 0o644));
    });
