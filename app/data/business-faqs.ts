import { SITE_URL } from '@/app/data/business-entity';

export const FAQ_SECTIONS = [
  'About us',
  'For retailers',
  'For brands and publishers',
  'Elsewhere',
] as const;

export type FaqSection = (typeof FAQ_SECTIONS)[number];

export type BusinessFaq = {
  section: FaqSection;
  question: string;
  answer: string;
};

export const BUSINESS_FAQS: readonly BusinessFaq[] = [
  {
    section: 'About us',
    question: 'Who are you?',
    answer:
      "I'm Dave Langdon, and East Anglian Sales Ltd is my agency. I'm a greeting card and gift sales agent covering East Anglia, and I've been doing the job for over 11 years. I set up the limited company in 2022. I'm based in Ipswich and I'm a member of the UK Greeting Card Association.",
  },
  {
    section: 'About us',
    question: 'Which areas do you cover?',
    answer:
      "Suffolk, Norfolk, Essex, Cambridgeshire and Hertfordshire. I drive out from Ipswich, so if you're anywhere in those five counties, I can come and see you. Each county has its own page on the site if you want more detail.",
  },
  {
    section: 'About us',
    question: 'Can I buy cards or gifts from you directly?',
    answer:
      "I'm afraid not. I only sell to shops, so I'm not a retailer or a publisher. If you've seen something you like from one of my brands, your local independent card or gift shop is the best place to find it, and they can often order it in for you.",
  },
  {
    section: 'For retailers',
    question: 'Which brands do you carry?',
    answer:
      "Boxer Gifts, The Cambridge Confectionery Company, CGB Giftware, David Fischhoff, Emotional Rescue, Funky Monkey Gifts (FMG Signs & Gifts), Global Journey Gifts, Mint Publishing, Museums & Galleries, Ohh Deer, Paper Salad, Peppermint Grove, Rudi & Bear, Seedball and Star Editions. I'm their agent, which means I sell their ranges to shops in my area. I'm not the brands themselves, so if you have a question about a particular product, I'll pass it on to the right person.",
  },
  {
    section: 'For retailers',
    question: 'How do I place an order?',
    answer:
      "The easiest way is to book a visit. Call, email or fill in the form on the website, and I'll come to your shop with samples. We'll go through what suits your customers, and I'll take your order there and then. I'm happy to sort out repeat orders between visits too.",
  },
  {
    section: 'For retailers',
    question: 'Can you help with displays?',
    answer:
      'Yes. I can help you plan how to lay out cards and gifts in your shop, and I have display options for some ranges, including confectionery stands. Ask me about it when I visit.',
  },
  {
    section: 'For brands and publishers',
    question: "I'm a card or gift company looking for representation in East Anglia. Can you help?",
    answer:
      "Possibly, yes. I'm always open to talking to brands that would sit well alongside the ones I already carry and suit independent shops, garden centres and farm shops. Get in touch and tell me a bit about your range.",
  },
  {
    section: 'For brands and publishers',
    question: "What's the difference between a sales agent and a publisher?",
    answer:
      'A publisher designs and produces the cards. An agent like me represents several publishers in one area: I visit the shops, show them the ranges and take wholesale orders. The shops see one familiar face instead of a dozen reps, and the publishers get someone on the ground who knows the local trade.',
  },
  {
    section: 'For brands and publishers',
    question: 'Do you cover the rest of the UK?',
    answer:
      "No, just East Anglia. If you're building a national team of agents, I can be your agent for this region, and you'll need separate agents for the others.",
  },
  {
    section: 'Elsewhere',
    question: 'Have you written for the trade press?',
    answer:
      "Yes. I write a regular column for Greetings Today and I've been featured in Progressive Greetings. You can read them on the blog page.",
  },
];

export function faqsBySection(): { section: FaqSection; faqs: BusinessFaq[] }[] {
  return FAQ_SECTIONS.map((section) => ({
    section,
    faqs: BUSINESS_FAQS.filter((faq) => faq.section === section),
  }));
}

export function faqJsonLd(faqs: readonly BusinessFaq[] = BUSINESS_FAQS, id = `${SITE_URL}/faq#faq`) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': id,
    url: `${SITE_URL}/faq`,
    inLanguage: 'en-GB',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

/** Next.js JSON-LD script body. Escapes `<` so the payload cannot close the script tag. */
export function faqJsonLdScript(faqs: readonly BusinessFaq[] = BUSINESS_FAQS, id = `${SITE_URL}/faq#faq`) {
  return JSON.stringify(faqJsonLd(faqs, id)).replace(/</g, '\\u003c');
}
