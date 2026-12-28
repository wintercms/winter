<?php

namespace Backend\Tests\Widgets;

use ApplicationException;
use Backend\Classes\Controller as BackendController;
use Backend\Classes\FormField;
use Backend\FormWidgets\RichEditor;
use Backend\Widgets\MediaManager;
use Config;
use File;
use Illuminate\Http\UploadedFile;
use Request;
use System\Tests\Bootstrap\PluginTestCase;
use System\Tests\Concerns\MigratesDatabaseOnce;

/**
 * Files in the Media Library are referenced by path from published content, so nothing may
 * take the place of an existing one unless the user asked for that.
 */
class MediaManagerConflictTest extends PluginTestCase
{
    use MigratesDatabaseOnce;

    public function setUp(): void
    {
        parent::setUp();

        $this->app->useStoragePath(base_path('storage/temp'));

        Config::set('filesystems.disks.test_local', [
            'driver' => 'local',
            'root'   => storage_path('app'),
            'url'    => '/storage/temp/app',
        ]);
        Config::set('cms.storage.media', [
            'disk'   => 'test_local',
            'folder' => 'media',
            'path'   => '/storage/temp/app/media',
        ]);

        File::makeDirectory(storage_path('app/media/docs'), 0777, true, true);
    }

    public function tearDown(): void
    {
        File::deleteDirectory(storage_path('app/media'));

        parent::tearDown();
    }

    public function testUploadKeepsTheExistingFile()
    {
        $this->store(['docs/report.txt' => 'original']);

        $this->assertEquals('/storage/temp/app/media/docs/report_1.txt', $this->upload('report.txt', 'second'));
        $this->assertEquals('/storage/temp/app/media/docs/report_2.txt', $this->upload('report.TXT', 'third'));

        $this->assertLibrary([
            'docs/report.txt' => 'original',
            'docs/report_1.txt' => 'second',
            'docs/report_2.txt' => 'third',
        ]);
    }

    public function testUploadKeepsAFileWhoseNameIsCleanedToTheSameOne()
    {
        $this->upload('plan (1).txt', 'first');
        $this->upload('plan [1].txt', 'second');

        $this->assertLibrary(['docs/plan-1.txt' => 'first', 'docs/plan-1_1.txt' => 'second']);
    }

    public function testUploadReplacesTheExistingFileOnRequest()
    {
        $this->store(['docs/report.txt' => 'original']);

        $link = $this->upload('report.txt', 'second', ['replace_existing' => '1']);

        $this->assertEquals('/storage/temp/app/media/docs/report.txt', $link);
        $this->assertLibrary(['docs/report.txt' => 'second']);
    }

    public function testRichEditorUploadKeepsTheExistingFile()
    {
        $this->store(['uploaded-files/photo.txt' => 'original']);

        $editor = new RichEditor(new BackendController(), new FormField('content', 'Content'));

        $this->assertEquals(
            '/storage/temp/app/media/uploaded-files/photo_1.txt',
            $this->upload('photo.txt', 'second', [], $editor)
        );
        $this->assertLibrary([
            'uploaded-files/photo.txt' => 'original',
            'uploaded-files/photo_1.txt' => 'second',
        ]);
    }

    public function testConflictCheckReportsTheNamesThatAreTaken()
    {
        $this->store(['docs/report.txt' => '', 'docs/plan-1.txt' => '', 'elsewhere.txt' => '']);

        Request::merge([
            'path' => '/docs',
            'names' => ['new.txt', 'report.TXT', 'elsewhere.txt', 'blocked.php', 'plan (1).txt', ['report.txt']],
        ]);

        $this->assertEquals(
            [1 => 'report.txt', 4 => 'plan-1.txt'],
            (array) $this->manager()->onCheckUploadConflicts()['conflicts']
        );
    }

    protected function manager(): MediaManager
    {
        return new MediaManager(new BackendController(), 'manager');
    }

    /**
     * Uploads a file to the "docs" folder, unless the widget has its own, and returns its URL
     */
    protected function upload(string $name, string $contents, array $data = [], $widget = null): string
    {
        $source = storage_path('app/media-upload');
        File::put($source, $contents);

        try {
            request()->setMethod('POST');
            request()->files->set('file_data', new UploadedFile($source, $name, null, null, true));
            // The request caches the files it has converted
            (fn () => $this->convertedFiles = null)->call(request());
            Request::merge(['path' => '/docs'] + $data);

            $response = ($widget ?? $this->manager())->onUpload();
        } finally {
            File::delete($source);
        }

        return $response->getOriginalContent()['link'];
    }

    protected function store(array $files): void
    {
        foreach ($files as $path => $contents) {
            $path = storage_path('app/media/' . $path);
            File::ensureDirectoryExists(dirname($path));
            File::put($path, $contents);
        }
    }

    /**
     * @param array $expected The contents of every file in the library, by path
     */
    protected function assertLibrary(array $expected): void
    {
        $actual = [];

        foreach (File::allFiles(storage_path('app/media')) as $file) {
            $actual[str_replace('\\', '/', $file->getRelativePathname())] = $file->getContents();
        }

        ksort($expected);
        ksort($actual);

        $this->assertSame($expected, $actual);
    }
}
