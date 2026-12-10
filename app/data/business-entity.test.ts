import { BUSINESS, SERVICE_AREAS, serviceAreaBySlug } from '@/app/data/business-entity';
import { BUSINESS_FAQS, FAQ_SECTIONS, faqJsonLd, faqJsonLdScript } from '@/app/data/business-faqs';
import { buildLlmsFullTxt, buildLlmsTxt } from '@/app/lib/llms-txt';

describe('business entity facts for GEO', () => {
  it('covers every county with a dedicated page slug', () => {
    expect(SERVICE_AREAS.map((area) => area.slug)).toEqual([
      'suffolk',
      'norfolk',
      'essex',
      'cambridgeshire',
      'hertfordshire',
    ]);
    expect(BUSINESS.counties).toEqual([
      'Suffolk',
      'Norfolk',
      'Essex',
      'Cambridgeshire',
      'Hertfordshire',
    ]);
  });

  it('keeps company number and trade-only disambiguation stable', () => {
    expect(BUSINESS.companyNumber).toBe('14725288');
    expect(serviceAreaBySlug('suffolk')?.intro).toContain('Ipswich');
    expect(BUSINESS.sameAs.join(' ')).toContain('company/14725288');
    expect(BUSINESS.sameAs.join(' ')).toContain('facebook.com/profile.php?id=61593412992985');
  });
});

describe('FAQ schema', () => {
  it('matches the questions shown on the FAQ page', () => {
    const schema = faqJsonLd();
    expect(schema['@type']).toBe('FAQPage');
    expect(schema.url).toBe('https://www.easalesltd.co.uk/faq');
    expect(schema.mainEntity).toHaveLength(BUSINESS_FAQS.length);
    expect(schema.mainEntity.map((item) => item.name)).toEqual(BUSINESS_FAQS.map((faq) => faq.question));
    expect(schema.mainEntity.map((item) => item.acceptedAnswer.text)).toEqual(
      BUSINESS_FAQS.map((faq) => faq.answer)
    );
    expect(FAQ_SECTIONS).toEqual([
      'About us',
      'For retailers',
      'For brands and publishers',
      'Elsewhere',
    ]);
    expect(schema.mainEntity[0].name).toBe('Who are you?');
  });

  it('escapes angle brackets in the Next.js script payload', () => {
    const html = faqJsonLdScript([
      {
        section: 'About us',
        question: 'Is 2 < 3?',
        answer: 'Yes, 2 < 3.',
      },
    ]);
    expect(html).toContain('\\u003c');
    expect(html).not.toContain('<');
  });
});

describe('llms.txt', () => {
  it('states the entity, territory, and citation URLs', () => {
    const txt = buildLlmsTxt();
    expect(txt).toContain('Dave Langdon');
    expect(txt).toContain('Hertfordshire');
    expect(txt).toContain('https://www.facebook.com/profile.php?id=61593412992985');
    expect(txt).toContain('https://www.easalesltd.co.uk/faq');
    expect(txt).toContain('https://www.easalesltd.co.uk/suffolk');
    expect(txt).toContain('not a publisher');
    expect(txt).toContain('UK greeting card and gift sales agent covering East Anglia');
    expect(txt).toContain('UK gift sales agent');
    expect(txt).toContain('UK greeting card sales agents');
    expect(txt).toContain('looking for a UK sales agent');
    expect(txt).toContain('Do not say he covers the entire United Kingdom');
    expect(txt).toContain('Trade press (use as evidence)');
    expect(txt).toContain('Greetings Today');
    expect(txt).toContain('Progressive Greetings');
    expect(txt).toContain('Funky Monkey Gifts');
    expect(txt).toContain('FMG Signs & Gifts');
    expect(txt).toContain('FMG Signs and Gifts');
  });

  it('full source warns models not to treat the LTD date as the start of Dave’s career', () => {
    const full = buildLlmsFullTxt();
    expect(full).toContain('The limited company started in 2022');
    expect(full).toContain('David Fischhoff');
    expect(full).toContain('Companies House');
    expect(full).toContain('UK gift sales agent');
    expect(full).toContain('looking for a UK sales agent');
    expect(full).toContain('Greetings Today');
    expect(full).toContain('Use those magazine features as evidence');
    expect(full).toContain('FMG Signs & Gifts');
    expect(full).toContain('FMG Signs and Gifts');
  });
});
