import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Fill } from "@/components/Placeholder";
import { Section } from "@/components/Section";
import { newsletter } from "@/lib/newsletter";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy · Vadim Pugin Art",
  description: "How vadimpugin.com and the newsletter handle your data.",
  alternates: { canonical: "/privacy" },
};

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="label mb-3 text-muted">{title}</h3>
      <div className="space-y-4 border-t border-black pt-4 text-base leading-relaxed text-black/80 md:text-lg md:leading-relaxed">
        {children}
      </div>
    </div>
  );
}

export default function PrivacyPage() {
  const email = site.contacts.email;
  return (
    <>
      <Header />
      <main>
        <Section id="privacy" title="Privacy">
          <div className="max-w-[44rem] space-y-12">
            <p className="text-base leading-relaxed text-black/80 md:text-lg md:leading-relaxed">
              This notice explains what happens to your data on vadimpugin.com and when you subscribe to the
              newsletter. Last updated {newsletter.policyUpdated}.
            </p>

            <Part title="Who is responsible">
              <p>
                The site and the newsletter are run by <Fill text={newsletter.sender} />. Postal address:{" "}
                <Fill text={newsletter.postalAddress} />. For anything about your data, write to{" "}
                <a href={`mailto:${email}`} className="text-link">
                  {email}
                </a>
                .
              </p>
            </Part>

            <Part title="What the newsletter collects">
              <p>
                Your email address, when you signed up and confirmed, and which page you signed up on. Nothing else
                is asked for.
              </p>
              <p>
                Signup is double opt-in: after you enter your address you get one email with a confirmation link,
                and you are added to the list only when you click it.
              </p>
            </Part>

            <Part title="Why, and on what basis">
              <p>
                Only to send you the newsletter you asked for: occasional letters about new works, exhibitions,
                residencies and tools. For visitors in the EU and UK, the legal basis is your consent, which you
                give by confirming and can withdraw at any time.
              </p>
            </Part>

            <Part title="Who handles it">
              <p>
                The list is stored and the letters are sent by <Fill text={newsletter.provider} />, which processes
                the data on our behalf under its own privacy and security terms. Your address is never sold or
                shared with anyone else.
              </p>
            </Part>

            <Part title="Unsubscribing and your rights">
              <p>
                Every letter has a one-click unsubscribe link, and you can also just reply or write to{" "}
                <a href={`mailto:${email}`} className="text-link">
                  {email}
                </a>
                . Unsubscribe requests are honoured right away.
              </p>
              <p>
                You can ask to see, correct or delete the data held about you. If you are in the EU or UK, you can
                also complain to your data protection authority.
              </p>
            </Part>

            <Part title="How long it is kept">
              <p>
                Until you unsubscribe. After that only your address is kept on a do-not-email list, so you are not
                added again by mistake, unless you ask for it to be deleted completely.
              </p>
            </Part>

            <Part title="The website itself">
              <p>
                The site sets no tracking or advertising cookies and runs no analytics. Like any website, its host
                (Vercel) keeps short-lived technical logs, such as IP addresses, for security and to keep the site
                running.
              </p>
            </Part>
          </div>
        </Section>
      </main>
      <Footer />
    </>
  );
}
