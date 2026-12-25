import { I18n } from "i18n-js";
import * as makePlural from "make-plural";

import af from "./translations/af.json";
import ar from "./translations/ar.json";
import bg from "./translations/bg.json";
import ca from "./translations/ca.json";
import cs from "./translations/cs.json";
import da from "./translations/da.json";
import de from "./translations/de.json";
import el from "./translations/el.json";
import en from "./translations/en.json";
import es from "./translations/es.json";
import esMX from "./translations/es-MX.json";
import eu from "./translations/eu.json";
import fi from "./translations/fi.json";
import fr from "./translations/fr.json";
import he from "./translations/he.json";
import hr from "./translations/hr.json";
import hu from "./translations/hu.json";
import id from "./translations/id.json";
import it from "./translations/it.json";
import ja from "./translations/ja.json";
import nb from "./translations/nb.json";
import nl from "./translations/nl.json";
import no from "./translations/no.json";
import pl from "./translations/pl.json";
import pt from "./translations/pt.json";
import ptBR from "./translations/pt-BR.json";
import ro from "./translations/ro.json";
import ru from "./translations/ru.json";
import si from "./translations/si.json";
import sk from "./translations/sk.json";
import sv from "./translations/sv.json";
import tr from "./translations/tr.json";
import uk from "./translations/uk.json";
import zhCN from "./translations/zh-CN.json";
import zhTW from "./translations/zh-TW.json";

const i18n = new I18n( {
  af,
  ar,
  bg,
  ca,
  cs,
  da,
  de,
  el,
  en,
  es,
  "es-MX": esMX,
  eu,
  fi,
  fr,
  he,
  hr,
  hu,
  id,
  it,
  ja,
  nl,
  nb,
  no,
  pl,
  pt,
  "pt-BR": ptBR,
  ro,
  ru,
  si,
  sk,
  sv,
  tr,
  uk,
  "zh-CN": zhCN,
  "zh-TW": zhTW,
} );

i18n.enableFallback = true;

// default is overwritten only for its type: make-plural puts all rules in it again
const pluralRules: Record<string, typeof makePlural.ar> = { ...makePlural, default: makePlural.en };
const hasTranslations = ( language: string ) => language in i18n.translations;

// make-plural has the plural rules of Unicode, like Intl.PluralRules, which Hermes lacks.
const registerPluralRule = ( name: string, getLocale: ( ) => string ) => {
  i18n.pluralization.register( name, ( _i18n, count ) => {
    // The language of the text shown: a device says "ru-RU", and gets English when there is no translation
    const language = i18n.locales.get( getLocale( ) ).find( hasTranslations ) ?? "en";
    // pt.json is the Portuguese of Portugal, where 0 is plural
    const rule = language === "pt" ? pluralRules.pt_PT : pluralRules[language.split( "-" )[0]];
    // some texts lack a form
    return [rule( count ), "other"];
  } );
};

registerPluralRule( "default", ( ) => i18n.locale );
Object.keys( i18n.translations ).forEach( language => registerPluralRule( language, ( ) => language ) );

export default i18n;
