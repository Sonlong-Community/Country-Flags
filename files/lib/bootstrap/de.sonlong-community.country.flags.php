<?php

/**
 * @author Stefan Larisch <Sonlong>, Marco Daries <xDeraiser>
 * @copyright 2002-2025 Sonlong-Community
 * @license MIT License <https://opensource.org/licenses/MIT>
 * @since 2.0.1
 */

use wcf\system\event\EventHandler;

return static function (): void {
    $eventHandler = EventHandler::getInstance();

    $eventHandler->register(
        \wcf\event\language\PreloadPhrasesCollecting::class,
        static function (\wcf\event\language\PreloadPhrasesCollecting $event): void {
            $event->preload('wcf.global.country.noSelection');
            $event->preload('wcf.global.filter.error.noMatches');
            $event->preload('wcf.global.filter.placeholder');
        }
    );
};
