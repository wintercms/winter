<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Validation Language Lines
    |--------------------------------------------------------------------------
    |
    | The following language lines contain the default error messages used by
    | the validator class. Some of these rules have multiple versions such
    | such as the size rules. Feel free to tweak each of these messages.
    |
    */

    "accepted"         => ":attribute 必須被接受.",
    "active_url"       => ":attribute 不是一個有效的URL.",
    "after"            => ":attribute 必須是 :date 之後的一個日期.",
    "after_or_equal"   => ":attribute 必須是 :date 當天或之後的日期.",
    "alpha"            => ":attribute 只能包含字母.",
    "alpha_dash"       => ":attribute 只能包含字母, 數字和-.",
    "alpha_num"        => ":attribute 只能包含字母和數字.",
    "array"            => ":attribute 只能是一個陣列.",
    "before"           => ":attribute 必須是 :date 之前的一個日期.",
    "before_or_equal"  => ":attribute 必須是 :date 當天或之前的日期.",
    "between"          => [
        "numeric" => ":attribute 在 :min - :max 之間.",
        "file"    => ":attribute 在 :min - :max kilobytes之間.",
        "string"  => ":attribute 在 :min - :max 字元之間.",
        "array"   => ":attribute 在 :min - :max 個之間.",
    ],
    "boolean"          => ":attribute 欄位必須是 true 或 false.",
    "confirmed"        => ":attribute 的確認不滿足.",
    "date"             => ":attribute 不是一個合法的日期.",
    "date_equals"      => ":attribute 必須是與 :date 相同的日期.",
    "date_format"      => ":attribute 不符合 :format 格式.",
    "different"        => ":attribute 和 :other 必須不同.",
    "digits"           => ":attribute 必須是 :digits.",
    "digits_between"   => ":attribute 必須在 :min :max 之間.",
    "dimensions"       => ":attribute 的圖片尺寸無效.",
    "distinct"         => ":attribute 欄位有重複的值.",
    "email"            => ":attribute 格式無效.",
    "ends_with"        => ":attribute 必須以下列其中一項結尾: :values.",
    "exists"           => "選取的 :attribute 無效.",
    "file"             => ":attribute 必須是一個檔案.",
    "filled"           => ":attribute 欄位必須有值.",
    "gt"               => [
        "numeric" => ":attribute 必須大於 :value.",
        "file"    => ":attribute 必須大於 :value kilobytes.",
        "string"  => ":attribute 必須大於 :value 字元.",
        "array"   => ":attribute 必須多於 :value 個.",
    ],
    "gte"              => [
        "numeric" => ":attribute 必須大於或等於 :value.",
        "file"    => ":attribute 必須大於或等於 :value kilobytes.",
        "string"  => ":attribute 必須大於或等於 :value 字元.",
        "array"   => ":attribute 必須至少有 :value 個.",
    ],
    "image"            => ":attribute 必須是圖片.",
    "in"               => "選取的 :attribute 無效.",
    "in_array"         => ":attribute 欄位不存在於 :other 中.",
    "integer"          => ":attribute 必須是數字.",
    "ip"               => ":attribute 必須是一個有效的IP地址.",
    "ipv4"             => ":attribute 必須是一個有效的 IPv4 位址.",
    "ipv6"             => ":attribute 必須是一個有效的 IPv6 位址.",
    "json"             => ":attribute 必須是一個有效的 JSON 字串.",
    "lt"               => [
        "numeric" => ":attribute 必須小於 :value.",
        "file"    => ":attribute 必須小於 :value kilobytes.",
        "string"  => ":attribute 必須小於 :value 字元.",
        "array"   => ":attribute 必須少於 :value 個.",
    ],
    "lte"              => [
        "numeric" => ":attribute 必須小於或等於 :value.",
        "file"    => ":attribute 必須小於或等於 :value kilobytes.",
        "string"  => ":attribute 必須小於或等於 :value 字元.",
        "array"   => ":attribute 不能多於 :value 個.",
    ],
    "max"              => [
        "numeric" => ":attribute 不能大於 :max.",
        "file"    => ":attribute 不能大於 :max kilobytes.",
        "string"  => ":attribute 不能超過 :max 字元.",
        "array"   => ":attribute 不能超過 :max 個.",
    ],
    "mimes"            => ":attribute 必須是一個: :values 類型的檔案.",
    "mimetypes"        => ":attribute 必須是一個: :values 類型的檔案.",
    "min"              => [
        "numeric" => ":attribute 必須至少 :min.",
        "file"    => ":attribute 必須至少 :min kilobytes.",
        "string"  => ":attribute 必須至少 :min 字元.",
        "array"   => ":attribute 必須至少 :min 個.",
    ],
    "not_in"           => "選取的 :attribute 無效.",
    "not_regex"        => ":attribute 格式無效.",
    "numeric"          => ":attribute 必須是一個數字.",
    "present"          => ":attribute 欄位必須存在.",
    "regex"            => ":attribute 格式無效.",
    "required"         => "需要 :attribute 字串.",
    "required_if"      => "需要 :attribute 字串, 當 :other 是 :value.",
    "required_unless"  => "需要 :attribute 字串, 除非 :other 是 :values 其中之一.",
    "required_with"    => "需要 :attribute 字串, 當 :values 是目前值.",
    "required_with_all" => "需要 :attribute 字串, 當 :values 全部存在.",
    "required_without" => "需要 :attribute 字串, 當 :values 不是目前值.",
    "required_without_all" => "需要 :attribute 字串, 當 :values 全都不存在.",
    "same"             => ":attribute 和 :other 必須相符.",
    "size"             => [
        "numeric" => ":attribute 必須是 :size.",
        "file"    => ":attribute 必須是 :size kilobytes.",
        "string"  => ":attribute 必須是 :size 字元.",
        "array"   => ":attribute 必須是 :size 個.",
    ],
    "starts_with"      => ":attribute 必須以下列其中一項開頭: :values.",
    "string"           => ":attribute 必須是一個字串.",
    "timezone"         => ":attribute 必須是一個有效的時區.",
    "unique"           => ":attribute 已使用.",
    "uploaded"         => ":attribute 上傳失敗.",
    "url"              => ":attribute 格式無效.",
    "uuid"             => ":attribute 必須是一個有效的 UUID.",

    /*
    |--------------------------------------------------------------------------
    | Custom Validation Language Lines
    |--------------------------------------------------------------------------
    |
    | Here you may specify custom validation messages for attributes using the
    | convention "attribute.rule" to name the lines. This makes it quick to
    | specify a specific custom language line for a given attribute rule.
    |
    */

    'custom' => [
        "attribute-name" => [
            "rule-name" => "custom-message",
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Custom Validation Attributes
    |--------------------------------------------------------------------------
    |
    | The following language lines are used to swap attribute place-holders
    | with something more reader friendly such as E-Mail Address instead
    | of "email". This simply helps us make messages a little cleaner.
    |
    */

    'attributes' => [],

];
