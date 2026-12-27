import { useLocation } from "@solidjs/router";
import { createMemo, createSignal, Show } from "solid-js";

import {
  supportLinks,
  waitlistContactEmail,
  waitlistCopy,
  waitlistServiceForPath,
} from "~/lib/waitlist";
import { Alert } from "~/ui/Alert";
import { Button } from "~/ui/Button";
import { ServiceIcon } from "~/ui/ServiceIcon";
import { TextField } from "~/ui/TextField";

type FormState = "idle" | "submitting" | "done";

const requirementCard =
  "flex min-w-0 flex-col rounded-tile border border-line bg-surface p-5";

const externalLink =
  "font-semibold text-ink underline decoration-line underline-offset-4 transition-colors duration-[var(--dur-hover)] hover:decoration-ink";

/**
 * One upcoming service's waitlist page.
 *
 * It says what the service needs before work can start (a funded developer
 * account and a tester who actually uses it), links to the ways to fund that,
 * and collects an email list to tell interested people when it is ready.
 */
export default function WaitlistPage() {
  const location = useLocation();
  const info = createMemo(() => {
    const service = waitlistServiceForPath(location.pathname);

    return service === null ? null : waitlistCopy[service];
  });

  const [email, setEmail] = createSignal("");
  const [canTest, setCanTest] = createSignal(false);
  const [state, setState] = createSignal<FormState>("idle");
  const [error, setError] = createSignal<string | null>(null);
  const [joinedAsTester, setJoinedAsTester] = createSignal(false);

  const submit = async (event: SubmitEvent) => {
    event.preventDefault();

    const service = info();

    if (service === null || state() === "submitting") return;

    setError(null);
    setState("submitting");

    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          service: service.id,
          email: email(),
          canTest: canTest(),
        }),
      });

      if (response.status === 429) {
        setError("Too many attempts. Wait a moment and try again.");
        setState("idle");

        return;
      }

      if (!response.ok) {
        setError(
          response.status === 400
            ? "Enter a valid email address and try again."
            : "Couldn't add you to the waitlist. Try again in a moment.",
        );
        setState("idle");

        return;
      }

      setJoinedAsTester(canTest());
      setState("done");
    } catch {
      setError("Couldn't reach Everyplay. Check your connection and try again.");
      setState("idle");
    }
  };

  return (
    <main class="page-enter mx-auto w-full max-w-[1440px] px-page pb-16 pt-8 md:pb-24 md:pt-14">
      <Show when={info()}>
        {(service) => (
          <div class="mx-auto max-w-[820px]">
            <p class="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-mute">
              Waitlist
            </p>

            <div class="mt-4 flex items-start gap-4">
              <ServiceIcon service={service().id} size="md" class="mt-1" />
              <div class="min-w-0">
                <h1 class="text-headline text-ink">
                  {service().name} is on the waitlist.
                </h1>
                <p class="mt-4 max-w-[60ch] text-body leading-relaxed text-mute">
                  {service().summary}
                </p>
              </div>
            </div>

            <section
              aria-labelledby="waitlist-requirements"
              class="mt-10 border-t border-line pt-8"
            >
              <h2
                id="waitlist-requirements"
                class="text-[1.3125rem] font-semibold leading-tight tracking-[-0.02em] text-ink md:text-[1.6875rem]"
              >
                What it needs
              </h2>
              <p class="mt-3 max-w-[64ch] text-body leading-relaxed text-mute">
                Everyplay is free and independent. {service().name} can only
                move ahead when two things are covered.
              </p>

              <ul class="mt-6 grid gap-4 md:grid-cols-2">
                <li class={requirementCard}>
                  <p class="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-mute">
                    01 · Developer account
                  </p>
                  <h3 class="mt-2 text-body font-semibold text-ink">
                    Someone to pay for the developer account
                  </h3>
                  <p class="mt-2 flex-1 text-small leading-relaxed text-mute">
                    {service().developerAccount} I need someone to cover that
                    cost before the integration can be built and kept running.
                  </p>
                  <div class="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-small">
                    <a
                      class={externalLink}
                      href={supportLinks.paypal}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      PayPal
                    </a>
                    <a
                      class={externalLink}
                      href={supportLinks.githubSponsors}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      GitHub Sponsors
                    </a>
                  </div>
                </li>

                <li class={requirementCard}>
                  <p class="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-mute">
                    02 · Tester
                  </p>
                  <h3 class="mt-2 text-body font-semibold text-ink">
                    Someone who uses {service().name} to test it
                  </h3>
                  <p class="mt-2 flex-1 text-small leading-relaxed text-mute">
                    {service().tester} I don't use {service().name} myself, so I
                    need someone who does to try each feature and report back
                    what breaks.
                  </p>
                  <div class="mt-4 text-small">
                    <a
                      class={externalLink}
                      href={`mailto:${waitlistContactEmail}?subject=${encodeURIComponent(`${service().name} tester`)}`}
                    >
                      Email Oscar to volunteer
                    </a>
                  </div>
                </li>
              </ul>
            </section>

            <section
              aria-labelledby="waitlist-join"
              class="mt-10 border-t border-line pt-8"
            >
              <h2
                id="waitlist-join"
                class="text-[1.3125rem] font-semibold leading-tight tracking-[-0.02em] text-ink md:text-[1.6875rem]"
              >
                Join the waitlist
              </h2>
              <p class="mt-3 max-w-[60ch] text-body leading-relaxed text-mute">
                Leave your email and I'll let you know when {service().name} is
                ready. No Everyplay account needed.
              </p>

              <Show
                when={state() !== "done"}
                fallback={
                  <Alert
                    tone="success"
                    role="status"
                    title={`You're on the waitlist for ${service().name}.`}
                    class="mt-6"
                  >
                    <p>
                      {joinedAsTester()
                        ? "Thanks for offering to test — I'll email you when there's a build to try."
                        : `I'll email you when ${service().name} is ready.`}
                    </p>
                  </Alert>
                }
              >
                <form class="mt-6 max-w-[520px]" onSubmit={(event) => void submit(event)}>
                  <TextField
                    label="Email address"
                    name="email"
                    type="email"
                    autocomplete="email"
                    required
                    value={email()}
                    onValueChange={setEmail}
                    placeholder="you@example.com"
                  />

                  <label class="mt-4 flex cursor-pointer items-start gap-3 rounded-control border border-line bg-surface p-4">
                    <input
                      type="checkbox"
                      class="mt-1 size-4 shrink-0 accent-[var(--color-cobalt)]"
                      checked={canTest()}
                      onChange={(event) => setCanTest(event.currentTarget.checked)}
                    />
                    <span class="min-w-0">
                      <span class="block text-body font-semibold text-ink">
                        I use {service().name} and can test it
                      </span>
                      <span class="mt-1 block text-small text-mute">
                        I'll reach out when there's something to try and ask you
                        to report what works and what doesn't.
                      </span>
                    </span>
                  </label>

                  <Show when={error()}>
                    {(message) => (
                      <Alert tone="danger" class="mt-4">
                        {message()}
                      </Alert>
                    )}
                  </Show>

                  <div class="mt-5 flex flex-wrap items-center gap-4">
                    <Button
                      type="submit"
                      variant="primary"
                      loading={state() === "submitting"}
                    >
                      Join the waitlist
                    </Button>
                    <p class="text-small text-mute">
                      We only use your email for this waitlist.{" "}
                      <a
                        href="/privacy"
                        class="text-mute underline decoration-line underline-offset-4 hover:text-ink"
                      >
                        Privacy policy
                      </a>
                    </p>
                  </div>
                </form>
              </Show>
            </section>
          </div>
        )}
      </Show>
    </main>
  );
}
