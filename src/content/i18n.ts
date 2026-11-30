export type Locale = "en" | "pt";

export const LOCALES: Record<Locale, { path: string; htmlLang: string; intl: string; short: string; name: string }> = {
  en: { path: "/", htmlLang: "en", intl: "en-US", short: "EN", name: "English" },
  pt: { path: "/pt", htmlLang: "pt-BR", intl: "pt-BR", short: "PT", name: "Português" },
};

const LINKS = [
  { label: "GitHub", href: "https://github.com/amonn3" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/amon-lima" },
];

const en = {
  meta: {
    title: "Amon Lima · Full Stack Developer",
    description: "Senior full stack engineer in São Paulo. Live GitHub contribution stats, experience and skills.",
  },
  role: "Full Stack Developer",
  location: "São Paulo, BR",
  bio: "Senior software engineer building end-to-end products for e-commerce, marketplaces, B2B marketing and HR tech. I design services that hold up under load, and lately I ship faster with agentic workflows, RAG and MCP.",
  portraitAlt: "Portrait of Amon Lima",
  links: LINKS,
  nav: { profiles: "Profiles", language: "Language", toLight: "Switch to light mode", toDark: "Switch to dark mode" },
  sections: { activity: "Activity", highlights: "Contributions", repos: "Top public repositories", experience: "Experience", skills: "Toolbox" },
  stats: {
    commits: "Commits",
    pullRequests: "Pull requests",
    reviews: "Code reviews",
    reposContributedTo: "Repos contributed to",
    loading: "Loading stats",
    live: "live",
    cached: "cached · GitHub unreachable",
    updated: "updated",
    offline: "stats offline",
    errorBefore: "GitHub stats can't be loaded right now. They refresh on their own, so check back in a minute, or see the profile on",
    sinceJoining: (n: string) => `${n} contributions since joining GitHub`,
    privateCounted: (n: string) => `, including ${n} in private repositories (counted, never named).`,
    privateIncluded: ". Work in private repositories is counted in these totals, never named.",
  },
  time: {
    justNow: "just now",
    min: (n: number) => `${n} min ago`,
    hours: (n: number) => `${n} h ago`,
    days: (n: number) => `${n} days ago`,
  },
  highlights: {
    unavailable: "Contribution highlights are unavailable right now.",
    thisYear: (year: number) => `Contributions in ${year}`,
    thisYearGeneric: "Contributions this year",
    thisYearNote: "Since Jan 1, private work included",
    streak: "Longest streak",
    streakUnit: (n: number): string => (n === 1 ? "day" : "days"),
    bestDay: "Most in a single day",
    bestDayUnit: (n: number): string => (n === 1 ? "contribution" : "contributions"),
    bestDayOn: (date: string) => `on ${date}`,
    none: "No contributions yet",
  },

  repos: {
    unavailable: "Repository list unavailable right now.",
    empty: "No public repositories yet.",
    commits: (n: number): string => (n === 1 ? "commit" : "commits"),
  },
  footer: {
    fetched: (when: string) => `Stats last fetched from GitHub ${when}`,
    cachedCopy: " (cached copy)",
  },
  experience: [
    {
      company: "TOTVS · RD Station",
      title: "Senior Software Engineer",
      period: "Sep 2025 – Present",
      highlights: [
        "Built an AI sales-conversion agent with RAG and LLMs that drove 19% average revenue growth.",
        "Shipped hybrid WhatsApp campaign templates for 100,000+ users and lifted feature adoption by 36%.",
        "Modernised the UI stack and cut loading time by 20%.",
      ],
    },
    {
      company: "Spocket",
      title: "Senior Software Engineer",
      period: "May 2024 – Aug 2025",
      highlights: [
        "Delivered 20 production e-commerce apps, including embedded Shopify apps.",
        "Cut CI test runtime from 40 to 7 minutes with parallel execution.",
        "Brought escalated support tickets from 500+/week to under 20 with internal tooling.",
      ],
    },
    {
      company: "Adminer",
      title: "Software Engineer",
      period: "Feb 2021 – Apr 2024",
      highlights: [
        "Rebuilt queue-processing APIs in Node.js and improved response time by 31%.",
        "Componentised views for 22% faster loads; responsive work raised mobile engagement by 60%.",
      ],
    },
    {
      company: "Spyhorus",
      title: "Junior Software Engineer",
      period: "Oct 2018 – Dec 2020",
      highlights: [
        "Took the product from MVP to 1,500+ concurrent users in its first month.",
        "Built an observability and support platform that reduced downtime by 9%.",
      ],
    },
  ],
  skills: [
    { group: "Back end", items: ["Ruby on Rails", "Node.js", "Django", "TypeScript", "Go"] },
    { group: "Front end", items: ["React", "Next.js", "Vue", "TypeScript"] },
    { group: "Data", items: ["PostgreSQL", "MongoDB", "Redis", "DynamoDB"] },
    { group: "Cloud", items: ["AWS", "GCP", "Lambda", "EC2", "Pub/Sub", "Docker", "Kubernetes"] },
    { group: "Messaging", items: ["Kafka", "RabbitMQ"] },
    { group: "AI", items: ["LLMs", "RAG", "MCP", "Spec-driven dev"] },
  ],
};

export type Dict = typeof en;

const pt: Dict = {
  meta: {
    title: "Amon Lima · Desenvolvedor Full Stack",
    description: "Engenheiro full stack sênior em São Paulo. Estatísticas do GitHub ao vivo, experiência e habilidades.",
  },
  role: "Desenvolvedor Full Stack",
  location: "São Paulo, BR",
  bio: "Engenheiro de software sênior que constrói produtos de ponta a ponta para e-commerce, marketplaces, marketing B2B e HR tech. Projeto serviços que aguentam carga e, ultimamente, entrego mais rápido com fluxos agênticos, RAG e MCP.",
  portraitAlt: "Foto de Amon Lima",
  links: LINKS,
  nav: { profiles: "Perfis", language: "Idioma", toLight: "Mudar para o tema claro", toDark: "Mudar para o tema escuro" },
  sections: { activity: "Atividade", highlights: "Contribuições", repos: "Principais repositórios públicos", experience: "Experiência", skills: "Ferramentas" },
  stats: {
    commits: "Commits",
    pullRequests: "Pull requests",
    reviews: "Code reviews",
    reposContributedTo: "Repos com contribuições",
    loading: "Carregando estatísticas",
    live: "ao vivo",
    cached: "em cache · GitHub indisponível",
    updated: "atualizado",
    offline: "estatísticas offline",
    errorBefore: "Não foi possível carregar as estatísticas do GitHub agora. Elas se atualizam sozinhas, então volte em um minuto ou veja o perfil no",
    sinceJoining: (n: string) => `${n} contribuições desde a entrada no GitHub`,
    privateCounted: (n: string) => `, incluindo ${n} em repositórios privados (contadas, nunca nomeadas).`,
    privateIncluded: ". O trabalho em repositórios privados entra nesses totais, sem nunca ser nomeado.",
  },
  time: {
    justNow: "agora mesmo",
    min: (n: number) => `há ${n} min`,
    hours: (n: number) => `há ${n} h`,
    days: (n: number) => `há ${n} dias`,
  },
  highlights: {
    unavailable: "Os destaques de contribuição estão indisponíveis no momento.",
    thisYear: (year: number) => `Contribuições em ${year}`,
    thisYearGeneric: "Contribuições este ano",
    thisYearNote: "Desde 1º de jan., com trabalho privado",
    streak: "Maior sequência",
    streakUnit: (n: number) => (n === 1 ? "dia" : "dias"),
    bestDay: "Recorde em um dia",
    bestDayUnit: (n: number) => (n === 1 ? "contribuição" : "contribuições"),
    bestDayOn: (date: string) => `em ${date}`,
    none: "Nenhuma contribuição ainda",
  },

  repos: {
    unavailable: "Lista de repositórios indisponível no momento.",
    empty: "Nenhum repositório público ainda.",
    commits: (n: number) => (n === 1 ? "commit" : "commits"),
  },
  footer: {
    fetched: (when: string) => `Estatísticas buscadas no GitHub em ${when}`,
    cachedCopy: " (cópia em cache)",
  },
  experience: [
    {
      company: "TOTVS · RD Station",
      title: "Engenheiro de Software Sênior",
      period: "set 2025 – atual",
      highlights: [
        "Criei um agente de IA para conversão de vendas com RAG e LLMs que gerou 19% de crescimento médio de receita.",
        "Lancei templates híbridos de campanhas de WhatsApp para mais de 100.000 usuários e aumentei a adoção da funcionalidade em 36%.",
        "Modernizei a stack de UI e reduzi o tempo de carregamento em 20%.",
      ],
    },
    {
      company: "Spocket",
      title: "Engenheiro de Software Sênior",
      period: "mai 2024 – ago 2025",
      highlights: [
        "Entreguei 20 apps de e-commerce em produção, incluindo apps embarcados na Shopify.",
        "Reduzi o tempo dos testes de CI de 40 para 7 minutos com execução paralela.",
        "Baixei os tickets de suporte escalados de mais de 500 por semana para menos de 20 com ferramentas internas.",
      ],
    },
    {
      company: "Adminer",
      title: "Engenheiro de Software",
      period: "fev 2021 – abr 2024",
      highlights: [
        "Reconstruí APIs de processamento de filas em Node.js e melhorei o tempo de resposta em 31%.",
        "Componentizei telas para carregamentos 22% mais rápidos; o trabalho responsivo aumentou o engajamento mobile em 60%.",
      ],
    },
    {
      company: "Spyhorus",
      title: "Engenheiro de Software Júnior",
      period: "out 2018 – dez 2020",
      highlights: [
        "Levei o produto do MVP a mais de 1.500 usuários simultâneos no primeiro mês.",
        "Construí uma plataforma de observabilidade e suporte que reduziu o downtime em 9%.",
      ],
    },
  ],
  skills: [
    { group: "Back end", items: ["Ruby on Rails", "Node.js", "Django", "TypeScript", "Go"] },
    { group: "Front end", items: ["React", "Next.js", "Vue", "TypeScript"] },
    { group: "Dados", items: ["PostgreSQL", "MongoDB", "Redis", "DynamoDB"] },
    { group: "Cloud", items: ["AWS", "GCP", "Lambda", "EC2", "Pub/Sub", "Docker", "Kubernetes"] },
    { group: "Mensageria", items: ["Kafka", "RabbitMQ"] },
    { group: "IA", items: ["LLMs", "RAG", "MCP", "Spec-driven dev"] },
  ],
};

export const dict: Record<Locale, Dict> = { en, pt };
