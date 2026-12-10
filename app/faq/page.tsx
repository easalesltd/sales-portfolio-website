import type { Metadata } from 'next';
import Link from 'next/link';
import { getCspNonce } from '@/app/lib/csp-nonce';
import { BUSINESS, SERVICE_AREAS } from '@/app/data/business-entity';
import { pageSocialFields } from '@/app/lib/site-social-meta';
import { faqJsonLdScript, faqsBySection } from '@/app/data/business-faqs';
import HomeRequestVisitCTA from '@/app/components/home/HomeRequestVisitCTA';

const FAQ_DESCRIPTION =
  'Frequently asked questions about Dave Langdon and East Anglian Sales Ltd: areas covered, brands, ordering, displays, and representation for publishers.';

export const metadata: Metadata = {
  title: 'Frequently asked questions | East Anglian Sales LTD',
  description: FAQ_DESCRIPTION,
  ...pageSocialFields({
    title: 'Frequently asked questions | East Anglian Sales LTD',
    description: FAQ_DESCRIPTION,
    path: '/faq',
  }),
};

export default async function FaqPage() {
  const nonce = await getCspNonce();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <script
        type="application/ld+json"
        nonce={nonce}
        dangerouslySetInnerHTML={{ __html: faqJsonLdScript() }}
      />
      <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
        Frequently asked questions
      </h1>
      <p className="mt-4 text-sm text-gray-600 dark:text-neutral-400">
        Trade customers: {BUSINESS.telephoneDisplay} · {BUSINESS.email}
      </p>

      {faqsBySection().map(({ section, faqs }) => (
        <section key={section} className="mt-10">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">{section}</h2>
          <dl className="mt-6 space-y-8">
            {faqs.map((faq) => (
              <div key={faq.question}>
                <dt className="text-lg font-semibold text-gray-900 dark:text-white">{faq.question}</dt>
                <dd className="mt-2 text-gray-700 leading-relaxed dark:text-neutral-300">{faq.answer}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}

      <section className="mt-12">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Counties covered</h2>
        <ul className="site-accent mt-3 flex flex-wrap gap-x-4 gap-y-2">
          {SERVICE_AREAS.map((area) => (
            <li key={area.slug}>
              <Link href={`/${area.slug}`} className="underline underline-offset-2 hover:no-underline">
                {area.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-10">
        <HomeRequestVisitCTA />
      </div>
    </div>
  );
}
