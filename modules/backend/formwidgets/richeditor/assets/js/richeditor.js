/*
 * Rich text editor form field control (WYSIWYG), using Jodit
 *
 * It replaces the Froala based control. It keeps that control's jQuery API and events, and the parts of the
 * Froala editor API that plugins use (see FroalaStyleEditor), so existing rich editor plugins keep working.
 *
 * Data attributes:
 * - data-control="richeditor" - enables the rich editor plugin
 *
 * JavaScript API:
 * $('textarea').richEditor()
 *
 * Dependencies:
 * - Jodit (jodit.min.js)
 * - Froala API for plugins (froala.js)
 */
+function ($) { "use strict";
    var Base = $.wn.foundation.base,
        BaseProto = Base.prototype

    var FE = $.FroalaEditor,
        MODE_WYSIWYG = 1,
        MODE_SOURCE = 2

    /*
     * Froala toolbar button names, as used by `toolbarButtons` and the editor settings, and the Jodit buttons
     * that replace them. A name that a plugin registered as a command uses that command, even when it is
     * listed here. Other names not listed here are left off the toolbar, with a console warning.
     */
    var BUTTONS = {
        align: 'align',
        alignCenter: 'center',
        alignJustify: 'justify',
        alignLeft: 'left',
        alignRight: 'right',
        bold: 'bold',
        clearFormatting: 'eraser',
        color: 'brush',
        emoticons: 'emoticons',
        fontFamily: 'font',
        fontSize: 'fontsize',
        formatOL: 'ol',
        formatUL: 'ul',
        fullscreen: 'fullsize',
        html: 'source',
        indent: 'indent',
        inlineClass: 'classSpan',
        inlineStyle: 'inlineStyle',
        insertFile: 'file',
        insertHR: 'hr',
        insertImage: 'image',
        insertLink: 'link',
        insertTable: 'table',
        insertVideo: 'video',
        italic: 'italic',
        outdent: 'outdent',
        paragraphFormat: 'paragraph',
        paragraphStyle: 'paragraphStyle',
        print: 'print',
        quote: 'quote',
        redo: 'redo',
        selectAll: 'selectall',
        specialCharacters: 'symbols',
        strikeThrough: 'strikethrough',
        subscript: 'subscript',
        superscript: 'superscript',
        underline: 'underline',
        undo: 'undo',
        '|': '|',
        '-': '\n'
    }

    var DEFAULT_ALLOW_TAGS = ['a', 'abbr', 'address', 'area', 'article', 'aside', 'audio', 'b', 'bdi', 'bdo', 'blockquote', 'br', 'button', 'canvas', 'caption', 'cite', 'code', 'col', 'colgroup', 'datalist', 'dd', 'del', 'details', 'dfn', 'dialog', 'div', 'dl', 'dt', 'em', 'embed', 'fieldset', 'figcaption', 'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hgroup', 'hr', 'i', 'iframe', 'img', 'input', 'ins', 'kbd', 'keygen', 'label', 'legend', 'li', 'link', 'main', 'map', 'mark', 'menu', 'menuitem', 'meter', 'nav', 'noscript', 'object', 'ol', 'optgroup', 'option', 'output', 'p', 'param', 'pre', 'progress', 'queue', 'rp', 'rt', 'ruby', 's', 'samp', 'script', 'style', 'section', 'select', 'small', 'source', 'span', 'strike', 'strong', 'sub', 'summary', 'sup', 'table', 'tbody', 'td', 'textarea', 'tfoot', 'th', 'thead', 'time', 'title', 'tr', 'track', 'u', 'ul', 'var', 'video', 'wbr']

    var DEFAULT_ALLOW_ATTRIBUTES = ['accept', 'accept-charset', 'accesskey', 'action', 'align', 'allowfullscreen', 'allowtransparency', 'alt', 'aria-.*', 'async', 'autocomplete', 'autofocus', 'autoplay', 'autosave', 'background', 'bgcolor', 'border', 'charset', 'cellpadding', 'cellspacing', 'checked', 'cite', 'class', 'color', 'cols', 'colspan', 'content', 'contenteditable', 'contextmenu', 'controls', 'coords', 'data', 'data-.*', 'datetime', 'default', 'defer', 'dir', 'dirname', 'disabled', 'download', 'draggable', 'dropzone', 'enctype', 'for', 'form', 'formaction', 'frameborder', 'headers', 'height', 'hidden', 'high', 'href', 'hreflang', 'http-equiv', 'icon', 'id', 'ismap', 'itemprop', 'keytype', 'kind', 'label', 'lang', 'language', 'list', 'loop', 'low', 'max', 'maxlength', 'media', 'method', 'min', 'mozallowfullscreen', 'multiple', 'muted', 'name', 'novalidate', 'open', 'optimum', 'pattern', 'ping', 'placeholder', 'playsinline', 'poster', 'preload', 'pubdate', 'radiogroup', 'readonly', 'rel', 'required', 'reversed', 'rows', 'rowspan', 'sandbox', 'scope', 'scoped', 'scrolling', 'seamless', 'selected', 'shape', 'size', 'sizes', 'span', 'src', 'srcdoc', 'srclang', 'srcset', 'start', 'step', 'summary', 'spellcheck', 'style', 'tabindex', 'target', 'title', 'type', 'translate', 'usemap', 'value', 'valign', 'webkitallowfullscreen', 'width', 'wrap']

    var DEFAULT_REMOVE_TAGS = ['script', 'style', 'base']

    var DEFAULT_LINE_BREAKER_TAGS = ['figure', 'table', 'hr', 'iframe', 'form', 'dl']

    var UI_BLOCKS = 'figure, [data-ui-block], [contenteditable="false"]'

    var DEFAULT_ALLOW_EMPTY_TAGS = ['textarea', 'a', 'iframe', 'object', 'video', 'style', 'script', '.fa', '.fr-emoticon', '.fr-inner', 'path', 'line', 'hr', 'i']

    var DEFAULT_NO_WRAP_TAGS = ['figure', 'script', 'style']

    // The inline styles, inline classes and emoticons of Froala, for the buttons that replace its plugins
    var DEFAULT_INLINE_STYLES = {
        'Big Red': 'font-size: 20px; color: red;',
        'Small Blue': 'font-size: 14px; color: blue;'
    }

    var DEFAULT_INLINE_CLASSES = {
        'fr-class-code': 'Code',
        'fr-class-highlighted': 'Highlighted',
        'fr-class-transparency': 'Transparent'
    }

    var EMOTICONS = (function () {
        var list = []

        for (var code = 0x1F600; code <= 0x1F637; code++) {
            list.push(String.fromCodePoint(code))
        }

        return list
    })()

    var DEFAULT_TABLE_STYLES = {
        'oc-dashed-borders': 'Dashed Borders',
        'oc-alternate-rows': 'Alternate Rows'
    }

    var DEFAULT_TABLE_CELL_STYLES = {
        'oc-cell-highlighted': 'Highlighted',
        'oc-cell-thick-border': 'Thick'
    }

    /*
     * Tags that are kept when empty whatever the editor settings say: void elements, and the parts of a table,
     * which Froala filled while editing and so never removed. UI blocks (UI_BLOCKS) are kept as well.
     */
    var ALWAYS_EMPTY_TAGS = ['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th', 'colgroup']

    var IMAGE_EXTENSIONS = /\.(apng|avif|bmp|gif|jpe?g|png|svg|webp)(\?.*)?$/i

    var BLOCKS = 'p, h1, h2, h3, h4, h5, h6, pre, blockquote, li, div'

    function warn(message) {
        console.warn('Rich editor: ' + message)
    }

    /*
     * Returns a label in the backend language, from the richeditor section of the client language files.
     */
    function trans(key, fallback) {
        return $.wn.lang.get('richeditor.' + key, fallback)
    }

    var pageLinksEditor = null

    // RICHEDITOR CLASS DEFINITION
    // ============================

    var RichEditor = function(element, options) {
        this.options     = options
        this.$el         = $(element)
        this.$textarea   = this.$el.find('>textarea:first')
        this.$form       = this.$el.closest('form')
        this.editor      = null
        this.jodit       = null

        $.wn.foundation.controlUtils.markDisposable(element)

        Base.call(this)

        this.init()
    }

    RichEditor.prototype = Object.create(BaseProto)
    RichEditor.prototype.constructor = RichEditor

    RichEditor.DEFAULTS = {
        linksHandler: null,
        uploadHandler: null,
        stylesheet: null,
        fullpage: false,
        editorLang: 'en',
        useMediaManager: false,
        toolbarButtons: null,
        allowEmptyTags: null,
        allowTags: null,
        allowAttributes: null,
        noWrapTags: null,
        removeTags: null,
        lineBreakerTags: null,
        imageStyles: null,
        linkStyles: null,
        paragraphStyles: null,
        paragraphFormat: null,
        tableStyles: null,
        tableCellStyles: null,
        codeEditor: null,
        readOnly: false
    }

    RichEditor.prototype.init = function() {
        this.$el.one('dispose-control', this.proxy(this.dispose))

        /*
         * Textarea must have an identifier
         */
        if (!this.$textarea.attr('id')) {
            this.$textarea.attr('id', 'element-' + Math.random().toString(36).substring(7))
        }

        this.initJodit()
    }

    RichEditor.prototype.initJodit = function() {
        this.cleanRules = this.makeCleanRules()
        this.editor = new FroalaStyleEditor(this)

        this.$textarea.val(this.cleanHtml(this.$textarea.val()))

        var options = this.makeJoditOptions()

        // Lets plugins change the Jodit options, such as its buttons and controls, before the editor starts
        if (window.Snowboard) {
            Snowboard.globalEvent('formwidgets.richeditor.beforeInit', this, options)
        }

        this.jodit = Jodit.make(this.$textarea.get(0), options)
        this.editor.attach(this.jodit)
        this.$textarea.data('froala.editor', this.editor)

        $(this.jodit.container).addClass('fr-box fr-basic control-richeditor')
        $(this.jodit.toolbarContainer).addClass('fr-toolbar')
        $(this.jodit.workplace).addClass('fr-wrapper')
        $(this.jodit.editor).addClass('fr-view fr-element')

        this.initUiBlocks()

        this.jodit.e
            .on('afterGetValueFromEditor', this.proxy(this.onGetValue))
            .on('beforePasteInsert', this.proxy(this.onPaste))
            .on('change', this.proxy(this.onChange))
            .on('keydown', this.proxy(this.onKeydown), { top: true })
            .on('focus', this.proxy(this.onFocus))
            .on('blur', this.proxy(this.onBlur))
            .on('afterSetMode', this.proxy(this.onSetMode))

        this.editor.bridgeEvents(['focus', 'blur', 'keyup', 'input', 'click', 'mousedown', 'mouseup'])

        this.$el.on('focusin', this.proxy(this.onFocusIn))
        $(this.jodit.container).on('change', this.proxy(this.onEditorChange))
        this.$form.on('oc.beforeRequest', this.proxy(this.onFormBeforeRequest))

        this.editor.startPlugins()
        this.editor.events.trigger('initialized')

        this.$textarea.trigger('init.oc.richeditor', [this])

        if (window.Snowboard) {
            Snowboard.globalEvent("formwidgets.richeditor.init", this)
        }
    }

    RichEditor.prototype.makeJoditOptions = function() {
        var self = this,
            readOnly = !!this.options.readOnly,
            placeholder = this.$textarea.attr('placeholder') || '',
            controls = this.makeControls(),
            options = {
                language: this.options.editorLang || 'en',
                buttons: Jodit.atom(this.makeButtons(controls)),
                controls: controls,
                toolbarAdaptive: false,
                // The widget fires the textarea change event itself, so setContent can leave it out
                triggerChangeEvent: false,
                toolbarSticky: false,
                statusbar: false,
                allowResizeX: false,
                allowResizeY: false,
                readonly: readOnly,
                placeholder: placeholder,
                showPlaceholder: placeholder !== '',
                sourceEditor: this.options.codeEditor && window.Snowboard ? this.proxy(this.makeSourceEditor) : 'area',
                beautifyHTML: false,
                askBeforePasteHTML: false,
                askBeforePasteFromWord: false,
                defaultActionOnPaste: 'insert_as_html',
                cleanHTML: {
                    removeEmptyElements: false,
                    replaceOldTags: false,
                    denyTags: false,
                    convertUnsafeEmbeds: false,
                    // Jodit's sandbox attribute blanks embedded videos and maps on the site, which Froala did not
                    sandboxIframesInContent: false,
                    fillEmptyParagraph: false,
                    collapseEmptyValueToEmptyString: true
                },
                addNewLineTagsTriggers: Jodit.atom(this.splitList(this.options.lineBreakerTags, DEFAULT_LINE_BREAKER_TAGS)),
                wrapNodes: {
                    exclude: new Set(['br', 'hr'].concat(this.splitList(this.options.noWrapTags, DEFAULT_NO_WRAP_TAGS)))
                },
                popup: {
                    img: Jodit.atom(this.listControls(Jodit.defaultOptions.popup.img)),
                    cells: Jodit.atom(this.listControls(Jodit.defaultOptions.popup.cells).concat([
                        this.tableStyleControl('tableStyle', trans('table_style', 'Table Style'), 'icon-paint-brush',
                            this.options.tableStyles || DEFAULT_TABLE_STYLES, this.proxy(this.selectedTables)),
                        this.tableStyleControl('tableCellStyle', trans('cell_style', 'Cell Style'), 'icon-magic',
                            this.options.tableCellStyles || DEFAULT_TABLE_CELL_STYLES, this.proxy(this.selectedCells))
                    ]))
                },
                enableDragAndDropFileToEditor: !readOnly,
                uploader: this.makeUploaderOptions(),
                video: {
                    // Like Froala, a video URL becomes a video block, rather than Jodit's YouTube and Vimeo frames
                    parseUrlToVideoEmbed: function (url) {
                        self.insertVideo(url, url.substring(url.lastIndexOf('/') + 1))
                        return ''
                    }
                },
                image: {
                    availableClasses: Jodit.atom(this.styleList(this.options.imageStyles, {
                        'oc-img-rounded': 'Rounded',
                        'oc-img-bordered': 'Bordered'
                    }))
                },
                link: {
                    modeClassName: 'select',
                    selectMultipleClassName: false,
                    selectOptionsClassName: Jodit.atom($.map(this.options.linkStyles || {
                        'oc-link-green': 'Green',
                        'oc-link-strong': 'Thick'
                    }, function (text, value) {
                        return { value: value, text: text }
                    }))
                }
            }

        // As with Froala, the size of the field fixes the height of the editor, and its content scrolls
        options.height = this.$el.hasClass('stretch')
            ? '100%'
            : $('.height-indicator', this.$el).height() || 200

        if (this.$el.css('direction') === 'rtl') {
            options.direction = 'rtl'
        }

        if (this.options.fullpage) {
            options.iframe = true
            options.editHTMLDocumentMode = true

            var doctype = new DOMParser().parseFromString(this.$textarea.val(), 'text/html').doctype

            if (doctype) {
                options.iframeDoctype = this.doctypeHtml(doctype)
            }
        }

        return options
    }

    /*
     * Returns the Jodit buttons for the field's toolbar, read from the `toolbarButtons` option or else from the
     * shared $.wn.richEditorButtons list that plugins may change while they load.
     */
    RichEditor.prototype.makeButtons = function(controls) {
        var names = this.options.toolbarButtons
                ? String(this.options.toolbarButtons).split(',')
                : $.wn.richEditorButtons,
            useMediaManager = !!this.options.useMediaManager,
            buttons = [],
            seen = []

        $.each(names, function (index, name) {
            name = $.trim(name)

            // Froala skipped an empty name, such as one left by a doubled comma
            if (name === '') {
                return
            }

            // Like Froala, show a button once when the list names it again, as the full preset does
            if (name !== '|' && name !== '-' && seen.indexOf(name) !== -1) {
                return
            }

            seen.push(name)

            if (name === 'insertAudio' || name === 'audio') {
                buttons.push(useMediaManager ? 'mmAudio' : 'audio')
                return
            }

            if (FE.COMMANDS[name] && controls[name]) {
                buttons.push(name)
                return
            }

            // Jodit's own buttons, such as find or copyformat, by their Jodit names
            if (!BUTTONS.hasOwnProperty(name) && (controls[name] || Jodit.defaultOptions.controls[name])) {
                buttons.push(name)

                if (name === 'link') {
                    buttons.push('pageLinks')
                }

                return
            }

            if (!BUTTONS.hasOwnProperty(name)) {
                warn('The toolbar button "' + name + '" is not available in the Jodit editor.')
                return
            }

            buttons.push(BUTTONS[name])

            if (name === 'insertLink') {
                buttons.push('pageLinks')
            }
        })

        return buttons
    }

    RichEditor.prototype.makeControls = function() {
        var self = this,
            defaults = Jodit.defaultOptions.controls,
            controls = {
                paragraph: {
                    list: Jodit.atom(this.paragraphFormats())
                },
                paragraphStyle: {
                    icon: this.defineIcon('paragraphStyle', 'icon-magic'),
                    tooltip: trans('paragraph_style', 'Paragraph Style'),
                    list: Jodit.atom(this.options.paragraphStyles || {
                        'oc-text-gray': 'Gray',
                        'oc-text-bordered': 'Bordered',
                        'oc-text-spaced': 'Spaced',
                        'oc-text-uppercase': 'Uppercase'
                    }),
                    exec: this.listExec(function (jodit, current, options) {
                        self.toggleBlockClass(options.control.args[0])
                    })
                },
                // Like Froala, the list nests the block in a quote or takes a level away
                quote: {
                    icon: this.defineIcon('quote', 'icon-quote-left'),
                    tooltip: trans('quote', 'Quote'),
                    list: Jodit.atom({
                        increase: trans('quote_increase', 'Increase'),
                        decrease: trans('quote_decrease', 'Decrease')
                    }),
                    exec: this.listExec(function (jodit, current, options) {
                        self.changeQuoteLevel(options.control.args[0])
                    })
                },
                classSpan: {
                    list: Jodit.atom(FE.DEFAULTS.inlineClasses || DEFAULT_INLINE_CLASSES),
                    exec: this.listExec(defaults.classSpan.exec)
                },
                // Like Froala's, the colour button opens its popup rather than repeat the last colour
                brush: {
                    exec: function () {
                        return false
                    }
                },
                inlineStyle: {
                    icon: this.defineIcon('inlineStyle', 'icon-paint-brush'),
                    tooltip: trans('inline_style', 'Inline Style'),
                    list: Jodit.atom($.map(FE.DEFAULTS.inlineStyles || DEFAULT_INLINE_STYLES, function (css, label) {
                        return label
                    })),
                    // Like Froala, each item shows its style
                    childTemplate: function (jodit, key, label) {
                        var styles = FE.DEFAULTS.inlineStyles || DEFAULT_INLINE_STYLES

                        return $('<div />').append($('<span />').attr('style', styles[label]).text(label)).html()
                    },
                    exec: this.listExec(function (jodit, current, options) {
                        var args = options.control.args,
                            styles = FE.DEFAULTS.inlineStyles || DEFAULT_INLINE_STYLES

                        if (styles[args[0]]) {
                            jodit.s.commitStyle({ attributes: { style: self.parseCss(styles[args[0]]) } })
                            jodit.synchronizeValues()
                        }
                    })
                },
                emoticons: {
                    icon: this.defineIcon('emoticons', 'icon-smile-o'),
                    tooltip: trans('emoticons', 'Emoticons'),
                    popup: function (jodit, current, close) {
                        return self.emoticonsPopup(close)
                    }
                },
                pageLinks: {
                    icon: this.defineIcon('pageLinks', 'icon-search'),
                    tooltip: trans('choose_link', 'Choose Link'),
                    exec: function () {
                        self.openPageLinks()
                    }
                },
                image: this.browsePopupControl('image', this.browseImages),
                file: this.browsePopupControl('file', this.browseFiles),
                // Without Jodit's Upload tab, which Froala's video popup did not have
                video: $.extend(this.browsePopupControl('video', this.browseVideos, true), {
                    icon: this.defineIcon('video', 'icon-video-camera'),
                    tooltip: trans('insert_video', 'Insert Video')
                }),
                mmAudio: this.mediaControl('mmAudio', 'icon-volume-up', trans('insert_audio', 'Insert Audio'), this.browseAudio),
                audio: this.mediaControl('audio', 'icon-volume-up', trans('insert_audio', 'Insert Audio'), this.promptAudio)
            }

        $.each(FE.COMMANDS, function (name, command) {
            if (!controls[name]) {
                // A command named like an editor control replaces that control rather than merging with it
                controls[name] = Jodit.atom(self.commandControl(name, command))
            }
        })

        return controls
    }

    /*
     * Returns Jodit's popup for the image, file or video button with a Browse tab added for the Media Manager, as
     * Froala's popups had, when the user may use it.
     */
    RichEditor.prototype.browsePopupControl = function(name, browse, withoutUpload) {
        var self = this,
            popup = Jodit.defaultOptions.controls[name].popup

        return {
            popup: function (jodit, current, close) {
                var uploader = jodit.o.uploader,
                    showUploadTab = uploader.showTabInFileSelector

                if (withoutUpload) {
                    uploader.showTabInFileSelector = false
                }

                try {
                    var box = popup.apply(this, arguments)
                }
                finally {
                    uploader.showTabInFileSelector = showUploadTab
                }

                if (self.options.useMediaManager) {
                    self.addBrowseTab(jodit, box, function () {
                        close()
                        browse.call(self)
                    })
                }

                return box
            }
        }
    }

    RichEditor.prototype.addBrowseTab = function(jodit, box, onClick) {
        var $buttons = $(box).find('.jodit-tabs__buttons').first(),
            button = new Jodit.modules.UIButton(jodit, {
                icon: { name: 'folder' },
                text: trans('browse', 'Browse')
            }),
            count = $buttons.children().length + 1

        button.state.role = 'tab'
        button.onAction(onClick)

        $buttons.append(button.container).children().each(function () {
            this.className = this.className.replace(/jodit-tabs__button_columns_\d+/, '')
            this.classList.add('jodit-tabs__button', 'jodit-tabs__button_columns_' + count)
        })
    }

    RichEditor.prototype.mediaControl = function(name, iconClass, tooltip, handler) {
        var self = this

        return {
            icon: this.defineIcon(name, iconClass),
            tooltip: tooltip,
            exec: function () {
                handler.call(self)
            }
        }
    }

    /*
     * Returns a Jodit control for a command registered with $.FroalaEditor.RegisterCommand(). The command's
     * callback runs with `this` set to the Froala style editor object, as it did with Froala.
     */
    RichEditor.prototype.commandControl = function(name, command) {
        var self = this,
            icon = FE.iconHtml(name, command),
            control = {
                tooltip: command.title || name
            }

        if (icon) {
            control.icon = this.defineIcon(name, null, icon)
        }
        else {
            control.text = command.title || name
        }

        if (command.type === 'dropdown') {
            control.popup = function (jodit, current, close, button) {
                return self.commandDropdown(name, command, close, button)
            }
        }
        else {
            control.exec = function () {
                self.runCommand(name, command, [])
            }
        }

        return control
    }

    RichEditor.prototype.runCommand = function(name, command, params) {
        if (command && typeof command.callback === 'function') {
            command.callback.apply(this.editor, [name].concat(params))
        }

        this.jodit.synchronizeValues()
    }

    /*
     * Returns the dropdown of a command, with the markup of its html() or a list of its options, as Froala
     * builds it. refreshOnShow can change it each time it opens, and choosing an item calls the command back.
     */
    RichEditor.prototype.commandDropdown = function(name, command, close, button) {
        var self = this,
            $dropdown = $('<div class="fr-dropdown-menu"><div class="fr-dropdown-wrapper"><div class="fr-dropdown-content"></div></div></div>'),
            $content = $dropdown.find('.fr-dropdown-content')

        this.saveSelection()

        try {
            $content.html(this.commandDropdownHtml(name, command))

            if (typeof command.refreshOnShow === 'function') {
                command.refreshOnShow.call(this.editor, $(button && button.container), $dropdown)
            }
        }
        catch (e) {
            console.error('Rich editor: the "' + name + '" dropdown could not list its options.', e)
        }

        // Keeps the selection in the editor while an item is clicked
        $dropdown.on('mousedown', function (ev) {
            ev.preventDefault()
        })

        $dropdown.on('click', '.fr-command[data-cmd]', function (ev) {
            ev.preventDefault()
            close()
            self.restoreSelection()
            var cmd = $(this).attr('data-cmd'),
                params = []

            for (var i = 1; this.hasAttribute('data-param' + i); i++) {
                params.push(this.getAttribute('data-param' + i))
            }

            // As in Froala, an item can run another registered command
            self.runCommand(cmd, cmd === name ? command : FE.COMMANDS[cmd], params)
        })

        return $dropdown.get(0)
    }

    RichEditor.prototype.commandDropdownHtml = function(name, command) {
        if (typeof command.html === 'function') {
            return command.html.call(this.editor)
        }

        var options = typeof command.options === 'function' ? command.options.call(this.editor) : command.options,
            $list = $('<ul class="fr-dropdown-list" role="presentation"></ul>')

        $.each(options || {}, function (value, label) {
            $('<a class="fr-command" role="option" href="#"></a>')
                .attr({ 'data-cmd': name, 'data-param1': value, title: label })
                .text(label)
                .appendTo($('<li role="presentation"></li>').appendTo($list))
        })

        return $list
    }

    /*
     * Registers an icon with Jodit and returns its name.
     */
    RichEditor.prototype.defineIcon = function(name, iconClass, html) {
        var iconName = 'winter-' + String(name).replace(/[^A-Za-z0-9-]/g, '-')

        Jodit.modules.Icon.set(iconName, html || '<i class="' + iconClass + '"></i>')

        return iconName
    }

    RichEditor.prototype.paragraphFormats = function() {
        var formats = this.options.paragraphFormat || {
                'N': 'Normal',
                'H1': 'Heading 1',
                'H2': 'Heading 2',
                'H3': 'Heading 3',
                'H4': 'Heading 4',
                'PRE': 'Code'
            },
            list = {}

        $.each(formats, function (tag, label) {
            list[tag === 'N' ? 'p' : String(tag).toLowerCase()] = label
        })

        return list
    }

    RichEditor.prototype.styleList = function(styles, defaults) {
        return $.map(styles || defaults, function (label, className) {
            return [[className, label]]
        })
    }

    RichEditor.prototype.splitList = function(value, defaults) {
        if (!value) {
            return defaults.slice()
        }

        return $.grep(String(value).toLowerCase().split(/[\s,]+/), function (item) {
            return item !== ''
        })
    }

    RichEditor.prototype.makeUploaderOptions = function() {
        var self = this

        var headers = {
            'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content'),
            'X-Requested-With': 'XMLHttpRequest'
        }

        return {
            url: window.location.href,
            headers: headers,
            filesVariableName: function () {
                return 'file_data'
            },
            prepareData: function (formData) {
                if (self.$form.length) {
                    $.each(self.$form.serializeArray(), function (index, field) {
                        formData.append(field.name, field.value)
                    })
                }

                formData.append('_handler', self.options.uploadHandler)

                return formData
            },
            isSuccess: function (response) {
                return !!(response && response.links && response.links.length)
            },
            getMessage: function (response) {
                return response && response.error || ''
            },
            /*
             * Sends each file in its own request, as the upload handler takes one file, and with jQuery, as the
             * editor's own request drops the plain text reason the server gives for a failed upload.
             */
            customUploadFunction: function (data, showProgress) {
                var files = data.getAll('file_data'),
                    fields = [],
                    response = { links: [], error: null }

                data.forEach(function (value, name) {
                    if (name !== 'file_data') {
                        fields.push([name, value])
                    }
                })

                return files.reduce(function (previous, file, index) {
                    return previous.then(function () {
                        var single = new FormData(),
                            event = /^image\//.test(file.type) ? 'image.beforeUpload' : 'file.beforeUpload'

                        // As in Froala, a handler can cancel the upload of a file
                        if (self.editor.events.trigger(event, [[file]]) === false) {
                            return
                        }

                        $.each(fields, function (i, field) {
                            single.append(field[0], field[1])
                        })
                        single.append('file_data', file, file.name)

                        return self.sendUpload(single, headers, function (percent) {
                            showProgress((index + percent / 100) / files.length * 100)
                        }).then(function (result) {
                            if (result.link) {
                                response.links.push(result.link)
                            }
                            else {
                                response.error = response.error || result.error
                            }
                        })
                    })
                }, Promise.resolve()).then(function () {
                    showProgress(100)

                    // The editor shows the error only when no file uploaded
                    if (response.error && response.links.length) {
                        self.jodit.message.error(response.error)
                    }

                    return response
                })
            },
            process: function (response) {
                var links = response && response.links || []

                return {
                    files: links,
                    isImages: $.map(links, function (link) {
                        return IMAGE_EXTENSIONS.test(link)
                    }),
                    baseurl: '',
                    error: response && response.error
                }
            }
        }
    }

    /*
     * Posts one file to the upload handler. Resolves with {link} on success, or {error} with the reason.
     */
    RichEditor.prototype.sendUpload = function(data, headers, onProgress) {
        return new Promise(function (resolve) {
            $.ajax({
                url: window.location.href,
                type: 'POST',
                data: data,
                dataType: 'json',
                processData: false,
                contentType: false,
                headers: headers,
                xhr: function () {
                    var xhr = $.ajaxSettings.xhr()

                    if (xhr.upload) {
                        xhr.upload.addEventListener('progress', function (ev) {
                            if (ev.lengthComputable) {
                                onProgress(ev.loaded / ev.total * 100)
                            }
                        })
                    }

                    return xhr
                }
            }).then(function (result) {
                resolve(result && result.link ? result : { error: result && result.error || trans('upload_failed', 'Something went wrong. Please try again.') })
            }, function (xhr, textStatus) {
                var text = $.trim(xhr.responseText || '')

                // An HTML page, such as the sign in page, is not a message to show
                if (textStatus === 'parsererror' || text.charAt(0) === '<') {
                    text = ''
                }

                resolve({ error: text || trans('upload_failed', 'Something went wrong. Please try again.') })
            })
        })
    }

    // HTML CLEANUP
    // ============================

    RichEditor.prototype.makeCleanRules = function() {
        var patterns = $.map(this.splitList(this.options.allowAttributes, DEFAULT_ALLOW_ATTRIBUTES), function (pattern) {
            try {
                return new RegExp('^(?:' + pattern + ')$', 'i')
            }
            catch (e) {
                warn('The allowed attribute "' + pattern + '" is not a valid pattern and is ignored.')
                return null
            }
        })

        return {
            allowEmptyTags: this.emptyTagsSelector(),
            allowTags: this.splitList(this.options.allowTags, DEFAULT_ALLOW_TAGS),
            allowAttributes: patterns,
            removeTags: $.grep(this.splitList(this.options.removeTags, DEFAULT_REMOVE_TAGS), function (tag) {
                return /^[a-z][a-z0-9-]*$/.test(tag)
            })
        }
    }

    /*
     * Applies the editor settings to HTML: removes the tags in `removeTags` with their content, removes tags that
     * are not in `allowTags` but keeps their content, and removes attributes that are not in `allowAttributes`.
     */
    RichEditor.prototype.cleanHtml = function(html) {
        if (!html) {
            return html || ''
        }

        return this.mapBody(html, this.proxy(this.cleanFragment))
    }

    /*
     * Returns the HTML with fn applied to it. A full page document keeps its doctype and head, and fn is applied
     * to the body content only.
     */
    RichEditor.prototype.mapBody = function(html, fn) {
        if (!this.options.fullpage || !this.isDocument(html)) {
            return fn(html)
        }

        var doc = new DOMParser().parseFromString(html, 'text/html'),
            $body = $(doc.body)

        doc.body.innerHTML = fn(doc.body.innerHTML)

        // The editor marks the body of the document it edits
        $body.removeClass('fr-view fr-element').removeAttr('spellcheck')

        if (!$body.attr('class')) {
            $body.removeAttr('class')
        }

        // The head keeps its styles and meta tags, which the settings for body content would remove
        $(doc.head).find('script, base, noscript').remove()

        $.each([doc.documentElement, doc.head, doc.body].concat($.makeArray(doc.head.querySelectorAll('*'))), this.proxy(function (index, element) {
            this.cleanAttributes(element)
        }))

        return this.doctypeHtml(doc.doctype) + doc.documentElement.outerHTML
    }

    RichEditor.prototype.isDocument = function(html) {
        return /^\s*(<!--[\s\S]*?-->\s*)*<(!doctype|html|head|body)[\s>]/i.test(html)
    }

    RichEditor.prototype.doctypeHtml = function(doctype) {
        if (!doctype) {
            return ''
        }

        var html = '<!DOCTYPE ' + doctype.name

        if (doctype.publicId) {
            html += ' PUBLIC "' + doctype.publicId + '"'
        }
        else if (doctype.systemId) {
            html += ' SYSTEM'
        }

        if (doctype.systemId) {
            html += ' "' + doctype.systemId + '"'
        }

        return html + '>'
    }

    /*
     * Removes the attributes of an element that are not in `allowAttributes`.
     */
    RichEditor.prototype.cleanAttributes = function(element) {
        var patterns = this.cleanRules.allowAttributes

        $.each($.makeArray(element.attributes), function (index, attribute) {
            var allowed = $.grep(patterns, function (pattern) {
                return pattern.test(attribute.name)
            }).length > 0

            if (!allowed) {
                element.removeAttribute(attribute.name)
            }
        })
    }

    RichEditor.prototype.cleanFragment = function(html) {
        var self = this,
            rules = this.cleanRules,
            template = document.createElement('template')

        template.innerHTML = html

        // Content of noscript is parsed as markup here but as text in the editor, so it cannot be cleaned
        $(template.content.querySelectorAll('noscript')).remove()

        if (rules.removeTags.length) {
            $(template.content.querySelectorAll(rules.removeTags.join(','))).remove()
        }

        $.each($.makeArray(template.content.querySelectorAll('*')), function (index, element) {
            if (rules.allowTags.indexOf(element.tagName.toLowerCase()) === -1) {
                while (element.firstChild) {
                    element.parentNode.insertBefore(element.firstChild, element)
                }
                element.parentNode.removeChild(element)
                return
            }

            self.cleanAttributes(element)
        })

        this.replaceOldTags(template.content)
        this.removeEmptyElements(template.content)

        return template.innerHTML
    }

    /*
     * Replaces b and i tags that have no attributes with strong and em, as Froala did. Tags with attributes, such
     * as icons, are kept.
     */
    RichEditor.prototype.replaceOldTags = function(root) {
        $.each($.makeArray(root.querySelectorAll('b, i')), function (index, element) {
            if (element.attributes.length) {
                return
            }

            var replacement = document.createElement(element.tagName.toLowerCase() === 'b' ? 'strong' : 'em')

            while (element.firstChild) {
                replacement.appendChild(element.firstChild)
            }

            element.parentNode.replaceChild(replacement, element)
        })
    }

    /*
     * Returns a selector for the tags and classes in `allowEmptyTags`, leaving out any that are not valid.
     */
    RichEditor.prototype.emptyTagsSelector = function() {
        var items = this.options.allowEmptyTags
                ? $.grep(String(this.options.allowEmptyTags).split(/[\s,]+/), function (item) {
                    return item !== ''
                })
                : DEFAULT_ALLOW_EMPTY_TAGS,
            probe = document.createElement('div')

        return $.grep(items, function (selector) {
            try {
                probe.matches(selector)
                return true
            }
            catch (e) {
                warn('The allowed empty tag "' + selector + '" is not a valid selector and is ignored.')
                return false
            }
        }).join(',')
    }

    /*
     * Removes elements that have no content, as Froala did, unless `allowEmptyTags` lists them. Removing an
     * element can leave its parent empty, so this repeats until nothing more is removed.
     */
    RichEditor.prototype.removeEmptyElements = function(root) {
        var selector = this.cleanRules.allowEmptyTags,
            removed = true

        while (removed) {
            removed = false

            $.each($.makeArray(root.querySelectorAll('*')), function (index, element) {
                if (element.firstChild
                    || ALWAYS_EMPTY_TAGS.indexOf(element.tagName.toLowerCase()) !== -1
                    || element.matches(UI_BLOCKS)
                    || (selector && element.matches(selector))
                ) {
                    return
                }

                element.parentNode.removeChild(element)
                removed = true
            })
        }
    }

    // UI BLOCKS
    // ============================

    RichEditor.prototype.initUiBlocks = function() {
        $('[data-video], [data-audio]', this.jodit.editor).each(function () {
            $(this)
                .addClass('fr-draggable')
                .attr({
                    'data-ui-block': 'true',
                    'draggable': 'true',
                    'tabindex': '0'
                })
                .html('&nbsp;')

            this.setAttribute('contenteditable', 'false')
        })
    }

    RichEditor.prototype.stripUiBlocks = function(html) {
        return this.mapBody(html, this.proxy(this.stripUiBlocksFragment))
    }

    RichEditor.prototype.stripUiBlocksFragment = function(html) {
        var template = document.createElement('template')

        template.innerHTML = html

        // The editor fills blocks it sees as empty with a line break
        $(template.content.querySelectorAll('figure[contenteditable="false"] > br, figure[data-ui-block] > br')).remove()

        // The editor keeps an empty paragraph after a block at the end for the cursor, which Froala did not save
        var last = template.content.lastElementChild

        if (last && !last.nextSibling && $(last).is('p') && $(last).prev().is('figure') && this.isEmptyParagraph($(last))) {
            $(last).remove()
        }

        $(template.content.querySelectorAll('[data-video], [data-audio]')).each(function () {
            $(this)
                .removeAttr('contenteditable data-ui-block tabindex draggable')
                .removeClass('fr-draggable fr-dragging')

            if (!this.getAttribute('class')) {
                this.removeAttribute('class')
            }
        })

        return template.innerHTML
    }

    RichEditor.prototype.makeUiBlockElement = function() {
        var $node = $('<figure contenteditable="false" tabindex="0" data-ui-block="true">&nbsp;</figure>')
        $node.get(0).contentEditable = false
        return $node
    }

    RichEditor.prototype.handleUiBlocksKeydown = function(ev) {
        if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp' && ev.key !== 'Backspace' && ev.key !== 'Delete') {
            return
        }

        var $block = $(this.jodit.s.current())

        if ($block.is('br') || $block.get(0) && $block.get(0).nodeType === 3) {
            $block = $block.parent()
        }

        if (!$block.length || !$.contains(this.jodit.editor, $block.get(0))) {
            return
        }

        switch (ev.key) {
            case 'ArrowUp':
                if (this.focusUiBlock($block.prev())) {
                    ev.preventDefault()
                }
                break
            case 'ArrowDown':
                if (this.focusUiBlock($block.next())) {
                    ev.preventDefault()
                }
                break
            case 'Delete':
                this.clearEmptyBesideUiBlock($block.next(), $block, ev)
                break
            case 'Backspace':
                this.clearEmptyBesideUiBlock($block.prev(), $block, ev)
                break
        }
    }

    RichEditor.prototype.clearEmptyBesideUiBlock = function($block, $paragraph, ev) {
        if ($block.attr('data-ui-block') !== undefined && $.trim($paragraph.text()).length == 0) {
            $paragraph.remove()
            this.focusUiBlock($block)
            this.jodit.synchronizeValues()
            ev.preventDefault()
        }
    }

    RichEditor.prototype.focusUiBlock = function($block) {
        if ($block.attr('data-ui-block') !== undefined) {
            $block.focus()
            return true
        }

        return false
    }

    RichEditor.prototype.focusUiBlockOrText = function($block, atStart) {
        if (!$block.length || this.focusUiBlock($block)) {
            return
        }

        this.jodit.s.setCursorIn($block.get(0), atStart)
    }

    RichEditor.prototype.onUiBlockKeydown = function(ev, block) {
        switch (ev.key) {
            case 'ArrowDown':
                this.focusUiBlockOrText($(block).next(), true)
                break
            case 'ArrowUp':
                this.focusUiBlockOrText($(block).prev(), false)
                break
            case 'Enter':
                var $paragraph = $('<p><br/></p>')
                $paragraph.insertAfter(block)
                this.jodit.s.setCursorIn($paragraph.get(0), true)
                this.jodit.synchronizeValues()
                break
            case 'Backspace':
            case 'Delete':
                var $next = $(block).next(),
                    atStart = true

                if ($next.length == 0) {
                    $next = $(block).prev()
                    atStart = false
                }

                this.focusUiBlockOrText($next, atStart)
                $(block).remove()
                this.jodit.synchronizeValues()
                break
            default:
                return
        }

        ev.preventDefault()
    }

    // SELECTION
    // ============================

    RichEditor.prototype.saveSelection = function() {
        if (this.jodit.s.isFocused()) {
            this.jodit.s.save()
        }
    }

    RichEditor.prototype.restoreSelection = function() {
        if ($('[data-jodit-selection_marker]', this.jodit.editor).length) {
            this.jodit.s.restore()
        }
        else if (!this.jodit.s.isFocused()) {
            this.jodit.s.focus()
        }
    }

    // TABLES
    // ============================

    /*
     * Returns a control for the table popup that toggles the chosen class on the elements that getTargets
     * returns, like the table and cell style dropdowns of Froala.
     */
    RichEditor.prototype.tableStyleControl = function(name, tooltip, iconClass, styles, getTargets) {
        var hasClass = function (targets, className) {
            return targets.length > 0 && targets.every(function (target) {
                return target.classList.contains(className)
            })
        }

        return {
            name: name,
            tooltip: tooltip,
            icon: this.defineIcon(name, iconClass),
            list: Jodit.atom(styles),
            childTemplate: function (editor, key, value) {
                return value
            },
            isChildActive: function (editor, button) {
                var args = button && button.control && button.control.args

                return !!(args && hasClass(getTargets(editor), args[0]))
            },
            exec: this.listExec(function (editor, current, options) {
                var args = options.control.args,
                    targets = getTargets(editor)

                if (!targets.length) {
                    return
                }

                var add = !hasClass(targets, args[0])

                targets.forEach(function (target) {
                    target.classList.toggle(args[0], add)

                    if (!target.classList.length) {
                        target.removeAttribute('class')
                    }
                })

                editor.synchronizeValues()
            })
        }
    }

    /*
     * Returns the exec of a dropdown control, which runs for an item of its list. For the button itself it
     * returns false, so that Jodit opens the list from the whole button, as Froala's dropdowns did.
     */
    RichEditor.prototype.listExec = function(exec) {
        return function (jodit, current, options) {
            var args = options && options.control && options.control.args

            if (!args || !args.length) {
                return false
            }

            return exec.apply(this, arguments)
        }
    }

    /*
     * Returns the controls of a Jodit popup with the dropdowns among them opening their list from the whole button.
     */
    RichEditor.prototype.listControls = function(controls) {
        var self = this

        return controls.map(function (control) {
            return control.list && typeof control.exec === 'function'
                ? $.extend({}, control, { exec: self.listExec(control.exec) })
                : control
        })
    }

    RichEditor.prototype.selectedCells = function(editor) {
        return editor.getInstance('Table', editor.o).getAllSelectedCells()
    }

    RichEditor.prototype.selectedTables = function(editor) {
        var tables = []

        this.selectedCells(editor).forEach(function (cell) {
            var table = $(cell).closest('table').get(0)

            if (table && tables.indexOf(table) === -1) {
                tables.push(table)
            }
        })

        return tables
    }

    /*
     * Nests the block at the cursor in a new quote, or takes the innermost quote around it away.
     */
    RichEditor.prototype.changeQuoteLevel = function(change) {
        var $block = $(this.jodit.s.current()).closest(BLOCKS)

        if (!$block.length || !$.contains(this.jodit.editor, $block.get(0))) {
            return
        }

        if ($block.is('li')) {
            $block = $block.closest('ul, ol')
        }

        this.jodit.s.save()

        if (change === 'decrease') {
            var $quote = $block.closest('blockquote')

            if ($quote.length && $.contains(this.jodit.editor, $quote.get(0))) {
                $quote.replaceWith($quote.contents())
            }
        }
        else {
            $block.wrap('<blockquote></blockquote>')
        }

        this.jodit.s.restore()
        this.jodit.synchronizeValues()
    }

    /*
     * Returns the style properties of a CSS declaration list, such as 'font-size: 20px; color: red;'.
     */
    RichEditor.prototype.parseCss = function(css) {
        var style = {}

        $.each(String(css).split(';'), function (index, declaration) {
            var colon = declaration.indexOf(':')

            if (colon > 0) {
                var property = $.trim(declaration.substring(0, colon)).replace(/-([a-z])/g, function (match, letter) {
                    return letter.toUpperCase()
                })

                style[property] = $.trim(declaration.substring(colon + 1))
            }
        })

        return style
    }

    RichEditor.prototype.emoticonsPopup = function(close) {
        var self = this,
            $popup = $('<div class="richeditor-emoticons"></div>')

        $.each(EMOTICONS, function (index, emoticon) {
            $('<button type="button" class="richeditor-emoticon"></button>')
                .text(emoticon)
                .appendTo($popup)
        })

        // Keeps the selection in the editor while an emoticon is clicked
        $popup.on('mousedown', function (ev) {
            ev.preventDefault()
        })

        $popup.on('click', '.richeditor-emoticon', function () {
            close()
            self.jodit.s.insertHTML(document.createTextNode($(this).text()))
            self.jodit.synchronizeValues()
        })

        return $popup.get(0)
    }

    RichEditor.prototype.toggleBlockClass = function(className) {
        var $block = $(this.jodit.s.current()).closest(BLOCKS)

        if ($block.length && $.contains(this.jodit.editor, $block.get(0))) {
            $block.toggleClass(className)
            this.jodit.synchronizeValues()
        }
    }

    // MEDIA AND LINKS
    // ============================

    RichEditor.prototype.openMediaManager = function(cropAndInsertButton, onInsert) {
        var self = this

        this.saveSelection()

        new $.wn.mediaManager.popup({
            alias: 'ocmediamanager',
            cropAndInsertButton: cropAndInsertButton,
            onInsert: function (items) {
                if (onInsert.call(self, items) !== false) {
                    this.hide()
                }
            }
        })
    }

    RichEditor.prototype.browseImages = function() {
        this.openMediaManager(true, function (items) {
            if (!items.length) {
                $.wn.alert($.wn.lang.get('mediamanager.invalid_image_empty_insert'))
                return false
            }

            var html = ''

            $.each(items, function (index, item) {
                if (item.documentType !== 'image') {
                    $.wn.alert($.wn.lang.get('mediamanager.invalid_image_invalid_insert', 'The file "' + item.title + '" is not an image.'))
                    return
                }

                html += $('<div />').append($('<img />').attr('src', item.publicUrl)).html()
            })

            if (html === '') {
                return false
            }

            this.insertHtml(html)
        })
    }

    RichEditor.prototype.browseFiles = function() {
        this.openMediaManager(false, function (items) {
            if (!this.checkSingleItem(items, 'file')) {
                return false
            }

            var selected = this.restoreAndGetSelectedText(),
                $link = $('<a />')
                    .attr('href', items[0].publicUrl)
                    .text($.trim(selected) === '' ? items[0].title : selected)

            this.insertHtml($('<div />').append($link).html())
        })
    }

    RichEditor.prototype.browseVideos = function() {
        this.openMediaManager(false, function (items) {
            if (!this.checkSingleItem(items, 'video')) {
                return false
            }

            this.insertVideo(items[0].publicUrl, items[0].title)
        })
    }

    RichEditor.prototype.browseAudio = function() {
        this.openMediaManager(false, function (items) {
            if (!this.checkSingleItem(items, 'audio')) {
                return false
            }

            this.insertAudio(items[0].publicUrl, items[0].title)
        })
    }

    RichEditor.prototype.checkSingleItem = function(items, type) {
        if (!items.length) {
            $.wn.alert($.wn.lang.get('mediamanager.invalid_' + type + '_empty_insert'))
            return false
        }

        if (items.length > 1) {
            $.wn.alert($.wn.lang.get('mediamanager.invalid_file_single_insert'))
            return false
        }

        if (type !== 'file' && items[0].documentType !== type) {
            $.wn.alert($.wn.lang.get('mediamanager.invalid_' + type + '_invalid_insert', 'The file "' + items[0].title + '" is not supported.'))
            return false
        }

        return true
    }

    RichEditor.prototype.promptAudio = function() {
        var self = this

        this.saveSelection()

        this.jodit.prompt('URL', trans('insert_audio', 'Insert Audio'), function (url) {
            if (url) {
                self.insertAudio(url, url.substring(url.lastIndexOf('/') + 1))
            }
        })
    }

    RichEditor.prototype.restoreAndGetSelectedText = function() {
        this.restoreSelection()

        return this.jodit.s.sel ? this.jodit.s.sel.toString() : ''
    }

    RichEditor.prototype.openPageLinks = function() {
        this.saveSelection()
        pageLinksEditor = this

        $(this.jodit.editor).popup({
            handler: this.options.linksHandler
        })
    }

    /*
     * Links the selected text, or inserts a link, to the page chosen in the page links popup.
     */
    RichEditor.prototype.setLinkFromPopup = function($form) {
        var $select = $('select[name=pagelink]', $form),
            href = $select.val(),
            text = $.trim($('option:selected', $select).text())

        if (!href) {
            return
        }

        var selected = this.restoreAndGetSelectedText(),
            range = this.jodit.s.range

        if ($.trim(selected) !== '' && range && !range.collapsed) {
            var link = this.jodit.createInside.element('a')
            link.setAttribute('href', href)
            link.appendChild(range.extractContents())
            range.insertNode(link)
            this.jodit.synchronizeValues()
            return
        }

        this.insertHtml($('<div />').append($('<a />').attr('href', href).text(text)).html())
    }

    // PUBLIC METHODS
    // ============================

    RichEditor.prototype.dispose = function() {
        if (this.editor) {
            this.editor.events.trigger('destroy')
        }

        this.unregisterHandlers()

        if (pageLinksEditor === this) {
            pageLinksEditor = null
        }

        if (this.jodit) {
            this.jodit.destruct()
        }

        this.$textarea.removeData('froala.editor')
        this.$el.removeData('oc.richEditor oc.richeditor')

        this.options = null
        this.$el = null
        this.$textarea = null
        this.$form = null
        this.editor = null
        this.jodit = null

        BaseProto.dispose.call(this)
    }

    RichEditor.prototype.unregisterHandlers = function() {
        this.$el.off('focusin', this.proxy(this.onFocusIn))
        $(this.jodit.container).off('change', this.proxy(this.onEditorChange))
        this.$form.off('oc.beforeRequest', this.proxy(this.onFormBeforeRequest))
        this.$el.off('dispose-control', this.proxy(this.dispose))
    }

    /*
     * Returns a source editor for Jodit that shows the source in Winter's code editor. Jodit uses its own textarea
     * until the code editor is ready, and the code editor's assets are only loaded when the source view is first
     * opened, as they are large.
     */
    RichEditor.prototype.makeSourceEditor = function(jodit) {
        var self = this,
            config = this.options.codeEditor,
            $el = $('<div class="field-codeeditor richeditor-source" data-language="html"></div>'),
            bag = $('<input type="hidden" data-value-bag>').get(0),
            widget = null,
            loading = false,
            ready = false,
            readyCallbacks = [],
            readOnly = false,
            // Set while the code editor is given Jodit's value, so it is not sent back to Jodit
            receiving = false,
            // Set while Jodit is given the code editor's value, so Jodit's copy of it is not sent back
            sending = false

        $.each(config.options, function (name, value) {
            $el.attr('data-' + name.replace(/([A-Z])/g, '-$1').toLowerCase(), String(value))
        })

        $el.append('<div class="editor-container"></div>', bag)

        function editor() {
            return widget && widget.getEditor()
        }

        function offset(position) {
            return editor() ? widget.getModel().getOffsetAt(position) : 0
        }

        function load() {
            if (loading || jodit.getRealMode() !== MODE_SOURCE) {
                return
            }

            loading = true
            $el.appendTo(jodit.workplace.querySelector('.jodit-source'))

            // A code editor field on the page may have loaded them already
            var assets = Snowboard.hasPlugin('backend.formwidgets.codeeditor') ? {} : { js: [config.js], css: [config.css] }

            Snowboard.assetLoader().load(assets).then(function () {
                widget = Snowboard['backend.formwidgets.codeeditor']($el.get(0))

                // The code editor is created when it is in view, and again each time it comes back into view
                widget.events.on('create', function () {
                    if (widget.getModel().getValue() !== bag.value) {
                        receiving = true
                        widget.setValue(bag.value)
                        receiving = false
                    }

                    editor().updateOptions({ readOnly: readOnly })

                    if (!ready) {
                        ready = true
                        $.each(readyCallbacks.splice(0), function (index, callback) {
                            callback()
                        })
                    }
                })

                widget.events.on('input', function (value) {
                    if (receiving) {
                        return
                    }

                    sending = true
                    jodit.value = value
                    sending = false
                })
            })
        }

        return this.sourceEditor = {
            get isReady() {
                return ready
            },
            get isFocused() {
                return !!editor() && editor().hasTextFocus()
            },
            init: function () {
                jodit.e.on('afterSetMode', load)
                load()
            },
            onReadyAlways: function (callback) {
                ready ? callback() : readyCallbacks.push(callback)
            },
            getValue: function () {
                return editor() ? widget.getValue() : bag.value
            },
            setValue: function (value) {
                if (sending) {
                    return
                }

                bag.value = value

                if (editor() && widget.getValue() !== value) {
                    receiving = true
                    widget.setValue(value)
                    receiving = false
                }
            },
            insertRaw: function (html) {
                editor() && widget.insert(html)
            },
            getSelectionStart: function () {
                return editor() ? offset(widget.getSelection().getStartPosition()) : 0
            },
            getSelectionEnd: function () {
                return editor() ? offset(widget.getSelection().getEndPosition()) : 0
            },
            setSelectionRange: function (start, end) {
                if (!editor()) {
                    return
                }

                var model = widget.getModel(),
                    from = model.getPositionAt(start),
                    to = model.getPositionAt(end)

                editor().setSelection({
                    startLineNumber: from.lineNumber,
                    startColumn: from.column,
                    endLineNumber: to.lineNumber,
                    endColumn: to.column
                })
            },
            selectAll: function () {
                editor() && editor().setSelection(widget.getModel().getFullModelRange())
            },
            focus: function () {
                editor() && widget.focus()
            },
            blur: function () {
                if (this.isFocused) {
                    document.activeElement.blur()
                }
            },
            setReadOnly: function (value) {
                readOnly = value
                editor() && editor().updateOptions({ readOnly: value })
            },
            setPlaceHolder: function () {},
            destruct: function () {
                jodit.e.off('afterSetMode', load)
                widget && widget.destruct()
                $el.remove()
                self.sourceEditor = null
            }
        }
    }

    /*
     * Returns the code in the source view.
     */
    RichEditor.prototype.getSourceCode = function() {
        if (this.sourceEditor && this.sourceEditor.isReady) {
            return this.sourceEditor.getValue()
        }

        return $('.jodit-source textarea', this.$el).val()
    }

    RichEditor.prototype.isCodeViewActive = function() {
        return !!this.jodit && this.jodit.getRealMode() === MODE_SOURCE
    }

    RichEditor.prototype.getElement = function() {
        return this.$el
    }

    RichEditor.prototype.getEditor = function() {
        return this.editor
    }

    RichEditor.prototype.getTextarea = function() {
        return this.$textarea
    }

    RichEditor.prototype.getContent = function() {
        return this.jodit.value
    }

    /*
     * Replaces the content. Like Froala, this is not a change made by the user, so no change events fire.
     */
    RichEditor.prototype.setContent = function(html) {
        this.settingContent = true

        if (this.options.fullpage && this.isDocument(html)) {
            this.jodit.o.iframeDoctype = this.doctypeHtml(new DOMParser().parseFromString(html, 'text/html').doctype) || '<!DOCTYPE html>'
        }

        try {
            this.jodit.value = this.cleanHtml(html)
        }
        finally {
            this.settingContent = false
        }

        this.onSetContent()
    }

    RichEditor.prototype.syncContent = function() {
        this.$textarea.val(this.getContent())
        this.onChange()
    }

    RichEditor.prototype.updateLayout = function() {}

    RichEditor.prototype.insertHtml = function(html) {
        this.restoreSelection()
        this.jodit.s.insertHTML(this.cleanFragment(html))
        this.jodit.synchronizeValues()
    }

    RichEditor.prototype.insertElement = function($el) {
        this.insertHtml($('<div />').append($el.clone()).remove().html())
    }

    /*
     * Inserts non-editable block (used for snippets, audio and video)
     */
    RichEditor.prototype.insertUiBlock = function($node) {
        var node = $node.clone().get(0)

        this.restoreSelection()
        this.jodit.s.insertNode(node, false, false)

        var $block = $(node),
            $parent = $block.parent('p')

        // If the block landed inside a paragraph, move it after the paragraph
        if (!!$parent.length) {
            $block.insertAfter($parent)

            if (this.isEmptyParagraph($parent)) {
                $parent.remove()
            }
        }

        // Keep one paragraph after the block for the cursor, so the next insert does not land in the block
        var $next = $block.next()

        if (!$next.is('p')) {
            $next = $('<p><br></p>').insertAfter($block)
        }

        this.initUiBlocks()
        this.jodit.s.setCursorIn($next.get(0), true)
        this.jodit.synchronizeValues()
    }

    RichEditor.prototype.isEmptyParagraph = function($paragraph) {
        return $.trim($paragraph.text()).length == 0 && !$paragraph.children().not('br').length
    }

    RichEditor.prototype.insertVideo = function(url, title) {
        var $node = this.makeUiBlockElement()
        $node.attr('data-video', url)
        $node.attr('data-label', title)
        this.insertUiBlock($node)
    }

    RichEditor.prototype.insertAudio = function(url, title) {
        var $node = this.makeUiBlockElement()
        $node.attr('data-audio', url)
        $node.attr('data-label', title)
        this.insertUiBlock($node)
    }

    // EVENT HANDLERS
    // ============================

    /*
     * Runs on every read of the editor value, as Froala's html.get event did: removes the editor-only attributes
     * of UI blocks, lets plugins and syncContent.oc.richeditor listeners change the HTML, then applies the editor
     * settings.
     */
    RichEditor.prototype.onGetValue = function(data) {
        var html = this.stripUiBlocks(data.value)

        html = this.editor.events.chainTrigger('html.get', html)
        html = this.onSyncContent(html)

        data.value = this.cleanHtml(html)
    }

    RichEditor.prototype.onSyncContent = function(html) {
        var container = {
            html: html
        }

        this.$textarea.trigger('syncContent.oc.richeditor', [this, container])

        return container.html
    }

    RichEditor.prototype.onSetContent = function() {
        this.initUiBlocks()
        this.editor.events.trigger('html.set')
        this.$textarea.trigger('setContent.oc.richeditor', [this])
    }

    RichEditor.prototype.onSetMode = function() {
        if (this.jodit.getRealMode() === MODE_WYSIWYG) {
            this.onSetContent()
        }
    }

    RichEditor.prototype.onPaste = function(html) {
        if (typeof html !== 'string') {
            return
        }

        html = this.editor.events.chainTrigger('paste.beforeCleanup', html)

        if (typeof window.ocSanitize === 'function') {
            html = window.ocSanitize(html)
        }

        return this.cleanFragment(html)
    }

    /*
     * Only the textarea triggers the change event of the field.
     */
    RichEditor.prototype.onEditorChange = function(ev) {
        ev.stopPropagation()
    }

    RichEditor.prototype.onChange = function() {
        if (this.settingContent) {
            return
        }

        this.editor.events.trigger('contentChanged')
        this.$textarea.trigger('change')
    }

    RichEditor.prototype.onFocus = function() {
        this.$el.addClass('editor-focus')
    }

    RichEditor.prototype.onBlur = function() {
        this.$el.removeClass('editor-focus')
    }

    /*
     * Runs before the editor's own key handling, and stops it when a listener or the widget uses the key.
     */
    RichEditor.prototype.onKeydown = function(ev) {
        var keyEv = $.Event(ev),
            $figure = $(ev.target).closest('figure')

        this.$textarea.trigger('keydown.oc.richeditor', [keyEv, this])

        if (this.editor.events.trigger('keydown', [keyEv]) === false) {
            keyEv.preventDefault()
        }

        if (!keyEv.isDefaultPrevented()) {
            if ($figure.length && $.contains(this.jodit.editor, $figure.get(0))) {
                this.onFigureKeydown(keyEv)
            }
            else {
                this.handleUiBlocksKeydown(ev)
            }
        }

        if (ev.defaultPrevented || keyEv.isDefaultPrevented()) {
            ev.preventDefault()
            this.jodit.e.stopPropagation('keydown')
            return false
        }
    }

    /*
     * Handles a key pressed in a figure. Keys used on a focused block are not left to the editor, as it acts on
     * the text cursor, which is elsewhere while a block has focus.
     */
    RichEditor.prototype.onFigureKeydown = function(keyEv) {
        this.$textarea.trigger('figureKeydown.oc.richeditor', [keyEv, this])

        if (!keyEv.isDefaultPrevented() && $(keyEv.target).attr('data-ui-block') !== undefined) {
            this.onUiBlockKeydown(keyEv, keyEv.target)
        }
    }

    /*
     * When a popup is open and this editor is outside it, stops focusin events from the editor reaching the
     * popup's focus trap. Inserting content focuses the editor, and the trap taking focus back loops without end.
     */
    RichEditor.prototype.onFocusIn = function(ev) {
        var $modal = $('.modal.in').last()

        if ($modal.length && !$modal.has(this.$el).length) {
            ev.stopPropagation()
        }
    }

    /*
     * Before a form request, copies the editor HTML into the textarea, including HTML typed in the source view.
     */
    RichEditor.prototype.onFormBeforeRequest = function(ev) {
        if (!this.jodit) {
            return
        }

        var source = this.isCodeViewActive() ? this.getSourceCode() : null

        if (typeof source === 'string') {
            this.jodit.value = source
        }

        this.$textarea.val(this.getContent())
    }

    // FROALA STYLE EDITOR
    // ============================

    /*
     * The editor object that plugins written for Froala receive: from getEditor(), from
     * $textarea.data('froala.editor'), as `this` in registered command callbacks, and as the argument to each $.FroalaEditor.PLUGINS function.
     * It offers the parts of the Froala editor API those plugins use, on top of Jodit.
     */
    var FroalaStyleEditor = function(widget) {
        var self = this

        this.widget = widget
        this.jodit = null
        this.handlers = {}
        this.id = widget.$textarea.attr('id')
        this.$oel = widget.$textarea
        this.opts = $.extend({}, FE.DEFAULTS, widget.options)
        this.o_win = window
        this.o_doc = document

        this.html = {
            get: function () {
                return widget.getContent()
            },
            set: function (html) {
                widget.setContent(html)
            },
            insert: function (html) {
                widget.insertHtml(html)
            },
            cleanEmptyTags: function () {}
        }

        this.events = {
            on: function (names, handler, first) {
                $.each(String(names).split(' '), function (index, name) {
                    if (name === '') {
                        return
                    }

                    self.handlers[name] = self.handlers[name] || []

                    if (first) {
                        self.handlers[name].unshift(handler)
                    }
                    else {
                        self.handlers[name].push(handler)
                    }
                })
            },
            off: function (names, handler) {
                $.each(String(names).split(' '), function (index, name) {
                    self.handlers[name] = $.grep(self.handlers[name] || [], function (registered) {
                        return handler && registered !== handler
                    })
                })
            },
            trigger: function (name, args) {
                args = args || []

                var handlers = (self.handlers[name] || []).slice()

                for (var i = 0; i < handlers.length; i++) {
                    if (handlers[i].apply(self, args) === false) {
                        return false
                    }
                }

                if (self.$oel.triggerHandler('froalaEditor.' + name, [self].concat(args)) === false) {
                    return false
                }

                return true
            },
            chainTrigger: function (name, value) {
                var handlers = (self.handlers[name] || []).slice(),
                    result

                for (var i = 0; i < handlers.length; i++) {
                    result = handlers[i].call(self, value)

                    if (typeof result !== 'undefined') {
                        value = result
                    }
                }

                result = self.$oel.triggerHandler('froalaEditor.' + name, [self, value])

                return typeof result === 'undefined' ? value : result
            },
            focus: function () {
                self.jodit.s.focus()
            }
        }

        this.selection = {
            save: function () {
                widget.saveSelection()
            },
            restore: function () {
                widget.restoreSelection()
            },
            text: function () {
                return self.jodit.s.sel ? self.jodit.s.sel.toString() : ''
            },
            element: function () {
                return self.jodit.s.current() || self.jodit.editor
            },
            get: function () {
                return self.jodit.s.sel
            },
            ranges: function (index) {
                return typeof index === 'undefined' ? [self.jodit.s.range] : self.jodit.s.range
            },
            clear: function () {
                self.jodit.s.removeMarkers()
                if (self.jodit.s.sel) {
                    self.jodit.s.sel.removeAllRanges()
                }
            },
            setAtStart: function (element) {
                self.jodit.s.setCursorIn(element, true)
            },
            setAtEnd: function (element) {
                self.jodit.s.setCursorIn(element, false)
            },
            setAfter: function (element) {
                self.jodit.s.setCursorAfter(element)
            }
        }

        this.undo = {
            saveStep: function () {
                self.jodit.synchronizeValues()
            }
        }

        this.edit = {
            on: function () {
                self.jodit.setReadOnly(false)
            },
            off: function () {
                self.jodit.setReadOnly(true)
            },
            isDisabled: function () {
                return self.jodit.getReadOnly()
            }
        }

        this.codeView = {
            isActive: function () {
                return widget.isCodeViewActive()
            },
            get: function () {
                return widget.getSourceCode()
            }
        }

        this.figures = {
            insert: function ($node) {
                widget.insertUiBlock($node)
            },
            insertVideo: function (url, title) {
                widget.insertVideo(url, title)
            },
            insertAudio: function (url, title) {
                widget.insertAudio(url, title)
            }
        }

        this.language = {
            translate: function (text) {
                return self.jodit ? self.jodit.i18n(text) : text
            }
        }

        this.commands = {
            exec: function (name, args) {
                if (FE.COMMANDS[name]) {
                    widget.runCommand(name, FE.COMMANDS[name], args || [])
                }
            }
        }

        this.popups = {
            show: function () {},
            hide: function () {},
            get: function () {
                return $()
            },
            isVisible: function () {
                return false
            }
        }
    }

    FroalaStyleEditor.prototype.attach = function(jodit) {
        this.jodit = jodit
        this.el = jodit.editor
        this.$el = $(jodit.editor)
        this.$box = $(jodit.container)
        this.$wp = $(jodit.workplace)
        this.$tb = $(jodit.toolbarContainer)
    }

    FroalaStyleEditor.prototype.bridgeEvents = function(names) {
        var self = this

        $.each(names, function (index, name) {
            self.jodit.e.on(name, function (ev) {
                return self.events.trigger(name, ev ? [$.Event(ev)] : [])
            })
        })
    }

    FroalaStyleEditor.prototype.startPlugins = function() {
        var self = this

        $.each(FE.PLUGINS, function (name, plugin) {
            if (typeof plugin !== 'function') {
                return
            }

            try {
                self[name] = plugin(self)

                if (self[name] && typeof self[name]._init === 'function') {
                    self[name]._init()
                }
            }
            catch (e) {
                console.error('Rich editor: the "' + name + '" plugin failed to start.', e)
            }
        })
    }

    // RICHEDITOR PLUGIN DEFINITION
    // ============================

    var old = $.fn.richEditor

    $.fn.richEditor = function (option) {
        var args = Array.prototype.slice.call(arguments, 1), result
        this.each(function () {
            var $this   = $(this)
            var data    = $this.data('oc.richEditor')
            var options = $.extend({}, RichEditor.DEFAULTS, $this.data(), typeof option == 'object' && option)
            if (!data) {
                data = new RichEditor(this, options)
                // The repeater finds widgets to dispose of by their data-control name
                $this.data('oc.richEditor', data).data('oc.richeditor', data)
            }
            if (typeof option == 'string') result = data[option].apply(data, args)
            if (typeof result != 'undefined') return false
        })

        return result ? result : this
    }

    $.fn.richEditor.Constructor = RichEditor

    // RICHEDITOR NO CONFLICT
    // =================

    $.fn.richEditor.noConflict = function() {
        $.fn.richEditor = old
        return this
    }

    // RICHEDITOR DATA-API
    // ===============
    $(document).render(function() {
        $('[data-control="richeditor"]').richEditor()
    })

    window.richeditorPageLinksSelectPage = function($form) {
        var editor = pageLinksEditor

        if (!editor) {
            return
        }

        // Focusing the editor while the popup is open makes the popup take focus back, without end
        $(editor.jodit.editor).one('hidden.oc.popup', function () {
            editor.setLinkFromPopup($form)
        })
    }

    // BUTTON DEFINITIONS
    // =================

    if ($.wn === undefined)
        $.wn = {}
    if ($.oc === undefined)
        $.oc = $.wn

    $.wn.richEditorButtons = [
        'paragraphFormat',
        'paragraphStyle',
        'quote',
        'bold',
        'italic',
        'align',
        'formatOL',
        'formatUL',
        'insertTable',
        'insertLink',
        'insertImage',
        'insertVideo',
        'insertAudio',
        'insertFile',
        'insertHR',
        'fullscreen',
        'html'
    ]

}(window.jQuery);
