import { PROFILE } from "./profile";

export const ENERGY_PAGE = {
  href: "/energie",
  title: "Électricité en France, en direct",
  description:
    "Consommation, sources de production et intensité carbone de l'électricité en France, d'après les données publiques de RTE.",
  heading: "L'électricité en France, en direct",
  intro:
    "Consommation, sources de production et intensité carbone, mises à jour tous les quarts d'heure à partir des données publiques de RTE.",
};

export const ENERGY_HIGHLIGHT = {
  badge: "En direct",
  title: ENERGY_PAGE.title,
  text: "Consommation, sources de production et intensité carbone, d'après les données publiques de RTE.",
  linkLabel: "Voir le live",
  href: ENERGY_PAGE.href,
  isLive: true,
};

export const ENERGY_BUILD = {
  title: "Comment c'est construit",
  points: [
    {
      label: "Des données vérifiées",
      text: "La réponse de l'API de RTE est validée avec Zod avant d'être utilisée. Une réponse inattendue donne une erreur claire, jamais une page cassée.",
    },
    {
      label: "Un cache de 15 minutes",
      text: "Les données sont gardées en cache 15 minutes. Si le dernier relevé a plus d'une heure, la page redemande les données à RTE, pour n'afficher un retard que s'il est réel.",
    },
    {
      label: "Une page qui tient même si l'API tombe",
      text: "Le titre s'affiche tout de suite et les données arrivent ensuite. Si RTE ne répond pas, la page affiche un message de secours au lieu de planter.",
    },
    {
      label: "Un graphique fait main",
      text: "La courbe est un SVG dessiné à la main, sans librairie de graphiques. La page n'envoie aucun JavaScript pour l'afficher.",
    },
    {
      label: "Accessible",
      text: "Les chiffres existent aussi sous forme de tableaux, la courbe a une description textuelle, et tout se parcourt au clavier.",
    },
    {
      label: "Testé",
      text: "Les calculs, la récupération des données et l'affichage sont couverts par des tests automatisés.",
    },
  ],
  githubLabel: "Voir le code sur GitHub",
  githubHref: `${PROFILE.links.github}/portfolio-nad-cat`,
};
