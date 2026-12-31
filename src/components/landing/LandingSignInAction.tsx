import { Show } from "solid-js";
import type { JSX } from "@solidjs/web";

import type { ServiceId } from "~/api";
import { directSignInService, primarySignInService } from "~/lib/landing";

import { directSignInClick, directSignInHref } from "./landingSignIn";
import { SignInDialog } from "./SignInDialog";

/**
 * A landing sign-in entry point that skips the dialog when there is no choice.
 *
 * The primary actions prefer Spotify, so with Spotify live their button is a
 * real Spotify OAuth link even when another service is also on, with the safe
 * fallback timezone in the href and the browser's own zone filled in on click.
 * The nav passes `preferSpotify={false}` so it keeps the picker whenever there
 * is a choice. Without a direct service it keeps the dialog: the picker when
 * there is a choice and the unavailable notice when every service is off.
 */
export function LandingSignInAction(props: {
  enabled: readonly ServiceId[];
  class: string;
  /** Whether the one-click Spotify action wins over the picker. */
  preferSpotify?: boolean;
  children: JSX.Element;
}) {
  const directService = () =>
    (props.preferSpotify ?? true)
      ? primarySignInService(props.enabled)
      : directSignInService(props.enabled);

  return (
    <Show
      when={directService()}
      fallback={
        <SignInDialog
          enabled={props.enabled}
          trigger={(triggerProps) => (
            <button {...triggerProps} type="button" class={props.class}>
              {props.children}
            </button>
          )}
        />
      }
    >
      {(service) => (
        <a
          href={directSignInHref(service())}
          onClick={(event) => directSignInClick(event, service())}
          class={props.class}
        >
          {props.children}
        </a>
      )}
    </Show>
  );
}
