<?php

namespace wcf\system\country;

use wcf\system\WCF;
use wcf\util\StringUtil;

/**
 * Represents a country with code, name, and flag path.
 *
 * @author Stefan Larisch <Sonlong>, Marco Daries
 * @copyright 2002-2025 Sonlong-Community
 * @license MIT License <https://opensource.org/licenses/MIT>
 */
final class CountryItem
{
    public function __construct(
        private readonly string $countryCode
    ) {
    }

    /**
     * Returns the country code.
     */
    public function getCountryCode(): string
    {
        return $this->countryCode;
    }

    /**
     * Returns the name of the country.
     *
     * The name is provided by ICU. Subdivision codes such as `gb-sct` are not known to ICU,
     * they are shown as the name of the country followed by the subdivision code, e.g.
     * "United Kingdom (SCT)".
     */
    public function getCountryName(): string
    {
        $parts = \explode('-', $this->countryCode, 2);
        $country = \strtoupper($parts[0]);
        $subdivision = $parts[1] ?? '';

        $name = \Locale::getDisplayRegion(
            \sprintf('-%s', $country),
            WCF::getLanguage()->getLocale(),
        ) ?: $country;

        if ($subdivision !== '') {
            $name .= \sprintf(' (%s)', \strtoupper($subdivision));
        }

        return $name;
    }

    /**
     * Returns the file path for the country flag icon.
     */
    public function getFilePath(): string
    {
        return \sprintf(
            '%simages/country/flags/%s.svg',
            RELATIVE_WCF_DIR,
            $this->countryCode
        );
    }

    /**
     * Returns the URL for the country flag icon.
     *
     * @since 2.0.0
     */
    public function getURL(): string
    {
        return \sprintf(
            '%simages/country/flags/%s.svg',
            WCF::getPath(),
            $this->countryCode
        );
    }

    /**
     * Returns an `<img>` tag of the country flag.
     *
     * The flag is shown in a square box of the given size with its aspect ratio preserved,
     * the `alt` attribute is empty because the flag is meant to accompany the country name.
     *
     * @since 2.1.0
     */
    public function getImageTag(int $size = 24, bool $lazyLoading = true): string
    {
        return \sprintf(
            '<img src="%s" width="%d" height="%d" alt="" loading="%s" class="countryFlag">',
            StringUtil::encodeHTML($this->getURL()),
            $size,
            $size,
            $lazyLoading ? 'lazy' : 'eager'
        );
    }
}
