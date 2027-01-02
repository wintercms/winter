<?php

namespace Backend\Tests\Widgets;

use Backend\Classes\Controller;
use Backend\Classes\FormField;
use Backend\Classes\FormWidgetBase;
use Backend\Classes\WidgetManager;
use Backend\Widgets\Form;
use System\Tests\Bootstrap\PluginTestCase;
use System\Tests\Concerns\MigratesDatabaseOnce;
use Winter\Storm\Database\Model;

class FormSaveDataTestModel extends Model
{
}

/**
 * A form widget that declines to save, as FileUpload and RelationManager do.
 */
class FormSaveDataNoSaveWidget extends FormWidgetBase
{
    protected $defaultAlias = 'formsavedatanosave';

    public function getSaveValue($value)
    {
        return FormField::NO_SAVE_DATA;
    }
}

/**
 * A form widget that saves the posted value transformed.
 */
class FormSaveDataUpperWidget extends FormWidgetBase
{
    protected $defaultAlias = 'formsavedataupper';

    public function getSaveValue($value)
    {
        return strtoupper($value);
    }
}

class FormSaveDataTest extends PluginTestCase
{
    use MigratesDatabaseOnce;

    public function setUp(): void
    {
        parent::setUp();

        WidgetManager::instance()->registerFormWidget(FormSaveDataNoSaveWidget::class, 'formsavedatanosave');
        WidgetManager::instance()->registerFormWidget(FormSaveDataUpperWidget::class, 'formsavedataupper');
    }

    protected function getSaveData(array $fields, array $data): array
    {
        $form = new Form(new Controller, [
            'model' => new FormSaveDataTestModel,
            'arrayName' => 'array',
            'fields' => $fields,
        ]);

        request()->setMethod('POST');
        request()->request->replace(['array' => $data]);

        return $form->getSaveData();
    }

    public function testWidgetDecliningToSaveDropsThePostedValue()
    {
        $data = $this->getSaveData([
            'title' => ['type' => 'text'],
            'file' => ['type' => 'formsavedatanosave'],
            'upper' => ['type' => 'formsavedataupper'],
        ], [
            'title' => 'Title',
            'file' => '/path/to/a/file',
            'upper' => 'abc',
        ]);

        $this->assertSame(['title' => 'Title', 'upper' => 'ABC'], $data);
    }

    public function testWidgetDecliningToSaveDropsANestedPostedValue()
    {
        $data = $this->getSaveData([
            'meta[note]' => ['type' => 'text'],
            'meta[file]' => ['type' => 'formsavedatanosave'],
            'other[file]' => ['type' => 'formsavedatanosave'],
        ], [
            'meta' => ['note' => 'Note', 'file' => '/path/to/a/file'],
            'other' => ['file' => '/path/to/a/file'],
        ]);

        // The sibling is kept, and a parent left empty is not saved as an empty array
        $this->assertSame(['meta' => ['note' => 'Note']], $data);
    }
}
