import type { Commune } from "@/lib/communes";
import { PROFILE } from "./profile";

export const BIODIVERSITY_PAGE = {
  href: "/biodiversite",
  title: "Biodiversité près de chez vous",
  description:
    "Les oiseaux, insectes, plantes et autres animaux les plus observés autour d'une commune française, d'après les observations publiques d'iNaturalist.",
  heading: "La biodiversité près de chez vous",
  intro:
    "Quelles espèces vivent près de chez vous ? Cherchez votre commune et découvrez les oiseaux, les insectes, les plantes et les autres animaux les plus observés aux alentours.",
};

export const BIODIVERSITY_HIGHLIGHT = {
  badge: "Par commune",
  title: BIODIVERSITY_PAGE.title,
  text: "Les oiseaux, insectes, plantes et autres animaux les plus observés autour d'une commune, d'après iNaturalist.",
  linkLabel: "Voir les espèces",
  href: BIODIVERSITY_PAGE.href,
};

export const BIODIVERSITY_NOTE = {
  title: "À savoir",
  points: [
    "Les observations viennent d'iNaturalist, où chacun peut partager ses photos d'espèces sauvages. Seules celles vérifiées par la communauté sont comptées.",
    "« Les plus observées » ne veut pas dire « les plus présentes » : une espèce facile à voir et à photographier est plus souvent signalée qu'une espèce discrète.",
    "Pour protéger les espèces sensibles, iNaturalist floute leur position. Elles peuvent donc manquer ici, ou apparaître alors qu'elles ont été vues un peu plus loin.",
  ],
};

export const BIODIVERSITY_WHY = {
  title: "Pourquoi cette page ?",
  paragraphs: [
    "La biodiversité peut sembler un sujet lointain. Elle devient plus concrète quand on découvre ce qui vit à quelques kilomètres de chez soi. C'est ce que j'ai voulu montrer ici.",
    "Pendant 11 ans, j'ai travaillé en clinique vétérinaire. Je soignais des animaux souvent déjà malades ou blessés. Aujourd'hui développeuse, je veux agir plus tôt, avec des outils simples et utiles, qui améliorent concrètement le quotidien.",
  ],
};

export const BIODIVERSITY_BUILD = {
  title: "Comment c'est fait",
  points: [
    {
      label: "Des données vérifiées, des pannes prévues",
      text: "Les réponses d'iNaturalist et de l'API des communes sont validées avec Zod. Si l'une d'elles ne répond pas, la page affiche un message de secours au lieu de planter.",
    },
    {
      label: "Une recherche fiable, utilisable au clavier",
      text: "La recherche attend une pause dans la frappe et ignore les réponses dépassées. Les communes trouvées sont de simples liens, à parcourir au clavier, et leur nombre est annoncé aux lecteurs d'écran.",
    },
    {
      label: "Des photos qui respectent leur licence",
      text: "Seules les photos dont la licence permet de les montrer ici sont affichées, avec leur auteur et leur licence. Les autres sont remplacées par une icône.",
    },
  ],
  githubLabel: "Voir le code sur GitHub",
  githubHref: `${PROFILE.links.github}/portfolio-nad-cat`,
};

// Same values as geo.api.gouv.fr: the default page does not need to call it.
export const DEFAULT_COMMUNE: Commune = {
  name: "Paris",
  code: "75056",
  center: { lat: 48.8589, lng: 2.347 },
  department: { code: "75", name: "Paris" },
};

export const DEFAULT_COMMUNE_CODE = DEFAULT_COMMUNE.code;

export const INATURALIST_URL = "https://www.inaturalist.org";
