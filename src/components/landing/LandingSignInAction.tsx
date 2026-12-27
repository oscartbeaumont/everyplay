import { Show } from "solid-js";
import type { JSX } from "@solidjs/web";

import type { ServiceId } from "~/api";
import { directSignInService } from "~/lib/landing";

import { directSignInClick, directSignInHref } from "./landingSignIn";
import { SignInDialog } from "./SignInDialog";

/**
 * A landing sign-in entry point that skips the dialog when there is no choice.
 *
 * With one service live its button is a real OAuth link, with the safe
 * fallback timezone in the href and the browser's own zone filled in on click.
 * With several live services, or none, it keeps the dialog: the picker when
 * there is a choice and the unavailable notice when every service is off.
 */
export function LandingSignInAction(props: {
  enabled: readonly ServiceId[];
  class: string;
  children: JSX.Element;
}) {
  return (
    <Show
      when={directSignInService(props.enabled)}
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
