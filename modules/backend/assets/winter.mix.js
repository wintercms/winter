/* eslint-disable */
const mix = require('laravel-mix');
const fs = require('fs');
const path = require('path');
/* eslint-enable */

// Copies the Backend vendor libraries from npm. To update one, change its version in modules/backend/package.json, then follow "Updating a vendored library" in AGENTS.md
const npm = (name, file) => path.join(path.dirname(require.resolve(`${name}/package.json`)), file);
const isotope = path.join(__dirname, '../widgets/reportcontainer/assets/vendor/isotope');

mix.setPublicPath(__dirname);

mix
    .copy(npm('dropzone', 'dist/dropzone.js'), path.join(__dirname, 'vendor/dropzone/dropzone.js'))
    .copy(npm('isotope-layout', 'dist/isotope.pkgd.js'), path.join(isotope, 'jquery.isotope.js'))
    .copy(npm('isotope-layout', 'dist/isotope.pkgd.min.js'), path.join(isotope, 'jquery.isotope.min.js'))
    .copy([npm('jquery-jcrop', 'MIT-LICENSE.txt'), npm('jquery-jcrop', 'README.md')], path.join(__dirname, 'vendor/jcrop'))
    .copy([npm('jquery-jcrop', 'css/Jcrop.gif'), npm('jquery-jcrop', 'css/jquery.Jcrop.min.css')], path.join(__dirname, 'vendor/jcrop/css'))
    .copy(npm('jquery-jcrop', 'js/jquery.Jcrop.js'), path.join(__dirname, 'vendor/jcrop/js/jquery.Jcrop.js'))
    .copy(npm('jquery', 'dist/jquery.min.js'), path.join(__dirname, 'js/vendor/jquery.min.js'))
    .copy(npm('jquery.cookie', 'jquery.cookie.js'), path.join(__dirname, 'js/vendor/jquery.cookie.js'))

    // The source map of jQuery Migrate is not included, so remove the reference to it
    .after(() => {
        const jquery = fs.readFileSync(npm('jquery', 'dist/jquery.min.js'), 'utf8');
        const migrate = fs.readFileSync(npm('jquery-migrate', 'dist/jquery-migrate.min.js'), 'utf8')
            .replace(/\/\/# sourceMappingURL=.*/, '');

        fs.writeFileSync(path.join(__dirname, 'js/vendor/jquery-migrate.min.js'), migrate);
        fs.writeFileSync(path.join(__dirname, 'js/vendor/jquery-and-migrate.min.js'), jquery + migrate);
    });
