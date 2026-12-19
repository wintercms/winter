<?php

namespace Backend\Tests\FormWidgets;

use Backend\Classes\Controller;
use Backend\Classes\FormField;
use Backend\FormWidgets\Repeater;
use Backend\Models\User;
use Backend\Widgets\Form;
use System\Tests\Bootstrap\PluginTestCase;
use System\Tests\Concerns\MigratesDatabaseOnce;

/**
 * The Repeater partials print configuration values and, in group mode, each item's group code into HTML attributes.
 * Group codes arrive with posted and stored data, so the widget must keep only the groups it defines.
 *
 * @see modules/backend/formwidgets/repeater/partials/_repeater.php
 * @see modules/backend/formwidgets/repeater/partials/_repeater_item.php
 */
class RepeaterEscapingTest extends PluginTestCase
{
    use MigratesDatabaseOnce;

    protected const PAYLOAD = '"><script>window.pwned=1</script>';

    protected function makeRepeater($value, array $config = []): Repeater
    {
        $field = new FormField('items', 'items');
        $field->valueFrom = 'items';
        $field->value = $value;

        $controller = new Controller();
        $model = new User;
        $parentForm = new Form($controller, ['model' => $model, 'fields' => []]);

        return new Repeater($controller, $field, array_merge([
            'model' => $model,
            'parentForm' => $parentForm,
            'groups' => [
                'text' => [
                    'name' => 'Text',
                    'description' => 'Text block',
                    'icon' => 'icon-file',
                    'fields' => ['note' => ['label' => 'Note', 'type' => 'text']],
                ],
            ],
        ], $config));
    }

    public function testStoredGroupCodeIsNotPrintedRaw()
    {
        $html = $this->makeRepeater([['note' => 'kept', '_group' => 'text' . self::PAYLOAD]])->render();

        $this->assertStringContainsString('field-repeater-item', $html);
        $this->assertStringNotContainsString(self::PAYLOAD, $html);
        $this->assertSame(1, substr_count($html, '<script'), 'only the group palette template is a script element');
    }

    public function testConfiguredGroupCodeIsKept()
    {
        $html = $this->makeRepeater([['note' => 'kept', '_group' => 'text']])->render();

        $this->assertMatchesRegularExpression('/name="items\[0\]\[_group\]" value="text"/', $html);
    }

    public function testConfigurationValuesAreEncoded()
    {
        $html = $this->makeRepeater([], [
            'titleFrom' => self::PAYLOAD,
            'groups' => [
                'text' => ['name' => 'Text', 'description' => 'Text block', 'icon' => self::PAYLOAD, 'fields' => []],
            ],
        ])->render();

        $this->assertStringNotContainsString(self::PAYLOAD, $html);
        $this->assertSame(1, substr_count($html, '<script'), 'only the group palette template is a script element');
    }

    public function testSaveChecksTheGroupCodeOnRowsWithoutAnItemWidget()
    {
        // No stored rows and no loaded flag, so no item widget exists for the posted rows
        $saved = $this->makeRepeater([])->getSaveValue([
            ['note' => 'posted', '_group' => 'text' . self::PAYLOAD],
            ['note' => 'posted', '_group' => 'text'],
        ]);

        $this->assertNull($saved[0]['_group']);
        $this->assertSame('text', $saved[1]['_group']);
    }

    public function testScalarGroupCodesAreCastLikeTheOldLookup()
    {
        $html = $this->makeRepeater([['note' => 'kept', '_group' => true]], [
            'groups' => [
                '1' => [
                    'name' => 'One',
                    'description' => 'Group one',
                    'fields' => ['note' => ['label' => 'Note', 'type' => 'text']],
                ],
            ],
        ])->render();

        $this->assertMatchesRegularExpression('/name="items\[0\]\[_group\]" value="1"/', $html);
        $this->assertStringContainsString('value="kept"', $html);
    }
}
