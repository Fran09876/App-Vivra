import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import es_common   from './es/common.json';
import es_home     from './es/home.json';
import es_auth     from './es/auth.json';
import es_experience from './es/experience.json';
import es_booking  from './es/booking.json';

import en_common   from './en/common.json';
import en_home     from './en/home.json';
import en_auth     from './en/auth.json';
import en_experience from './en/experience.json';
import en_booking  from './en/booking.json';

i18n.use(initReactI18next).init({
  resources: {
    es: {
      common:     es_common,
      home:       es_home,
      auth:       es_auth,
      experience: es_experience,
      booking:    es_booking,
    },
    en: {
      common:     en_common,
      home:       en_home,
      auth:       en_auth,
      experience: en_experience,
      booking:    en_booking,
    },
  },
  lng:           'es',      // Español por defecto
  fallbackLng:   'es',
  defaultNS:     'common',
  interpolation: { escapeValue: false },
});

export default i18n;
