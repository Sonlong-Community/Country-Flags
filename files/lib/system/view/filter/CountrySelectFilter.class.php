<?php

namespace wcf\system\view\filter;

use wcf\system\country\CountryHandler;
use wcf\system\country\CountryItem;

/**
 * Filters a column that contains a country code with a dropdown of all available countries.
 *
 * The options are sorted by the country name in the active language. The names are already
 * localized, so they are not treated as language items.
 *
 * @author Stefan Larisch <Sonlong>, Marco Daries
 * @copyright 2002-2025 Sonlong-Community
 * @license MIT License <https://opensource.org/licenses/MIT>
 * @since 2.1.0
 */
final class CountrySelectFilter extends SelectFilter
{
    public function __construct(string $id, string $languageItem, string $databaseColumn = '')
    {
        parent::__construct(
            \array_map(
                static fn (CountryItem $country): string => $country->getCountryName(),
                CountryHandler::getInstance()->getCountries()
            ),
            $id,
            $languageItem,
            $databaseColumn,
            false
        );
    }
}
