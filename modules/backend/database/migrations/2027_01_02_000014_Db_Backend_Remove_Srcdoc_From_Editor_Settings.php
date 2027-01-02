<?php

use Backend\Models\EditorSetting;
use Winter\Storm\Database\Updates\Migration;

/**
 * Saving the editor settings stores every field, so a site that never touched the allowed attributes still has the default list of the day on record. Moves those sites to the current default, which leaves out `srcdoc`. A customised list is left as it is.
 */
class DbBackendRemoveSrcdocFromEditorSettings extends Migration
{
    public const PREVIOUS_DEFAULT = 'accept, accept-charset, accesskey, action, align, allowfullscreen, allowtransparency, alt, aria-.*, async, autocomplete, autofocus, autoplay, autosave, background, bgcolor, border, charset, cellpadding, cellspacing, checked, cite, class, color, cols, colspan, content, contenteditable, contextmenu, controls, coords, data, data-.*, datetime, default, defer, dir, dirname, disabled, download, draggable, dropzone, enctype, for, form, formaction, frameborder, headers, height, hidden, high, href, hreflang, http-equiv, icon, id, ismap, itemprop, keytype, kind, label, lang, language, list, loop, low, max, maxlength, media, method, min, mozallowfullscreen, multiple, muted, name, novalidate, open, optimum, pattern, ping, placeholder, playsinline, poster, preload, pubdate, radiogroup, readonly, rel, required, reversed, rows, rowspan, sandbox, scope, scoped, scrolling, seamless, selected, shape, size, sizes, span, src, srcdoc, srclang, srcset, start, step, summary, spellcheck, style, tabindex, target, title, type, translate, usemap, value, valign, webkitallowfullscreen, width, wrap';

    public function up()
    {
        if (!Schema::hasTable('system_settings')) {
            return;
        }

        $record = Db::table('system_settings')->where('item', 'backend_editor_settings')->first();
        $settings = $record ? json_decode((string) $record->value, true) : null;
        $attributes = is_array($settings) ? ($settings['html_allow_attributes'] ?? null) : null;

        if (!is_string($attributes) || $this->parse($attributes) !== $this->parse(static::PREVIOUS_DEFAULT)) {
            return;
        }

        $settings['html_allow_attributes'] = (new EditorSetting)->getDefaultValue('html_allow_attributes');

        Db::table('system_settings')->where('id', $record->id)->update(['value' => json_encode($settings)]);

        Cache::forget('system::settings.backend_editor_settings');
        EditorSetting::clearInternalCache();
    }

    public function down()
    {
        // The previous default is not restored, it allowed a whole document to be stored in an attribute
    }

    protected function parse(string $attributes): array
    {
        return preg_split('/[\s,]+/', $attributes, -1, PREG_SPLIT_NO_EMPTY);
    }
}
