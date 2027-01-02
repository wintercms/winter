<!-- Rich Editor -->
<?php if ($this->previewMode): ?>
    <iframe
        class="form-control field-richeditor-preview"
        data-control="richeditor-preview"
        <?php if (!$fullPage): ?>data-page-styles<?php endif ?>

        sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        srcdoc="<?= e($previewDocument) ?>"
    ></iframe>
<?php else: ?>
    <div
        id="<?= $this->getId() ?>"
        class="field-richeditor size-<?= $size ?> <?= $stretch?'layout-relative stretch':'' ?>"
        <?php if ($fullPage): ?>
            data-fullpage="true"
        <?php endif ?>
        <?php if ($readOnly): ?>
            data-read-only="true"
        <?php endif ?>
        <?php if ($useMediaManager): ?>
            data-use-media-manager="true"
        <?php endif ?>
        <?php if ($editorLang): ?>
            data-editor-lang="<?= $editorLang ?>"
        <?php endif ?>
        <?php if ($toolbarButtons): ?>
            data-toolbar-buttons="<?= e(implode(',', $toolbarButtons)) ?>"
        <?php elseif ($globalToolbarButtons): ?>
            data-toolbar-buttons="<?= e(str_replace(" ", "", $globalToolbarButtons)) ?>"
        <?php endif ?>
        <?php if ($allowEmptyTags): ?>
            data-allow-empty-tags="<?= e($allowEmptyTags) ?>"
        <?php endif ?>
        <?php if ($allowTags): ?>
            data-allow-tags="<?= e($allowTags) ?>"
        <?php endif ?>
        <?php if ($allowAttributes): ?>
            data-allow-attributes="<?= e($allowAttributes) ?>"
        <?php endif ?>
        <?php if ($noWrapTags): ?>
            data-no-wrap-tags="<?= e($noWrapTags) ?>"
        <?php endif ?>
        <?php if ($removeTags): ?>
            data-remove-tags="<?= e($removeTags) ?>"
        <?php endif ?>
        <?php if ($lineBreakerTags): ?>
            data-line-breaker-tags="<?= e($lineBreakerTags) ?>"
        <?php endif ?>
        <?php if (isset($imageStyles)): ?>
            data-image-styles="<?= e(json_encode($imageStyles)) ?>"
        <?php endif ?>
        <?php if (isset($linkStyles)): ?>
            data-link-styles="<?= e(json_encode($linkStyles)) ?>"
        <?php endif ?>
        <?php if (isset($paragraphStyles)): ?>
            data-paragraph-styles="<?= e(json_encode($paragraphStyles)) ?>"
        <?php endif ?>
        <?php if (isset($paragraphFormats)): ?>
            data-paragraph-format="<?= e(json_encode($paragraphFormats)) ?>"
        <?php endif ?>
        <?php if (isset($tableStyles)): ?>
            data-table-styles="<?= e(json_encode($tableStyles)) ?>"
        <?php endif ?>
        <?php if (isset($tableCellStyles)): ?>
            data-table-cell-styles="<?= e(json_encode($tableCellStyles)) ?>"
        <?php endif ?>
        data-links-handler="<?= $this->getEventHandler('onLoadPageLinksForm') ?>"
        data-upload-handler="<?= $this->getEventHandler('onUpload') ?>"
        data-ace-vendor-path="<?= Url::asset('/modules/backend/assets/vendor/ace') ?>"
        data-control="richeditor"
        <?= $field->getAttributes() ?>
    >
            <textarea
                placeholder="<?= e(trans($field->placeholder)) ?>"
                name="<?= $name ?>"
                id="<?= $this->getId('textarea') ?>"
            ><?= e($value) ?></textarea>
            <div class="height-indicator"></div>
    </div>
<?php endif ?>
