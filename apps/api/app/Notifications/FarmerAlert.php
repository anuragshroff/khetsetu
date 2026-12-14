<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

/**
 * In-app notice for the farmer app (F13). `icon` is one of rupee | truck | clock | check | trend | bell;
 * `href` is an app route such as /offer/{id}. SMS/WhatsApp channels plug in here later (PRD §17).
 */
class FarmerAlert extends Notification
{
    use Queueable;

    public function __construct(public string $icon, public string $title, public ?string $body = null, public ?string $href = null) {}

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    public function toArray(object $notifiable): array
    {
        return ['icon' => $this->icon, 'title' => $this->title, 'body' => $this->body, 'href' => $this->href];
    }
}
