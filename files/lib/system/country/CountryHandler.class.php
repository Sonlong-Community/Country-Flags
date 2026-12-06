<?php

namespace wcf\system\country;

use wcf\system\cache\eager\CountryCache;
use wcf\system\SingletonFactory;
use wcf\system\WCF;

/**
 * Handles country-related operations.
 *
 * @author Stefan Larisch <Sonlong>, Marco Daries
 * @copyright 2002-2025 Sonlong-Community
 * @license MIT License <https://opensource.org/licenses/MIT>
 */
final class CountryHandler extends SingletonFactory
{
    /**
     * @var array<string, CountryItem>
     */
    private array $countries = [];

    /**
     * Returns an array of country flags.
     *
     * @return array<string, CountryItem>
     */
    public function getCountries(): array
    {
        return $this->countries;
    }

    /**
     * Returns the country with the given code or `null` if it is unknown.
     */
    public function getCountry(string $countryCode): ?CountryItem
    {
        return $this->countries[$countryCode] ?? null;
    }

    #[\Override]
    protected function init(): void
    {
        $countries = (new CountryCache())->getCache();

        // Sort by the localized name using the collation rules of the active language,
        $names = \array_map(
            static fn (CountryItem $country): string => $country->getCountryName(),
            $countries
        );
        (new \Collator(WCF::getLanguage()->getLocale()))->asort($names);

        $this->countries = [];
        foreach (\array_keys($names) as $countryCode) {
            $this->countries[$countryCode] = $countries[$countryCode];
        }
    }
}
