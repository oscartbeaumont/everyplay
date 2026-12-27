import { createSignal, onSettled, Show } from "solid-js";

import type { ServiceId } from "~/api";
import { api } from "~/client/api";
import { useSession } from "~/client/session";
import { AccountMenu } from "~/components/AccountMenu";
import { enabledServices } from "~/lib/landing";
import { HeaderLogo } from "~/ui/Logo";

import { ArrowRightIcon } from "./Icons";
import { LandingSignInAction } from "./LandingSignInAction";

/**
 * The landing page's own chrome: the wordmark and the account slot.
 *
 * There are no section links: the page is short enough to scroll, and the
 * sample and sign-in calls to action live in the hero and the final band.
 * The sign-in state comes from the server session snapshot, so the slot never
 * starts as the wrong control; it fades in once hydration has settled, with
 * its space reserved so the logo does not move.
 *
 * Signed out, the button opens the same dialog as the hero and final call to
 * action. The flags start at the documented Spotify default and are refined
 * after hydration, so the server and first client render still agree.
 */
export function LandingNav() {
  const session = useSession();
  const [ready, setReady] = createSignal(false);
  const [enabled, setEnabled] = createSignal<readonly ServiceId[]>(["spotify"]);

  onSettled(() => {
    setReady(true);

    if (session.signedIn()) return;

    void api
      .config()
      .then((config) => {
        const next = enabledServices(config);

        setEnabled((current) =>
          current.length === next.length &&
          current.every((service, index) => service === next[index])
            ? current
            : next,
        );
      })
      .catch(() => {
        // The documented default is enough to keep the sign-in button usable.
      });
  });

  return (
    // The same bar as the app shell (sticky, 56px on a phone and 72px from md
    // up, paper with a blur), so going from `/` to the dashboard leaves the
    // logo and the avatar exactly where they were. The landing opens on the
    // hero, so its hairline only fades in once the page scrolls (motion.css).
    <header class="landing-chrome sticky top-0 z-40 bg-paper/95 pt-[var(--safe-top)] backdrop-blur-sm">
      {/* 55px plus the 1px hairline is the app shell's 56px phone bar; from
          md up both are 72px plus the hairline.
          The logo and the account slot wrap onto a second row instead of
          overflowing: at 320px, or with enlarged text, the signed-in slot is
          wider than what is left beside the wordmark. */}
      <div class="mx-auto flex min-h-[55px] w-full max-w-[1440px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-page py-1 md:min-h-[72px] md:flex-nowrap md:py-0">
        <a href="/" aria-label="Everyplay home" class="touch-target inline-flex shrink-0 items-center no-underline">
          <HeaderLogo />
        </a>

        <div
          class="auth-slot ml-auto flex min-h-11 min-w-11 shrink-0 flex-wrap items-center justify-end gap-2"
          data-ready={ready()}
        >
          <Show
            when={session.signedIn()}
            fallback={
              <LandingSignInAction
                enabled={enabled()}
                class="no-underline inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-control bg-ink px-3.5 text-small font-semibold text-white transition-colors duration-[var(--dur-hover)] hover:bg-ink/90 md:h-10 md:px-4"
              >
                Sign in
                <ArrowRightIcon class="size-4 md:hidden" />
              </LandingSignInAction>
            }
          >
            <div class="flex items-center gap-2.5">
              {/* The marketing page stays the site root for everyone, so a
                  signed-in visitor needs a visible way back to their stats
                  rather than only the avatar menu. The hero already carries
                  the cobalt "Open your overview", so this is the same quiet
                  ink control as "Sign in": the nav keeps one shape whether
                  or not you are signed in, and the page keeps one cobalt
                  action. */}
              <a
                href="/overview"
                class="group no-underline inline-flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-control bg-ink pl-3.5 pr-3 text-small font-semibold text-white transition-colors duration-[var(--dur-hover)] hover:bg-ink/90 md:h-10 md:pl-4"
              >
                Open your stats
                <ArrowRightIcon class="size-4 transition-transform duration-[var(--dur-hover)] group-hover:translate-x-0.5 motion-reduce:transition-none" />
              </a>
              <AccountMenu />
            </div>
          </Show>
        </div>
      </div>
    </header>
  );
}
