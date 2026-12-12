// The privacy page. The text is fixed here on purpose: it must stay true to what
// the template does (one form, no cookies, no analytics), so it is not customer content.
import type { Lang } from './types';

export interface PrivacyText {
  intro: string;
  sections: { title: string; body: string[] }[];
}

interface Facts {
  name: string;
  email: string;
  form: boolean;
}

const TEXT: Record<Lang, (facts: Facts) => PrivacyText> = {
  en: ({ name, email, form }) => ({
    intro: `This is the website of ${name}. This page explains what personal information the site receives and what happens to it.`,
    sections: [
      {
        title: 'What we collect',
        body: form
          ? [
              'The personal information we receive is what you choose to send us in the form: your name, your email address, your phone number if you add it, and your message.',
              'With the form we also receive the address of the first page you opened on the site, the page that led you to the site, and the campaign tags of the link you came by, if it had any. Your browser keeps these only while this tab is open, so the form can send them.',
              'The site does not use cookies, analytics or advertising trackers.',
            ]
          : [
              'The site has no forms and does not use cookies, analytics or advertising trackers. If you write to us or call us, we receive only what you tell us.',
            ],
      },
      {
        title: 'Why we collect it',
        body: [
          'We use your details only to reply to you and to take care of what you asked for. We do not sell them and we do not pass them on for advertising.',
        ],
      },
      {
        title: 'Who else sees it',
        body: [
          ...(form
            ? ['The form reaches us through an online service that handles messages on our behalf. It may not use your details for anything else.']
            : []),
          'The company that hosts this site may keep ordinary technical logs, such as IP addresses, to keep the site secure.',
        ],
      },
      {
        title: 'Removing your details',
        body: [`To see, correct or delete what you sent us, write to ${email} and we will take care of it.`],
      },
    ],
  }),
  he: ({ name, email, form }) => ({
    intro: `זהו האתר של ${name}. בעמוד הזה מוסבר איזה מידע אישי מגיע אלינו דרך האתר ומה נעשה בו.`,
    sections: [
      {
        title: 'איזה מידע נאסף',
        body: form
          ? [
              'המידע האישי שמגיע אלינו הוא מה שבחרתם לשלוח בטופס: השם, כתובת האימייל, מספר הטלפון אם הוספתם אותו, וההודעה עצמה.',
              'יחד עם הטופס מגיעות אלינו גם כתובת העמוד הראשון שפתחתם באתר, כתובת העמוד שהוביל אתכם לאתר, ותגיות הקמפיין של הקישור שדרכו הגעתם, אם היו כאלה. הדפדפן שומר אותן רק כל עוד הלשונית הזו פתוחה, כדי שהטופס יוכל לשלוח אותן.',
              'האתר לא משתמש בעוגיות, בכלי מעקב וניתוח או בפרסום ממוקד.',
            ]
          : [
              'באתר אין טפסים, והוא לא משתמש בעוגיות, בכלי מעקב וניתוח או בפרסום ממוקד. אם תכתבו או תתקשרו אלינו, יגיע אלינו רק מה שתמסרו בעצמכם.',
            ],
      },
      {
        title: 'למה',
        body: ['הפרטים משמשים אותנו רק כדי לחזור אליכם ולטפל בפנייה שלכם. אנחנו לא מוכרים אותם ולא מעבירים אותם לצורכי פרסום.'],
      },
      {
        title: 'מי עוד רואה את המידע',
        body: [
          ...(form ? ['הטופס מגיע אלינו דרך שירות מקוון שמטפל בהודעות עבורנו. לשירות אסור להשתמש בפרטים לשום מטרה אחרת.'] : []),
          'החברה שמאחסנת את האתר עשויה לשמור רישום טכני רגיל, כמו כתובות IP, לצורכי אבטחה.',
        ],
      },
      {
        title: 'מחיקת הפרטים',
        body: [`כדי לראות, לתקן או למחוק את מה ששלחתם לנו, כתבו אל ${email} ונטפל בזה.`],
      },
    ],
  }),
};

export const privacyText = (lang: Lang, facts: Facts): PrivacyText => TEXT[lang](facts);
