<?php

namespace Backend\FormWidgets;

use Backend\Classes\FormWidgetBase;
use Backend\Facades\Backend;
use Backend\Facades\BackendAuth;
use Backend\Models\EditorSetting;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Lang;
use Illuminate\Support\Facades\Request;
use System\Models\Parameter;
use Winter\Storm\Support\Facades\Event;

/**
 * Rich Editor
 * Renders a rich content editor field.
 *
 * @package winter\wn-backend-module
 * @author Alexey Bobkov, Samuel Georges
 */
class RichEditor extends FormWidgetBase
{
    use \Backend\Traits\UploadableWidget;

    //
    // Configurable properties
    //

    /**
     * @var boolean Determines whether content has HEAD and HTML tags.
     */
    public $fullPage = false;

    /**
     * @var boolean Determines whether content has HEAD and HTML tags.
     */
    public $toolbarButtons;

    /**
     * @var boolean If true, the editor is set to read-only mode
     */
    public $readOnly = false;

    /**
     * @var string|null Path in the Media Library where uploaded files should be stored. If null it will be pulled from Request::input('path');
     */
    public $uploadPath = '/uploaded-files';

    //
    // Object properties
    //

    /**
     * @inheritDoc
     */
    protected $defaultAlias = 'richeditor';

    /**
     * @inheritDoc
     */
    public function init()
    {
        if ($this->formField->disabled) {
            $this->readOnly = true;
        }

        $this->fillFromConfig([
            'fullPage',
            'readOnly',
            'toolbarButtons',
        ]);
    }

    /**
     * @inheritDoc
     */
    public function render()
    {
        $this->prepareVars();
        return $this->makePartial('richeditor');
    }

    /**
     * Prepares the list data
     */
    public function prepareVars()
    {
        $this->vars['field'] = $this->formField;
        $this->vars['editorLang'] = $this->getValidEditorLang();
        $this->vars['fullPage'] = $this->fullPage;
        $this->vars['stretch'] = $this->formField->stretch;
        $this->vars['size'] = $this->formField->size;
        $this->vars['readOnly'] = $this->readOnly;
        $this->vars['name'] = $this->getFieldName();
        $this->vars['value'] = $this->getLoadValue();
        $this->vars['toolbarButtons'] = $this->evalToolbarButtons();
        $this->vars['useMediaManager'] = BackendAuth::getUser()->hasAccess('media.manage_media');

        $this->vars['globalToolbarButtons'] = EditorSetting::getConfigured('html_toolbar_buttons');
        $this->vars['allowEmptyTags'] = EditorSetting::getConfigured('html_allow_empty_tags');
        $this->vars['allowTags'] = EditorSetting::getConfigured('html_allow_tags');
        $this->vars['allowAttributes'] = EditorSetting::getConfigured('html_allow_attributes');
        $this->vars['noWrapTags'] = EditorSetting::getConfigured('html_no_wrap_tags');
        $this->vars['removeTags'] = EditorSetting::getConfigured('html_remove_tags');
        $this->vars['lineBreakerTags'] = EditorSetting::getConfigured('html_line_breaker_tags');

        $this->vars['imageStyles'] = EditorSetting::getConfiguredStyles('html_style_image');
        $this->vars['linkStyles'] = EditorSetting::getConfiguredStyles('html_style_link');
        $this->vars['paragraphStyles'] = EditorSetting::getConfiguredStyles('html_style_paragraph');
        $this->vars['paragraphFormats'] = EditorSetting::getConfiguredFormats('html_paragraph_formats');
        $this->vars['tableStyles'] = EditorSetting::getConfiguredStyles('html_style_table');
        $this->vars['tableCellStyles'] = EditorSetting::getConfiguredStyles('html_style_table_cell');

        $this->vars['codeEditor'] = $this->getCodeEditorConfig();
    }

    /**
     * Returns what the source view needs to show the code editor: its assets, which are only loaded when the source
     * view is first opened, and the user's code editor preferences, by the code editor's data attribute names.
     */
    protected function getCodeEditorConfig(): array
    {
        $build = '?v' . Parameter::get('system::core.build', 1);
        $options = CodeEditor::getEditorPreferences();
        $options['autoCloseTags'] = $options['autoClosing'];
        unset($options['autoClosing']);

        return [
            'js' => $this->getAssetPath('/modules/backend/formwidgets/codeeditor/assets/js/build/codeeditor.bundle.js') . $build,
            'css' => $this->getAssetPath('/modules/backend/formwidgets/codeeditor/assets/css/codeeditor.css') . $build,
            'options' => $options,
        ];
    }

    /**
     * Returns an empty string for an editor that holds only empty paragraphs without attributes, line breaks and
     * whitespace, so an untouched field stays empty and a required field rejects it.
     * @inheritDoc
     */
    public function getSaveValue($value)
    {
        if (!is_string($value)) {
            return $value;
        }

        $remainder = preg_replace('/<\/?(?:p|div)\s*>|<br\s*\/?>|&nbsp;|&#160;|[\s\x{00A0}\x{FEFF}]+/iu', '', $value);

        return $remainder === '' ? '' : $value;
    }

    /**
     * Determine the toolbar buttons to use based on config.
     * @return string
     */
    protected function evalToolbarButtons()
    {
        $buttons = $this->toolbarButtons;

        if (is_string($buttons)) {
            $buttons = array_map(function ($button) {
                return strlen($button) ? $button : '|';
            }, explode('|', $buttons));
        }

        return $buttons;
    }

    public function onLoadPageLinksForm()
    {
        $this->vars['links'] = $this->getPageLinksArray();
        return $this->makePartial('page_links_form');
    }

    /**
     * @inheritDoc
     */
    protected function loadAssets()
    {
        // As with Froala, build-min.js is the editor and build-plugins-min.js is Winter's code for it
        $this->addCss('css/richeditor.css', 'core');
        $this->addJs('js/build-min.js', 'core');

        if (Config::get('develop.decompileBackendAssets', false)) {
            foreach (Backend::decompileAsset($this->getAssetPath('js/build-plugins.js')) as $script) {
                $this->addJs($script, 'core');
            }
        } else {
            $this->addJs('js/build-plugins-min.js', 'core');
        }
    }

    /**
     * The languages that Jodit includes, by their Jodit code.
     */
    protected const EDITOR_LANGUAGES = [
        'ar', 'az', 'cs_cz', 'de', 'en', 'es', 'fa', 'fi', 'fr', 'he', 'hu', 'id', 'it', 'ja', 'ko', 'mn', 'nl', 'no',
        'pl', 'pt_br', 'ru', 'sk', 'sv', 'tr', 'ua', 'zh_cn', 'zh_tw',
    ];

    /**
     * Winter locales whose Jodit language has a different code.
     */
    protected const EDITOR_LANGUAGE_ALIASES = [
        'cs' => 'cs_cz',
        'kr' => 'ko',
        'nb_no' => 'no',
        'pt_pt' => 'pt_br',
        'uk' => 'ua',
    ];

    /**
     * Returns the Jodit language for the backend locale, or null when that is English or Jodit does not have it,
     * in which case the editor shows English. A regional locale without its own translation, such as fr-ca,
     * uses its base language.
     * @return string|null
     */
    protected function getValidEditorLang()
    {
        $locale = str_replace('-', '_', strtolower(App::getLocale()));

        foreach ([$locale, strtok($locale, '_')] as $code) {
            $code = static::EDITOR_LANGUAGE_ALIASES[$code] ?? $code;

            if (in_array($code, static::EDITOR_LANGUAGES, true)) {
                return $code === 'en' ? null : $code;
            }
        }

        return null;
    }

    /**
     * Returns a list of registered page link types.
     * This is reserved functionality for separating the links by type.
     * @return array Returns an array of registered page link types
     */
    protected function getPageLinkTypes()
    {
        $result = [];

        /**
         * @event backend.richeditor.listTypes
         * Register additional "page link types" to the RichEditor FormWidget
         *
         * Example usage:
         *
         *     Event::listen('backend.richeditor.listTypes', function () {
         *          return [
         *              'my-identifier' => 'author.plugin::lang.richeditor.link_types.my_identifier',
         *          ];
         *     });
         *
         */
        $apiResult = Event::fire('backend.richeditor.listTypes');
        if (is_array($apiResult)) {
            foreach ($apiResult as $typeList) {
                if (!is_array($typeList)) {
                    continue;
                }

                foreach ($typeList as $typeCode => $typeName) {
                    $result[$typeCode] = $typeName;
                }
            }
        }

        return $result;
    }

    protected function getPageLinks($type)
    {
        $result = [];

        /**
         * @event backend.richeditor.getTypeInfo
         * Register additional "page link types" to the RichEditor FormWidget
         *
         * Example usage:
         *
         *     Event::listen('backend.richeditor.getTypeInfo', function ($type) {
         *          if ($type === 'my-identifier') {
         *              return [
         *                  'https://example.com/page1' => 'Page 1',
         *                  'https://example.com/parent-page' => [
         *                      'title' => 'Parent Page',
         *                      'links' => [
         *                          'https://example.com/child-page' => 'Child Page',
         *                      ],
         *                  ],
         *              ];
         *          }
         *     });
         *
         */
        $apiResult = Event::fire('backend.richeditor.getTypeInfo', [$type]);
        if (is_array($apiResult)) {
            foreach ($apiResult as $typeInfo) {
                if (!is_array($typeInfo)) {
                    continue;
                }

                foreach ($typeInfo as $name => $value) {
                    $result[$name] = $value;
                }
            }
        }

        return $result;
    }

    /**
     * Returns a page link title HTML encoded, or an empty string if it cannot be rendered as
     * text. Scalars and stringifiable objects qualify; arrays and plain objects do not.
     *
     * @param mixed $linkTitle
     */
    protected function renderableLinkTitle($linkTitle): string
    {
        if (is_object($linkTitle) && method_exists($linkTitle, '__toString')) {
            $linkTitle = (string) $linkTitle;
        }

        return is_scalar($linkTitle) ? e((string) $linkTitle) : '';
    }

    /**
     * Returns a single collection of available page links.
     * This implementation has room to place links under
     * different groups based on the link type.
     * @return array
     */
    protected function getPageLinksArray()
    {
        $links = [];
        $types = $this->getPageLinkTypes();

        $links[] = ['name' => Lang::get('backend::lang.pagelist.select_page'), 'url' => false];

        $iterator = function ($links, $level = 0) use (&$iterator) {
            $result = [];

            foreach ($links as $linkUrl => $link) {
                /*
                 * Remove scheme and host from URL
                 */
                $baseUrl = Request::getSchemeAndHttpHost();
                if (strpos($linkUrl, $baseUrl) === 0) {
                    $linkUrl = substr($linkUrl, strlen($baseUrl));
                }

                /*
                 * Root page fallback.
                 */
                if (strlen($linkUrl) === 0) {
                    $linkUrl = '/';
                }

                // The indent is markup by design; the title it prefixes is not.
                $linkTitle = is_array($link) ? array_get($link, 'title', '') : $link;

                $linkName = str_repeat('&nbsp;', $level * 4);
                $linkName .= $this->renderableLinkTitle($linkTitle);
                $result[] = ['name' => $linkName, 'url' => $linkUrl];

                if (is_array($link)) {
                    $result = array_merge(
                        $result,
                        $iterator(array_get($link, 'links', []), $level + 1)
                    );
                }
            }

            return $result;
        };

        foreach ($types as $typeCode => $typeName) {
            $links = array_merge($links, $iterator($this->getPageLinks($typeCode)));
        }

        return $links;
    }
}
