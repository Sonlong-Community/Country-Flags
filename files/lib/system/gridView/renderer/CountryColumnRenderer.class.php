<?php

namespace wcf\system\gridView\renderer;

use wcf\data\DatabaseObject;
use wcf\system\country\CountryHandler;
use wcf\util\StringUtil;

/**
 * Renders a column that contains a country code as the country flag followed by the country name.
 *
 * The renderer only relies on the value of the column, so it works with any object that stores
 * a country code. Empty or unknown country codes are rendered as an empty string.
 *
 * @author Stefan Larisch <Sonlong>, Marco Daries
 * @copyright 2002-2025 Sonlong-Community
 * @license MIT License <https://opensource.org/licenses/MIT>
 * @since 2.1.0
 */
final class CountryColumnRenderer extends AbstractColumnRenderer
{
    public function __construct(
        private readonly int $flagSize = 24,
        private readonly bool $showName = true
    ) {
    }

    #[\Override]
    public function render(mixed $value, DatabaseObject $row): string
    {
        if (!\is_string($value) || $value === '') {
            return '';
        }

        $country = CountryHandler::getInstance()->getCountry($value);
        if ($country === null) {
            return '';
        }

        if (!$this->showName) {
            return $country->getImageTag($this->flagSize);
        }

        return \sprintf(
            '%s %s',
            $country->getImageTag($this->flagSize),
            StringUtil::encodeHTML($country->getCountryName())
        );
    }

    #[\Override]
    public function getClasses(): string
    {
        return 'gridView__column--country';
    }
}
