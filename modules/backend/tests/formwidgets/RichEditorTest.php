<?php

namespace Backend\Tests\FormWidgets;

use Backend\Classes\Controller;
use Backend\Classes\FormField;
use Backend\FormWidgets\RichEditor;
use Illuminate\Support\Facades\App;
use System\Tests\Bootstrap\PluginTestCase;
use System\Tests\Concerns\MigratesDatabaseOnce;

class RichEditorTest extends PluginTestCase
{
    use MigratesDatabaseOnce;

    public function testEditorAssetsExist(): void
    {
        foreach ([
            'vendor/jodit/jodit.min.js',
            'vendor/jodit/jodit.min.css',
            'vendor/jodit/LICENSE.txt',
            'js/froala.js',
            'js/richeditor.js',
            'css/richeditor.css',
        ] as $path) {
            $this->assertFileExists(base_path('modules/backend/formwidgets/richeditor/assets/' . $path));
        }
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

    public function testLoadsTheJoditEditorAssets(): void
    {
        $assets = $this->assetsOf($this->makeWidget());

        $this->assertStringContainsString('richeditor/assets/vendor/jodit/jodit.min.js', $assets['js']);
        $this->assertStringContainsString('richeditor/assets/js/froala.js', $assets['js']);
        $this->assertStringContainsString('richeditor/assets/js/richeditor.js', $assets['js']);
        $this->assertStringContainsString('richeditor/assets/vendor/jodit/jodit.min.css', $assets['css']);
        $this->assertStringContainsString('richeditor/assets/css/richeditor.css', $assets['css']);
        $this->assertStringNotContainsString('build-min.js', $assets['js']);
        $this->assertStringNotContainsString('vendor/froala', $assets['js']);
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
