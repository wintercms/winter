<?php

namespace Backend\Tests\FormWidgets;

use Backend\Classes\Controller;
use Backend\Classes\FormField;
use Backend\FormWidgets\CodeEditor;
use Backend\Tests\BackendTestCase;
use Winter\Storm\Database\Model;

class CodeEditorTest extends BackendTestCase
{
    protected FormField $field;

    protected function makeWidget(array $fieldConfig = [], array $widgetConfig = []): CodeEditor
    {
        $this->field = new FormField('code', 'Code');
        $this->field->displayAs('widget', $fieldConfig);

        return new CodeEditor(new Controller, $this->field, $fieldConfig + $widgetConfig + ['model' => new Model]);
    }

    protected function assertReadOnly(bool $expected, CodeEditor $widget): void
    {
        $this->assertStringContainsString(
            'data-read-only="' . ($expected ? 'true' : 'false') . '"',
            $widget->render()
        );
    }

    public function testEditableByDefault(): void
    {
        $this->assertReadOnly(false, $this->makeWidget());
    }

    public function testReadOnlyFromWidgetConfig(): void
    {
        $this->assertReadOnly(true, $this->makeWidget([], ['readOnly' => true]));
    }

    public function testReadOnlyWidgetConfigOverridesEditableField(): void
    {
        $field = new FormField('code', 'Code');
        $field->displayAs('widget', ['readOnly' => false]);

        $this->assertReadOnly(
            true,
            new CodeEditor(new Controller, $field, ['readOnly' => true, 'model' => new Model])
        );
    }

    /**
     * @dataProvider fieldFlagProvider
     */
    public function testFieldFlagSetAfterInit(string $flag): void
    {
        $widget = $this->makeWidget();
        $this->field->{$flag} = true;

        $this->assertReadOnly(true, $widget);
    }

    /**
     * @dataProvider fieldFlagProvider
     */
    public function testFieldFlagClearedAfterInit(string $flag): void
    {
        $widget = $this->makeWidget([$flag => true]);
        $this->assertReadOnly(true, $widget);

        $this->field->{$flag} = false;
        $this->assertReadOnly(false, $widget);
    }

    public function testReadOnlyClearedBeforeInit(): void
    {
        $field = new FormField('code', 'Code');
        $field->displayAs('widget', ['readOnly' => true]);
        $field->readOnly = false;

        $this->assertReadOnly(false, new CodeEditor(new Controller, $field, $field->config + ['model' => new Model]));
    }

    public static function fieldFlagProvider(): array
    {
        return [
            'readOnly' => ['readOnly'],
            'disabled' => ['disabled'],
        ];
    }
}
