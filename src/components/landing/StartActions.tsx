import { Show } from "solid-js";

import type { ServiceId } from "~/api";
import { useSession } from "~/client/session";
import { ctaLabel, otherSignInChoices } from "~/lib/landing";
import { buttonStyles } from "~/ui/Button";

import { ArrowRightIcon } from "./Icons";
import { LandingSignInAction } from "./LandingSignInAction";
import { SignInDialog } from "./SignInDialog";

/**
 * The phone row shares one line between the two buttons, so the size's 24px
 * inset would wrap every label; 16px keeps them on one line at 393px. From
 * 640px the pair is a wrapping row again and the size's own inset returns.
 */
const narrow = "max-sm:px-4";

/**
 * The primary calls to action, plus a secondary way to another service.
 *
 * The primary action is a one-click Spotify link while Spotify is live
 * ("Connect Spotify"), even when YouTube Music is also on. The sample account
 * is always one click away. A signed-in visitor gets a link to their overview
 * instead of a second sign-in. When another service is also live, a quiet
 * trigger opens the service dialog so YouTube Music visitors are not stranded.
 */
export function StartActions(props: {
  enabled: readonly ServiceId[];
  /** `paper` on the page, `cobalt` on the final tile, `ink` on the sample page's ink band. */
  tone?: "paper" | "cobalt" | "ink";
  /** Off on the sample page, where the link would point at itself. */
  sampleLink?: boolean;
  class?: string;
}) {
  const session = useSession();
  const tone = () => props.tone ?? "paper";
  const label = () => ctaLabel(props.enabled);
  const hasOtherService = () => otherSignInChoices(props.enabled).length > 0;
  const primaryClass = () =>
    buttonStyles(tone() === "cobalt" ? "inverse" : "primary", "lg", narrow);
  const sampleClass = () =>
    buttonStyles(
      tone() === "cobalt" ? "inverse-outline" : "secondary",
      "lg",
      narrow,
    );
  const otherClass = () =>
    "press inline-flex min-h-11 items-center rounded-control text-small font-semibold underline underline-offset-4 transition-colors duration-[var(--dur-hover)] " +
    (tone() === "paper"
      ? "text-mute hover:text-ink"
      : "text-white/80 hover:text-white");

  return (
    <div class={props.class}>
      {/* On a phone the pair shares one row, the primary wider than the sample, so
          both fit above the mosaic; from 640px they return to a wrapping row of
          their own sizes. The tracks may shrink past their labels' minimum, or
          200% text would make the row wider than the phone instead of wrapping. */}
      <div class="grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] items-stretch gap-2.5 sm:flex sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
        <Show
          when={session.signedIn()}
          fallback={
            <LandingSignInAction enabled={props.enabled} class={primaryClass()}>
              {label()}
              <ArrowRightIcon class="size-4" />
            </LandingSignInAction>
          }
        >
          <a href="/overview" class={primaryClass()}>
            <span class="hidden md:inline">Open your overview</span>
            {/* The shorter label keeps the arrow on the same line in the
                narrower phone column. */}
            <span class="md:hidden">Your overview</span>
            <ArrowRightIcon class="size-4" />
          </a>
        </Show>

        <Show when={props.sampleLink ?? true}>
          <a href="/overview?sample=1" class={sampleClass()}>
            <span class="hidden md:inline">Try without an account</span>
            <span class="md:hidden">Try the demo</span>
          </a>
        </Show>
      </div>

      <Show when={!session.signedIn() && hasOtherService()}>
        <div class="mt-3">
          <SignInDialog
            enabled={props.enabled}
            trigger={(triggerProps) => (
              <button {...triggerProps} type="button" class={otherClass()}>
                Or sign in with another service
              </button>
            )}
          />
        </div>
      </Show>
    </div>
  );
}
