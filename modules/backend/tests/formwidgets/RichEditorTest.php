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

        $this->assertDirectoryDoesNotExist(base_path('modules/backend/formwidgets/richeditor/assets/vendor/froala'));
    }

    public function testEditorLanguageFollowsTheBackendLocale(): void
    {
        $widget = $this->makeWidget();
        $lang = function () {
            return $this->getValidEditorLang();
        };

        App::setLocale('en');
        $this->assertNull($lang->call($widget));

        App::setLocale('pt-BR');
        $this->assertSame('pt_br', $lang->call($widget));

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
