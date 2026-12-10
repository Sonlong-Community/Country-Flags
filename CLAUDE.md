# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Projekt

WoltLab-Suite-Plugin `de.sonlong-community.country.flags` (aktuell v2.1.0, benötigt `com.woltlab.wcf` >= 6.2.9). Es stellt ~255 Länderflaggen als SVG (ISO-Code, klein geschrieben, z. B. `de.svg`) sowie API, Formularfeld und Grid-View-Bausteine (Spalten-Renderer, Filter) für andere Plugins bereit (u. a. MotoTip). Es ist ein reines Entwickler-Plugin ohne eigene Endnutzer-Funktionen. Der Namespace ist `wcf\…` (Plugin-Code liegt im WCF-Namespace, nicht in einer eigenen App).

## Framework-Referenz

Das Framework (WoltLab Suite Core 6.2) liegt **außerhalb des Repos** unter `/raw/WCF-6.2` (nicht `WSC6.2`; daneben `WCF-6.1`, `WCF-6.3`). Nutze es zum Nachschlagen von Basisklassen (`SingletonFactory`, `AbstractEagerCache`, `AbstractFormField`, `TImmutableFormField` …), z. B. unter `/raw/WCF-6.2/wcfsetup/install/files/lib/` und für TS-Typen `/raw/WCF-6.2/ts` bzw. `node_modules/@woltlab/d.ts`. Die PHPStan-Konfiguration ([phpstan.neon](phpstan.neon)) nutzt diesen Pfad direkt: `/raw/WCF-6.2/phpstan-ambient.neon` (include), `/raw/WCF-6.2/wcfsetup/install/files` (scanDirectories) und `/raw/WCF-6.2/constants.php` (scanFiles); PHP-Version 8.1.2–8.4.99 (wie der Core; das Plugin muss auf PHP 8.1 bis 8.4 laufen, also keine 8.2/8.3-only-Features wie `readonly`-Klassen, typisierte Klassenkonstanten, DNF-Typen oder `json_validate()`; `#[\Override]` ist ok, da unter 8.1 nur ein ignoriertes Attribut), **Level 8** (bewusst strenger als der Core, wie MotoTip), `phpstan-baseline.neon` wird eingebunden (leer halten). Ein PHPStan-Bootstrap-File gibt es nicht mehr. Das Tooling (phpstan.neon, composer-Scripts, tsconfig.json, eslint.config.mjs) entspricht MotoTip (`/projects/Sonlong-Community/MotoTip/main`).

## Befehle

```bash
composer csfix          # php-cs-fixer (Regeln: .php-cs-fixer.dist.php, nur files/)
composer stan           # PHPStan Level 8, muss fehlerfrei durchlaufen
composer stan-baseline  # nur bewusst: überschreibt phpstan-baseline.neon
vendor/bin/phpcs        # PSR12 laut .phpcs.xml (falls installiert; nicht in composer.json)

npx tsc                 # TS (ts/) -> AMD-JS (files/js/), strict-Modus, siehe tsconfig.json
npx prettier --write ts # printWidth 120, trailingComma all
npx eslint ts           # eslint.config.mjs (Flat-Config, recommended-type-checked + prettier, no-explicit-any/no-unsafe-* aktiv)
```

Es gibt keine Tests. Ein Build-/Package-Skript existiert nicht; das Plugin-Archiv (`*.tar`/`*.tar.gz`, git-ignoriert) wird manuell aus `files/`, `templates/`, `language/`, `package.xml` gebaut.

## Architektur

Datenfluss: SVG-Dateien → Cache → Handler → Formularfeld → JS-Chooser.

- `files/images/country/flags/*.svg` – die einzige Datenquelle. Der Dateiname (ohne Endung) ist der Ländercode. Es gibt keine Datenbanktabelle und keine Namenslisten.
- `CountryCache` (`files/lib/system/cache/eager/`) – `AbstractEagerCache`, globbt `RELATIVE_WCF_DIR/images/country/flags/*.svg` und erzeugt `CountryItem`s je Code. Nach Hinzufügen/Entfernen von Flaggen muss im ACP der Cache geleert werden.
- `CountryHandler` (`files/lib/system/country/`) – `SingletonFactory`, lädt den Cache und sortiert die Länder per `\Collator` (Locale der aktiven Sprache) nach dem **lokalisierten** Namen; jeder Name wird dabei nur einmal ermittelt. Nicht `strcasecmp` verwenden, das sortiert Umlaute (Ä/Ö/Å) hinter Z.
- `CountryItem` – Wertobjekt. Der Ländername kommt nicht aus Sprachvariablen, sondern aus `\Locale::getDisplayRegion()` (ICU/intl) mit `WCF::getLanguage()->getLocale()`. Unterregionen (`gb-eng`, `gb-nir`, `gb-sct`, `gb-wls`) kennt ICU nicht: Sie heißen wie das Land plus Kürzel in Klammern, z. B. „Vereinigtes Königreich (SCT)“. `getFilePath()` liefert einen relativen Pfad (`RELATIVE_WCF_DIR`), `getURL()` (seit 2.0.0) die absolute URL via `WCF::getPath()`. `getImageTag(int $size = 24, bool $lazyLoading = true)` (seit 2.1.0) ist die zentrale Flaggen-Ausgabe: `<img src="…" width height alt="" loading class="countryFlag">` mit maskierter `getURL()`; quadratische Box, Seitenverhältnis bleibt per `object-fit: contain` erhalten (Flaggen haben unterschiedliche viewBoxen). Andere Plugins sollen diese Methode statt eigener `<img>`-Tags verwenden.
- `CountryFlagFormField` (`files/lib/system/form/builder/field/`) – Form-Builder-Feld (immutable-fähig). Template `templates/shared_countryFlagFormField.tpl` rendert ein `<noscript>`-`<select>` als Fallback und initialisiert per `require()` das JS-Modul `Sonlong/CountryFlags/Chooser` mit den Ländern als JSON (`getCountriesJSON()`: `code => {countryName, iconPath}`). Das DataHandler-Modul `Sonlong/CountryFlags/Form/Builder/Field/CountryFlag` liest den Wert clientseitig aus.
- `Sonlong/CountryFlags/Chooser` ist ein durchsuchbares Dropdown (Suchfeld, Tastatur ↑/↓/Enter/Esc, ×-Button zum Abwählen) auf Basis von `Ui/Dropdown/Simple.initFragment()`. Styles liegen in `files/style/ui/sonlongCountryFlagChooser.scss`; der Core kompiliert alle `WCF_DIR/style/ui/*.scss` automatisch für Frontend **und** ACP (`StyleCompiler::getCoreFiles()`), nach Änderungen Styles im ACP neu erzeugen. Texte stammen aus Core-Phrasen (`wcf.global.filter.*`) plus `wcf.global.country.noSelection`; sie werden nicht per `{jsphrase}`, sondern im Bootstrap-Skript `files/lib/bootstrap/de.sonlong-community.country.flags.php` über `PreloadPhrasesCollecting` vorgeladen. Neue JS-Phrasen dort ergänzen. Das Bootstrap-Skript wird erst bei Paket-Installation/-Update registriert (`RebuildBootstrapper`).
- `CountryColumnRenderer` (`files/lib/system/gridView/renderer/`, seit 2.1.0) – `AbstractColumnRenderer` für Grid Views. Arbeitet nur mit dem Spaltenwert (Ländercode), nicht mit einem bestimmten `DatabaseObject`, damit es für jedes Objekt mit Ländercode-Spalte passt. Ausgabe `getImageTag()` + maskierter Name, leerer/unbekannter Code → `''`. Konstruktor `(int $flagSize = 24, bool $showName = true)`, CSS-Klasse `gridView__column--country`.
- `CountrySelectFilter` (`files/lib/system/view/filter/`, seit 2.1.0) – `SelectFilter` mit Konstruktor `(string $id, string $languageItem, string $databaseColumn = '')`; Optionen `code => Name` aus `CountryHandler` (bereits sortiert), `labelLanguageItems = false`. `renderValue()` liefert Klartext; der Core setzt Filter-Labels per DOM-Text ein, `SelectFormField` maskiert die Optionen selbst – also hier nicht zusätzlich maskieren.
- Styles für `img.countryFlag` und die Grid-Spalte liegen in `files/style/ui/sonlongCountryFlag.scss`.
- Beispiel Grid View:
  ```php
  GridViewColumn::for('countryCode')
      ->label('wcf.example.country')
      ->renderer(new CountryColumnRenderer())
      ->filter(new CountrySelectFilter('countryCode', 'wcf.example.country'))
      ->sortable();
  ```
- `ts/Sonlong/CountryFlags/*.ts` → kompiliert nach `files/js/Sonlong/CountryFlags/*.js`. **Beide Verzeichnisse sind eingecheckt**: Nach TS-Änderungen immer neu kompilieren und die `.js`-Dateien mit committen; `.js` nie von Hand editieren.
- `language/{de,en}.xml` – enthält nur `wcf.global.country.noSelection`.
- `package.xml` – Version/Datum hier bei Releases anpassen. Instruktionen: `file`, `template`, `language` (Install); Update von der jeweils letzten Minor-Reihe per Wildcard (aktuell `fromversion="2.0.*"`) mit `file` und `template`; 1.x-Installationen müssen erst auf 2.0.0 aktualisieren. Neue Sprachvariablen greifen bei Updates also nicht, solange kein `language`-Eintrag im Update-Block ergänzt wird.

## Konventionen

- PHP: Klassen `final`, `#[\Override]`, native Funktionen mit führendem Backslash (`\sprintf`, `\json_encode`), 4 Leerzeichen, Klassen-Docblock mit `@author Stefan Larisch <Sonlong>, Marco Daries` / `@copyright` / `@license`. Neue öffentliche API mit `@since <Version>` annotieren.
- Templates (`.tpl`) und `.editorconfig`-Standard: Tabs in Templates, siehe `.editorconfig`.
- Neue Flaggen: SVG, kleingeschriebener ISO-Code als Dateiname (PR-Vorgabe laut README).
- Commit-Stil: Conventional Commits (`fix:`, `chore:`), Release-Commits `Version X.Y.Z`.
