/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    /** La sessione del pannello, messa dal middleware sotto /admin/. */
    sessione?: import('./lib/server/auth/sessioni').Sessione;
  }
}
