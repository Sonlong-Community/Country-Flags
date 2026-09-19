# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Projekt

WoltLab-Suite-Plugin `de.sonlong-community.country.flags` (aktuell v2.0.0, benötigt `com.woltlab.wcf` >= 6.2.0). Es stellt ~255 Länderflaggen als SVG (ISO-Code, klein geschrieben, z. B. `de.svg`) sowie API und Formularfeld für andere Plugins bereit. Es ist ein reines Entwickler-Plugin ohne eigene Endnutzer-Funktionen. Der Namespace ist `wcf\…` (Plugin-Code liegt im WCF-Namespace, nicht in einer eigenen App).

## Framework-Referenz

Das Framework (WoltLab Suite Core 6.2) liegt **außerhalb des Repos** unter `/raw/WCF-6.2` (nicht `WSC6.2`; daneben `WCF-6.1`, `WCF-6.3`). Nutze es zum Nachschlagen von Basisklassen (`SingletonFactory`, `AbstractEagerCache`, `AbstractFormField`, `TImmutableFormField` …), z. B. unter `/raw/WCF-6.2/com.woltlab.wcf/files/lib/` und für TS-Typen `/raw/WCF-6.2/ts` bzw. `node_modules/@woltlab/d.ts`. Die PHPStan-Konfiguration ([phpstan.neon](phpstan.neon)) nutzt diesen Pfad direkt: `/raw/WCF-6.2/phpstan-ambient.neon` (include) und `/raw/WCF-6.2/wcfsetup/install/files` (scanDirectories); PHP-Version 8.3.2–8.4.99, Level 6, `phpstan-baseline.neon` wird eingebunden. Ein Bootstrap-File gibt es nicht mehr.

## Befehle

```bash
composer csfix          # php-cs-fixer (Regeln: .php-cs-fixer.dist.php, nur files/)
composer stan           # PHPStan Level 6; ACHTUNG: Script nutzt --generate-baseline und überschreibt phpstan-baseline.neon
vendor/bin/phpcs        # PSR12 laut .phpcs.xml (falls installiert; nicht in composer.json)

npx tsc                 # TS (ts/) -> AMD-JS (files/js/), siehe tsconfig.json
npx prettier --write ts # printWidth 120, trailingComma all
npx eslint ts           # es gibt keine eigene eslint.config im Repo (Vorlage: /raw/WCF-6.2/eslint.config.mjs)
```

Es gibt keine Tests. Ein Build-/Package-Skript existiert nicht; das Plugin-Archiv (`*.tar`/`*.tar.gz`, git-ignoriert) wird manuell aus `files/`, `templates/`, `language/`, `package.xml` gebaut.

## Architektur

Datenfluss: SVG-Dateien → Cache → Handler → Formularfeld → JS-Chooser.

- `files/images/country/flags/*.svg` – die einzige Datenquelle. Der Dateiname (ohne Endung) ist der Ländercode. Es gibt keine Datenbanktabelle und keine Namenslisten.
- `CountryCache` (`files/lib/system/cache/eager/`) – `AbstractEagerCache`, globbt `RELATIVE_WCF_DIR/images/country/flags/*.svg` und erzeugt `CountryItem`s je Code. Nach Hinzufügen/Entfernen von Flaggen muss im ACP der Cache geleert werden.
- `CountryHandler` (`files/lib/system/country/`) – `SingletonFactory`, lädt den Cache und sortiert die Länder per `strcasecmp` nach dem **lokalisierten** Namen. Sortierung hängt daher von der aktiven Sprache ab.
- `CountryItem` – Wertobjekt. Der Ländername kommt nicht aus Sprachvariablen, sondern aus `\Locale::getDisplayRegion()` (ICU/intl) mit `WCF::getLanguage()->getLocale()`. `getFilePath()` liefert einen relativen Pfad (`RELATIVE_WCF_DIR`), `getURL()` (seit 2.0.0) die absolute URL via `WCF::getPath()`.
- `CountryFlagFormField` (`files/lib/system/form/builder/field/`) – Form-Builder-Feld (immutable-fähig). Template `templates/shared_countryFlagFormField.tpl` rendert ein `<noscript>`-`<select>` als Fallback und initialisiert per `require()` das JS-Modul `Sonlong/CountryFlags/Chooser` mit den Ländern als JSON (`getCountriesJSON()`: `code => {countryName, iconPath}`). Das DataHandler-Modul `Sonlong/CountryFlags/Form/Builder/Field/CountryFlag` liest den Wert clientseitig aus.
- `ts/Sonlong/CountryFlags/*.ts` → kompiliert nach `files/js/Sonlong/CountryFlags/*.js`. **Beide Verzeichnisse sind eingecheckt**: Nach TS-Änderungen immer neu kompilieren und die `.js`-Dateien mit committen; `.js` nie von Hand editieren.
- `language/{de,en}.xml` – enthält nur `wcf.global.country.noSelection`.
- `package.xml` – Version/Datum hier bei Releases anpassen. Instruktionen: `file`, `template`, `language` (Install); Update ab 1.0.4 nur `file` und `template`. Neue Sprachvariablen greifen bei Updates also nicht, solange kein `language`-Eintrag im Update-Block ergänzt wird.

## Konventionen

- PHP: Klassen `final`, `#[\Override]`, native Funktionen mit führendem Backslash (`\sprintf`, `\json_encode`), 4 Leerzeichen, Klassen-Docblock mit `@author Stefan Larisch <Sonlong>, Marco Daries <xDeraiser>` / `@copyright` / `@license`. Neue öffentliche API mit `@since <Version>` annotieren.
- Templates (`.tpl`) und `.editorconfig`-Standard: Tabs in Templates, siehe `.editorconfig`.
- Neue Flaggen: SVG, kleingeschriebener ISO-Code als Dateiname (PR-Vorgabe laut README).
- Commit-Stil: Conventional Commits (`fix:`, `chore:`), Release-Commits `Version X.Y.Z`.
