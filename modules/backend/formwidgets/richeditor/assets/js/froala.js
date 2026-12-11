/*
 * Froala Editor API used by rich editor plugins, for the Jodit rich editor
 *
 * Plugins written for the Froala based rich editor register commands, icons, plugins and defaults on
 * $.FroalaEditor (also $.FE) while their scripts load. This keeps that API in place when the backend uses
 * Jodit. The rich editor reads what was registered when each editor starts:
 * - RegisterCommand() commands become toolbar buttons, and dropdowns become button lists
 * - PLUGINS are started for each editor with a Froala style editor object
 * - DEFAULTS are merged into that editor object's `opts`
 * - RegisterShortcut() and RegisterQuickInsertButton() are accepted and ignored
 * - DefineIcon() icons are used for command buttons
 *
 * JavaScript API:
 * $('textarea').froalaEditor('html.get') - calls a method of the editor object for the textarea
 *
 * @deprecated Kept so existing plugins work; it will be removed in a later version. New code should change the Jodit
 * options in the Snowboard 'formwidgets.richeditor.beforeInit' event, which passes the widget and the options, and
 * use the Jodit instance at widget.jodit.
 */
+function ($) { "use strict";

    var FroalaEditor = function () {}

    // Lists that plugins add to while their scripts load
    FroalaEditor.DEFAULTS = {
        htmlAllowedTags: [],
        htmlAllowedAttrs: [],
        htmlAllowedEmptyTags: [],
        htmlDoNotWrapTags: [],
        htmlRemoveTags: [],
        imageEditButtons: [],
        imageInsertButtons: [],
        linkEditButtons: [],
        linkInsertButtons: [],
        tableEditButtons: [],
        videoEditButtons: [],
        quickInsertButtons: [],
        pluginsEnabled: null
    }
    FroalaEditor.PLUGINS = {}
    FroalaEditor.COMMANDS = {}
    FroalaEditor.ICONS = {}
    FroalaEditor.LANGUAGE = {}
    FroalaEditor.POPUP_TEMPLATES = {}
    FroalaEditor.POPUP_BUTTONS = {}
    FroalaEditor.MODULES = {}
    FroalaEditor.MARKERS = ''
    FroalaEditor.INVISIBLE_SPACE = '&#8203;'
    FroalaEditor.ENTER_P = 0
    FroalaEditor.ENTER_DIV = 1
    FroalaEditor.ENTER_BR = 2
    FroalaEditor.START_MARKER = '<span class="fr-marker" data-id="0" data-type="true"></span>'
    FroalaEditor.END_MARKER = '<span class="fr-marker" data-id="0" data-type="false"></span>'
    FroalaEditor.KEYCODE = {
        BACKSPACE: 8,
        TAB: 9,
        ENTER: 13,
        SHIFT: 16,
        CTRL: 17,
        ALT: 18,
        ESC: 27,
        SPACE: 32,
        ARROW_LEFT: 37,
        ARROW_UP: 38,
        ARROW_RIGHT: 39,
        ARROW_DOWN: 40,
        DELETE: 46
    }
    FroalaEditor.ICON_DEFAULT_TEMPLATE = 'font_awesome'
    FroalaEditor.ICON_TEMPLATES = {
        font_awesome: '<i class="icon-[NAME]"></i>',
        text: '<span style="text-align: center;">[NAME]</span>',
        image: '<img src=[SRC] alt=[ALT] />'
    }

    FroalaEditor.RegisterCommand = function (name, command) {
        FroalaEditor.COMMANDS[name] = command
    }

    FroalaEditor.DefineIcon = function (name, icon) {
        FroalaEditor.ICONS[name] = icon
    }

    FroalaEditor.DefineIconTemplate = function (name, template) {
        FroalaEditor.ICON_TEMPLATES[name] = template
    }

    FroalaEditor.RegisterShortcut = function () {}

    FroalaEditor.RegisterQuickInsertButton = function () {}

    /*
     * Returns the icon HTML for a registered command, or null when it has none.
     */
    FroalaEditor.iconHtml = function (name, command) {
        var icon = command && command.icon

        if (typeof icon === 'string' && $.trim(icon).charAt(0) === '<') {
            return icon
        }

        var definition = FroalaEditor.ICONS[icon || name]

        if (!definition) {
            return null
        }

        var template = FroalaEditor.ICON_TEMPLATES[definition.template || FroalaEditor.ICON_DEFAULT_TEMPLATE]

        if (!template) {
            return null
        }

        return template
            .replace('[NAME]', definition.NAME || '')
            .replace('[SRC]', definition.SRC || '')
            .replace('[ALT]', definition.ALT || '')
    }

    $.FroalaEditor = $.FE = FroalaEditor

    $.fn.froalaEditor = function (method) {
        var args = Array.prototype.slice.call(arguments, 1),
            result

        this.each(function () {
            var editor = $(this).data('froala.editor')

            if (!editor || typeof method !== 'string') {
                return
            }

            var path = method.split('.'),
                context = editor

            for (var i = 0; i < path.length - 1 && context; i++) {
                context = context[path[i]]
            }

            if (context && typeof context[path[path.length - 1]] === 'function') {
                result = context[path[path.length - 1]].apply(context, args)
            }
            else {
                console.warn('Rich editor: froalaEditor("' + method + '") is not available in the Jodit editor.')
            }
        })

        return typeof result === 'undefined' ? this : result
    }

}(window.jQuery);
