# Country Flags Plugin

**Note:** This plugin is an extension for WoltLab Suite Core (WSC) 6.2.9 and above (PHP 8.1 to 8.4 with the `intl` extension), primarily intended for developers. It does not provide direct benefits for end users, but offers a collection of country flags for developers to integrate into their own extensions or projects.

This plugin provides a comprehensive collection of country flags in SVG format. The flags are named according to ISO country codes and can be used in various projects.

## Features
- 255 country flags as SVG files, named by their lowercase ISO code (e.g. `de.svg`, subdivisions like `gb-sct.svg`)
- Localized country names from ICU (`intl`), no language variables required
- `CountryHandler` API to fetch all countries or a single one, sorted by name according to the active language
- `CountryFlagFormField` for the WSC form builder with a searchable dropdown (search, keyboard navigation, clear button)
- JavaScript module `Sonlong/CountryFlags/Chooser` to use the chooser outside of the form builder
- `CountryItem::getImageTag()` for a consistent, escaped `<img>` tag of a flag (since 2.1.0)
- `CountryColumnRenderer` and `CountrySelectFilter` for grid views and list views (since 2.1.0)

## Usage Examples (WoltLab Suite Core)

The examples below show how to fetch countries and flags using the `CountryHandler` and render them in templates.

### Fetch all countries in PHP and assign to the template

```php
<?php

use wcf\system\country\CountryHandler;
use wcf\system\WCF;

// e.g., in a controller / action
$handler = CountryHandler::getInstance();

// Array<string, CountryItem>, key is the country code (e.g., "de", "us", ...)
$countries = $handler->getCountries();

// assign to the template
WCF::getTPL()->assign([
	'countries' => $countries,
]);

// now you can iterate in the template (see below)
```

### Render countries in the template (list with flags and names)

```smarty
{* Template example *}
<ul class="country-list">
	{foreach from=$countries key=code item=country}
		<li>
			<img src="{$country->getFilePath()}" alt="{$country->getCountryName()}" width="24" height="16">
			<span>{$country->getCountryName()} ({$code|upper})</span>
		</li>
	{/foreach}
	{if !$countries}
		<li>{lang}wcf.global.noItems{/lang}</li>
	{/if}
	</ul>
```

### Fetch a single country by code

```php
<?php

use wcf\system\country\CountryHandler;

$countryCode = 'de';
$country = CountryHandler::getInstance()->getCountry($countryCode);

if ($country !== null) {
	$name = $country->getCountryName(); // e.g., "Germany" (depends on the active language)
	$flag = $country->getFilePath();    // relative path, e.g., "images/country/flags/de.svg"
	$url = $country->getURL();          // absolute URL, e.g., "https://example.com/images/country/flags/de.svg"
} else {
	// unknown code – optional fallback
}
```

Template usage for a single country (if `$country` is assigned):

```smarty
{if $country}
	<img src="{$country->getFilePath()}" alt="{$country->getCountryName()}" width="24" height="16">
	<strong>{$country->getCountryName()}</strong>
{else}
	<em>{lang}wcf.global.unknown{/lang}</em>
{/if}
```

### Dropdown (select) with all countries

```smarty
<select name="countryCode" class="jsCountrySelect">
	{foreach from=$countries key=code item=country}
		<option value="{$code}">{$country->getCountryName()}</option>
	{/foreach}
	{if !$countries}
		<option disabled>{lang}wcf.global.noItems{/lang}</option>
	{/if}
</select>
```

### Flag image tag (since 2.1.0)

`getImageTag()` returns `<img src="…" width="24" height="24" alt="" loading="lazy" class="countryFlag">`. The `src` is the absolute URL from `getURL()`, already escaped. The flag keeps its aspect ratio inside the square box.

```php
$country->getImageTag();          // 24 × 24, lazy loading
$country->getImageTag(32, false); // 32 × 32, loading="eager"
```

```smarty
{if $country}{unsafe:$country->getImageTag()} {$country->getCountryName()}{/if}
```

### Grid views and list views (since 2.1.0)

`CountryColumnRenderer` renders a column that holds a country code as flag plus country name. It only uses the column value, so it works for any object with a country code column. Empty or unknown codes are rendered as an empty string. `CountrySelectFilter` offers all countries as a dropdown, sorted by name in the active language.

```php
<?php

use wcf\system\gridView\GridViewColumn;
use wcf\system\gridView\renderer\CountryColumnRenderer;
use wcf\system\view\filter\CountrySelectFilter;

GridViewColumn::for('countryCode')
    ->label('wcf.example.country')
    ->renderer(new CountryColumnRenderer())
    ->filter(new CountrySelectFilter('countryCode', 'wcf.example.country'))
    ->sortable();
```

- `new CountryColumnRenderer(int $flagSize = 24, bool $showName = true)` – pass `showName: false` for a flag-only column.
- `new CountrySelectFilter(string $id, string $languageItem, string $databaseColumn = '')` – `$databaseColumn` is only required if the column is not `<table alias>.<id>`.

List views render their items with templates, use `getImageTag()` there.

### Form builder field

`CountryFlagFormField` renders the searchable chooser and stores the lowercase country code.

```php
<?php

use wcf\system\form\builder\field\CountryFlagFormField;

CountryFlagFormField::create('countryCode')
    ->label('wcf.example.country')
    ->required();
```

- The value is a known country code; an empty optional field yields `null`.
- A selection can always be removed. If the field is required, the validation then reports an empty value.
- Immutable fields show the selected country but cannot be changed.
- The field is only available if at least one flag exists.

### JavaScript chooser

Outside of the form builder the chooser can be set up directly. The selected code is written to the element with the id `chooserId`; if it does not exist, a hidden input with that id and name is created inside the container.

```ts
import { getCountryCode, setCountryCode, setup } from "Sonlong/CountryFlags/Chooser";

setup(
  "containerId", // id of the element that receives the chooser
  "countryCode", // id/name of the input that holds the value
  "de", // initial country code, "" for none
  countries, // { [code]: { countryName: string; iconPath: string } }
  undefined, // optional callback after a selection
  true, // allow an empty value
  false, // immutable (since 2.0.1)
);
```

The phrases used by the chooser are preloaded by the plugin, no `{jsphrase}` is required.

### Available methods

- `CountryHandler::getInstance()->getCountries(): array<string, CountryItem>`
- `CountryHandler::getInstance()->getCountry(string $code): ?CountryItem`
- `CountryItem::getCountryCode(): string`
- `CountryItem::getCountryName(): string`
- `CountryItem::getFilePath(): string` (relative path to the SVG file, see `RELATIVE_WCF_DIR`)
- `CountryItem::getURL(): string` (absolute URL to the SVG file, since 2.0.0)
- `CountryItem::getImageTag(int $size = 24, bool $lazyLoading = true): string` (escaped `<img>` tag, since 2.1.0)
- `wcf\system\gridView\renderer\CountryColumnRenderer` (since 2.1.0)
- `wcf\system\view\filter\CountrySelectFilter` (since 2.1.0)

Notes:
- The data is built by a cache builder from the available SVG files. After adding/removing flags, clear the cache in the ACP under “System → Management → Clear cache”.
- `getFilePath()` is relative to the WCF directory (`RELATIVE_WCF_DIR`) and works in regular templates. Use `getURL()` wherever an absolute URL is required, e.g. in emails or API responses.
- Country names come from ICU in the language of the current user. Subdivisions unknown to ICU are shown with their code, e.g. "United Kingdom (SCT)".

## License

This project is licensed under the MIT License. It allows free use, modification, and distribution, including for commercial purposes. For details, see the included [LICENSE](LICENSE) file.

## Contributing

Pull requests are welcome! Please make sure that new flags are in SVG format and named according to the lowercase ISO 3166-1 code (or ISO 3166-2 for subdivisions, e.g. `gb-sct`).

## Contact

For questions or suggestions: [GitHub Issues](https://github.com/Sonlong-Community/Country-Flags/issues)
