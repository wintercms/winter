<?php

namespace Backend\Tests\FormWidgets;

use Backend\Classes\Controller;
use Backend\Classes\FormField;
use Backend\FormWidgets\RichEditor;
use Backend\Models\Preference;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\Config;
use System\Models\Parameter;
use System\Tests\Bootstrap\PluginTestCase;
use System\Tests\Concerns\MigratesDatabaseOnce;

class RichEditorTest extends PluginTestCase
{
    use MigratesDatabaseOnce;

    public function testEditorAssetsExist(): void
    {
        $assets = base_path('modules/backend/formwidgets/richeditor/assets/');

        foreach ([
            'js/build-min.js',
            'js/build-plugins-min.js',
            'js/froala.js',
            'js/richeditor.js',
            'vendor/jodit/jodit.min.css',
            'vendor/jodit/LICENSE.txt',
            'css/richeditor.css',
        ] as $path) {
            $this->assertFileExists($assets . $path);
        }

        // Plugins written for Froala load these files by path, so they hold the editor and its styles
        $this->assertStringContainsString('Version: v4.21.2', file_get_contents($assets . 'js/build-min.js'));
        $this->assertStringContainsString(
            trim(file_get_contents($assets . 'vendor/jodit/jodit.min.css')),
            file_get_contents($assets . 'css/richeditor.css')
        );
    }

    public function testEditorLanguageFollowsTheBackendLocale(): void
    {
        $widget = $this->makeWidget();
        $lang = function () {
            return $this->getValidEditorLang();
        };

        $expected = [
            'en' => null,
            'en-gb' => null,
            'pt-BR' => 'pt_br',
            'de' => 'de',
            'zh-tw' => 'zh_tw',
            // Jodit names these languages differently
            'cs' => 'cs_cz',
            'uk' => 'ua',
            'nb-no' => 'no',
            'kr' => 'ko',
            'pt-pt' => 'pt_br',
            // Regional locales without their own translation use the base language
            'fr-ca' => 'fr',
            'es-ar' => 'es',
            // Languages Jodit does not have show English
            'th' => null,
            'da' => null,
        ];

        foreach ($expected as $locale => $editorLang) {
            App::setLocale($locale);
            $this->assertSame($editorLang, $lang->call($widget), "Locale $locale");
        }

        App::setLocale('en');
    }

    public function testSavesAnEmptyEditorAsAnEmptyString(): void
    {
        $widget = $this->makeWidget();

        foreach ([
            '',
            '<p><br></p>',
            '<p></p>',
            "<p><br/></p>\n<p>&nbsp;</p>",
            '<div> <br> </div>',
            "<p>\u{00A0}\u{FEFF}</p>",
        ] as $value) {
            $this->assertSame('', $widget->getSaveValue($value), $value);
        }
    }

    public function testSavesOtherValuesUnchanged(): void
    {
        $widget = $this->makeWidget();

        foreach ([
            '<p>a</p>',
            '<p><br></p><p>0</p>',
            '<p><img src="/a.png"></p>',
            '<p><iframe src="https://example.com"></iframe></p>',
            '<p><embed src="/a.swf"></p>',
            '<hr>',
            '<table><tr><td></td></tr></table>',
            '<p><a href="/x"></a></p>',
            " <p>a</p>\n",
            '<div id="map"></div>',
            '<p id="top"></p>',
            '<div class="x"> <br> </div>',
        ] as $value) {
            $this->assertSame($value, $widget->getSaveValue($value), $value);
        }

        $this->assertNull($widget->getSaveValue(null));
    }

    public function testLoadsTheEditorFromThePathsFroalaUsed(): void
    {
        $assets = $this->assetsOf($this->makeWidget());

        $this->assertStringContainsString('richeditor/assets/js/build-min.js', $assets['js']);
        $this->assertStringContainsString('richeditor/assets/js/build-plugins-min.js', $assets['js']);
        $this->assertStringNotContainsString('richeditor/assets/js/richeditor.js', $assets['js']);
        $this->assertStringContainsString('richeditor/assets/css/richeditor.css', $assets['css']);
        $this->assertStringNotContainsString('vendor/jodit', $assets['css']);
        $this->assertStringNotContainsString('vendor/froala', $assets['js']);
    }

    public function testLoadsTheWidgetScriptsSeparatelyWhenBackendAssetsAreDecompiled(): void
    {
        Config::set('develop.decompileBackendAssets', true);

        $assets = $this->assetsOf($this->makeWidget());

        $this->assertStringContainsString('richeditor/assets/js/build-min.js', $assets['js']);
        $this->assertStringContainsString('richeditor/assets/js/froala.js', $assets['js']);
        $this->assertStringContainsString('richeditor/assets/js/richeditor.js', $assets['js']);
        $this->assertStringNotContainsString('build-plugins-min.js', $assets['js']);
    }

    public function testSourceViewGetsTheCodeEditorAssetsAndTheUsersCodeEditorPreferences(): void
    {
        $preferences = Preference::instance();
        $preferences->editor_theme = 'one-dark-pro.json';
        $preferences->editor_show_minimap = false;
        $preferences->editor_auto_closing = false;

        $config = (function () {
            return $this->getCodeEditorConfig();
        })->call($this->makeWidget());

        $this->assertStringEndsWith(
            'modules/backend/formwidgets/codeeditor/assets/js/build/codeeditor.bundle.js?v' . Parameter::get('system::core.build', 1),
            $config['js']
        );
        $this->assertStringContainsString('modules/backend/formwidgets/codeeditor/assets/css/codeeditor.css?v', $config['css']);
        $this->assertSame('one-dark-pro.json', $config['options']['theme']);
        $this->assertFalse($config['options']['showMinimap']);
        // By the code editor's data attribute name
        $this->assertFalse($config['options']['autoCloseTags']);
        $this->assertArrayNotHasKey('autoClosing', $config['options']);

        // The code editor's assets are only loaded when the source view is first opened
        $this->assertStringNotContainsString('codeeditor', $this->assetsOf($this->makeWidget())['js']);
    }

    protected function assetsOf(RichEditor $widget): array
    {
        $paths = $widget->getAssetPaths();

        return [
            'js' => implode(' ', array_keys($paths['js'] ?? [])) . ' ' . implode(' ', $paths['js'] ?? []),
            'css' => implode(' ', array_keys($paths['css'] ?? [])) . ' ' . implode(' ', $paths['css'] ?? []),
        ];
    }

    protected function makeWidget(array $config = []): RichEditor
    {
        return new RichEditor(new Controller(), new FormField('test', 'Test'), $config);
    }
}
