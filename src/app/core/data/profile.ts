import type { Domain, Kpi, StackGroup, TimelineItem } from '../models';

export const SITE_URL = 'https://miguellopezt.github.io/portfolio';

export const PROFILE = {
  name: 'Miguel Alessandro López Tamagno',
  shortName: 'Miguel López Tamagno',
  initials: 'ML',
  role: 'Datos · Machine Learning y Deep Learning · Sistemas full-stack',
  jobTitle: 'Ingeniero de datos y Machine Learning',
  location: 'Madrid',
  coords: '40.4555° N · 3.4697° W',
  email: 'miguellopeztamagno@gmail.com',
  cv: 'data/cv_miguellopez.pdf',
  linkedin: 'https://www.linkedin.com/in/miguel-alessandro-lopez/',
  github: 'https://github.com/miguellopezt',
  availability: 'Ingeniero geoespacial · Abierto a prácticas y empleo',
  focus: [] as readonly string[],
  lead:
    'Ingeniero en Tecnologías de la Información Geoespacial por la UPM, ahora metido de lleno en el Máster en Analítica de Negocio y Big Data de la Universidad de Alcalá. Construyo sistemas de datos de punta a punta, del dato en bruto al servicio desplegado, y los justifico como se justifica un negocio. Dos siguen en producción y se pueden abrir ahora mismo.',
  description:
    'Ingeniero en Tecnologías de la Información Geoespacial (UPM), cursando el Máster en Analítica de Negocio y Big Data (UAH). Sistemas de datos completos con ETL, Machine Learning y Deep Learning, cloud y agentes de IA, con especialidad en datos geoespaciales.',
} as const;

export const HERO_METRICS: readonly (Kpi & { source: string })[] = [
  { value: '70K+', label: 'registros catastrales consultables en la web de valoración', source: 'GradientEstate' },
  { value: '<50 ms', label: 'por cada predicción del modelo de precios', source: 'GradientEstate · XGBoost' },
  { value: '0,992', label: 'mAP@50 detectando vehículos en ortofoto PNOA', source: 'TFG · YOLO OBB' },
  { value: '5,11°', label: 'de error medio al estimar hacia dónde apunta cada vehículo', source: 'TFG · ResNet' },
];

export const ABOUT = {
  paragraphs: [
    'Me interesan los proyectos con alcance, los que tienen detrás una oportunidad de negocio y no solo una buena métrica en validación. GradientEstate nació así. La información para valorar una vivienda existe y es pública, pero está repartida entre Catastro, el INE, el Ayuntamiento y los portales, y solo quien tiene herramientas propias la lee junta. Lo que busco con él es democratizar ese acceso.',
    'Para llegar ahí cubro el sistema entero: la ETL y el modelo, la API y el frontend, y el servidor de Oracle Cloud donde todo corre con Docker, Nginx y systemd. Trabajo a diario con agentes de IA (Claude Code, Gemini CLI, OpenCode), orquestados con n8n y una pasarela LiteLLM que reparte el trabajo entre varios proveedores. Me quitan de encima la parte mecánica. Lo que no delego es el criterio: qué se predice, qué variable importa y si un resultado tiene sentido para el negocio.',
    'La capa espacial la guardo con cariño. Es mi formación y un nicho donde todavía veo oportunidades, porque muchas decisiones dependen de dónde pasan las cosas. En lo que he hecho hasta ahora, una variable espacial bien construida ha aportado más a un modelo que afinar sus hiperparámetros, y es justo donde un agente genérico responde de forma genérica: hace falta conocer el dominio para saber qué pedirle y cuándo no fiarse.',
    'Me gradué en la UPM y el TFG lo hice como prácticas en el IGN, dentro de la Cátedra IGN y CNIG. Busco prácticas o un primer puesto en ingeniería de datos, ciencia de datos o analítica de negocio.',
  ],
  quoteLabel: 'Cómo trabajo',
  quote:
    'Lo que más condiciona un modelo es el dataset: qué variables entran, cómo se tratan, cómo interactúan y qué aporta cada una a la variable objetivo. Es la parte que más tiempo me lleva y la que menos se ve en una demo.',
  sectors: ['Vivienda', 'Medio ambiente', 'Urbanismo', 'Agricultura', 'Demografía', 'Movilidad'],
};

/** Cómo justifico un sistema: los cuatro pilares del máster al nivel crítico, aplicados a GradientEstate. */
export const PILARES = {
  lead:
    'En el máster justificamos cada sistema sobre cuatro pilares, negocio, TIC, datos y análisis, y con una escala de madurez. Yo apunto al nivel crítico, el más exigente. Así queda aplicado a GradientEstate.',
  items: [
    { title: 'Negocio', icon: 'users', text: 'Para quién existe: particulares que compran o venden sin acceso a una tasación, pequeños inversores que buscan barrio y reformas que salgan rentables, y la administración cuando analiza vivienda por zonas.' },
    { title: 'TIC', icon: 'server', text: 'Servicio en producción en Oracle Cloud, con FastAPI tras Nginx, React y MapLibre en el cliente y systemd para que se levante solo. Cada predicción tarda menos de 50 ms porque el contexto del edificio ya está calculado.' },
    { title: 'Datos', icon: 'database', text: 'Más de 10 fuentes públicas cruzadas por edificio, cada una a su escala: Catastro, INE, ruido, NO₂, transporte y precios por barrio. Es la capa que más tiempo consume y la que condiciona todo lo demás.' },
    { title: 'Análisis', icon: 'chart', text: 'XGBoost con 31 variables, las espaciales construidas a mano (estaciones a menos de 400 m, crecimiento de renta y precio por zona). La pregunta no es solo cuánto acierta, sino qué decisión permite tomar.' },
  ],
} as const;

export const DOMAINS: readonly Domain[] = [
  {
    title: 'Datos y ETL',
    icon: 'workflow',
    text: 'ETL en Python que descargan, limpian y cruzan fuentes públicas (Catastro, INE, MITECO, IRS, WMS del IGN) y las dejan en Parquet o PostGIS. Aquí se decide la calidad de todo lo que viene después.',
  },
  {
    title: 'Machine Learning y Deep Learning',
    icon: 'brain',
    text: 'XGBoost para problemas tabulares con muchas variables derivadas, LSTM para series temporales, YOLO OBB y ResNet para visión, y GNN con autoencoders para anomalías en grafos.',
  },
  {
    title: 'Sistemas y cloud',
    icon: 'server',
    text: 'APIs con FastAPI, frontends en React con MapLibre o Leaflet y despliegue propio en Oracle Cloud con Docker, Nginx, Uvicorn y systemd. Lo que entreno acaba en un servicio que alguien puede abrir.',
  },
  {
    title: 'IA y agentes',
    icon: 'sparkles',
    text: 'Agentes con LLM que programan, revisan y operan, orquestados con n8n y una pasarela LiteLLM con varios proveedores. Aceleran la parte mecánica; el criterio sigue siendo mío.',
  },
  {
    title: 'GIS',
    icon: 'map',
    text: 'ArcGIS Pro, QGIS y PostGIS para análisis espacial; GeoPandas, Shapely y Rasterio cuando hay que automatizarlo o meterlo en un pipeline.',
  },
  {
    title: 'Teledetección',
    icon: 'satellite',
    text: 'Imagen satelital y ortofoto PNOA: detección de objetos sobre ortofoto, series de NDVI para seguir cultivos y análisis de cobertura del suelo.',
  },
];

export const STACK: readonly StackGroup[] = [
  {
    title: 'Datos y cloud',
    code: '01',
    items: [
      { name: 'Python', devicon: 'devicon-python-plain' },
      { name: 'Pandas · GeoPandas', devicon: 'devicon-pandas-plain' },
      { name: 'PostgreSQL · PostGIS', devicon: 'devicon-postgresql-plain' },
      { name: 'SQLite · Parquet', devicon: 'devicon-sqlite-plain' },
      { name: 'Oracle Cloud', devicon: 'devicon-oracle-original' },
      { name: 'Nginx · Uvicorn', devicon: 'devicon-nginx-original' },
    ],
  },
  {
    title: 'ML y Deep Learning',
    code: '02',
    items: [
      { name: 'XGBoost', icon: 'grid' },
      { name: 'PyTorch', devicon: 'devicon-pytorch-original' },
      { name: 'TensorFlow', devicon: 'devicon-tensorflow-original' },
      { name: 'YOLO (OBB)', icon: 'scan' },
      { name: 'PyTorch Geometric', icon: 'globe' },
      { name: 'R', devicon: 'devicon-r-plain' },
    ],
  },
  {
    title: 'GIS y teledetección',
    code: '03',
    items: [
      { name: 'ArcGIS Pro · Online', icon: 'map' },
      { name: 'QGIS', icon: 'globe' },
      { name: 'Shapely · Rasterio', icon: 'layers' },
      { name: 'PNOA · WMS', icon: 'satellite' },
      { name: 'NDVI · Series temporales', icon: 'leaf' },
    ],
  },
  {
    title: 'Web',
    code: '04',
    items: [
      { name: 'FastAPI', devicon: 'devicon-fastapi-plain' },
      { name: 'React · Vite', devicon: 'devicon-react-original' },
      { name: 'Angular', devicon: 'devicon-angular-plain' },
      { name: 'MapLibre GL JS', icon: 'map' },
      { name: 'Leaflet', icon: 'pin' },
      { name: 'LLM · SSE', icon: 'sparkles' },
    ],
  },
  {
    title: 'IA y automatización',
    code: '05',
    items: [
      { name: 'Agentes con LLM', icon: 'sparkles' },
      { name: 'n8n', icon: 'workflow' },
      { name: 'LiteLLM', icon: 'layers' },
      { name: 'Docker', devicon: 'devicon-docker-plain' },
    ],
  },
];

export const MARQUEE = [
  'ETL', 'GeoPandas', 'XGBoost', 'LSTM', 'YOLO OBB', 'ResNet', 'Graph Neural Networks', 'Autoencoders',
  'FastAPI', 'React', 'MapLibre', 'PostGIS', 'Oracle Cloud', 'Docker', 'Agentes LLM', 'n8n', 'NDVI', 'PNOA',
];

export const TIMELINE: readonly TimelineItem[] = [
  {
    date: '2026 – actualidad',
    title: 'Máster Universitario en Analítica de Negocio y Big Data',
    org: 'Universidad de Alcalá',
    text: '60 ECTS, semipresencial. Analítica avanzada y Big Data aplicados a la toma de decisiones.',
    chips: ['60 ECTS', 'Big Data', 'Business Analytics'],
  },
  {
    date: '2022 – 2026',
    title: 'Grado en Ingeniería en Tecnologías de la Información Geoespacial',
    org: 'Universidad Politécnica de Madrid',
    text: 'SIG, infraestructuras de datos espaciales, Big Data, ingeniería de datos, programación y algoritmia aplicada a problemas geográficos. Fui delegado de 4º curso.',
    chips: ['Graduado', 'SIG', 'IDE', 'Big Data'],
  },
  {
    date: 'Prácticas · TFG',
    title: 'Prácticas en el IGN: detección de vehículos en ortofoto PNOA',
    org: 'Instituto Geográfico Nacional · Cátedra IGN y CNIG-UPM',
    text: 'Detección automática de vehículos sobre ortofoto con YOLO OBB y un regresor ResNet que estima su orientación, entrenados con 8.000 teselas del PNOA.',
    chips: ['mAP@50 0,992', 'MAE 5,11°'],
  },
];

export const SOFT_SKILLS = [
  {
    title: 'Análisis',
    img: 'img/icons/analitico.svg',
    text: 'Partir un problema de datos grande en piezas que se puedan resolver y comprobar una a una.',
  },
  {
    title: 'Versatilidad',
    img: 'img/icons/adaptabilidad.svg',
    text: 'He aplicado lo mismo a vivienda, medio ambiente, urbanismo, agricultura y demografía.',
  },
  {
    title: 'Trabajo en equipo',
    img: 'img/icons/innovacion.svg',
    text: 'Fui delegado de 4º curso en el Grado: hacía de enlace entre mis compañeros y el profesorado.',
  },
] as const;
