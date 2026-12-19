<?php
    $groupCode = $useGroups ? $this->getGroupCodeFromIndex($indexValue) : '';
    $itemTitle = $useGroups ? $this->getGroupTitle($groupCode) : null;
?>
<li
    <?= $itemTitle ? 'data-collapse-title="'.e(trans($itemTitle)).'"' : '' ?>
    class="field-repeater-item"
    <?php if ($mode === 'grid'): ?>
    style="min-height: <?= (int) $rowHeight ?>px"
    <?php endif ?>
>

    <?php if (!$this->previewMode): ?>
        <?php if ($sortable): ?>
            <div class="repeater-item-handle <?= e($this->getId('items')) ?>-handle">
                <i class="icon-bars"></i>
            </div>
        <?php endif; ?>

        <div class="repeater-item-remove">
            <button
                type="button"
                class="close"
                aria-label="Remove"
                data-repeater-remove
                data-request="<?= e($this->getEventHandler('onRemoveItem')) ?>"
                data-request-data="'_repeater_index': '<?= e($indexValue) ?>', '_repeater_group': '<?= e($groupCode) ?>'"
                data-request-confirm="<?= e(trans('backend::lang.form.action_confirm')) ?>">
                <span aria-hidden="true">&times;</span>
            </button>
        </div>
    <?php endif ?>

    <?php if ($mode !== 'grid'): ?>
    <div class="repeater-item-collapse">
        <a href="javascript:;" class="repeater-item-collapse-one">
            <i class="icon-chevron-up"></i>
        </a>
    </div>

    <div class="repeater-item-collapsed-title"></div>
    <?php endif ?>

    <div class="field-repeater-form"
         data-control="formwidget"
         data-refresh-handler="<?= e($this->getEventHandler('onRefresh')) ?>"
         data-refresh-data="'_repeater_index': '<?= e($indexValue) ?>', '_repeater_group': '<?= e($groupCode) ?>'">
        <?php foreach ($widget->getFields() as $field): ?>
            <?= $widget->renderField($field) ?>
        <?php endforeach ?>
        <?php if ($useGroups): ?>
            <input type="hidden" name="<?= e($widget->arrayName) ?>[_group]" value="<?= e($groupCode) ?>" />
        <?php endif ?>
    </div>

</li>
