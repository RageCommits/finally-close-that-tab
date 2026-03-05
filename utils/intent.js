/**
 * Intent Classification - URL Pattern Matching
 * Categorize tabs based on URL patterns
 */

// Intent categories
export const INTENT_CATEGORIES = {
  CODE: 'code',
  DOCS: 'docs',
  SHEETS: 'sheets',
  SLIDES: 'slides',
  DESIGN: 'design',
  ENTERTAINMENT: 'entertainment',
  AI: 'ai',
  SOCIAL: 'social',
  EMAIL: 'email',
  SHOPPING: 'shopping',
  DEV_TOOLS: 'devtools',
  READ: 'read',
  GENERAL: 'general'
};

// URL patterns for each intent category (order matters - most specific first)
const INTENT_PATTERNS = {
  [INTENT_CATEGORIES.CODE]: [
    /github\.com\/.*\/pull/i,
    /github\.com\/.*\/issues/i,
    /github\.com\/.*\/blob/i,
    /github\.com\/.*\/commit/i,
    /github\.com\/.*\/actions/i,
    /github\.com\/.*\/tree/i,
    /github\.com\/.*\/compare/i,
    /gitlab\.com\/.*\/merge_requests/i,
    /gitlab\.com\/.*\/pipelines/i,
    /gitlab\.com\/.*\/commits/i,
    /gitlab\.com/i,
    /bitbucket\.org/i,
    /code\.google\.com/i,
    /replit\.com/i,
    /codesandbox\.io/i,
    /stackblitz\.com/i,
    /jenkins/i,
    /circleci\.com/i,
    /travis-ci\./i
  ],

  [INTENT_CATEGORIES.DOCS]: [
    /docs\.google\.com\/document/i,
    /notion\.so/i,
    /confluence\./i,
    /dropbox\.com\/paper/i,
    /evernote\.com/i,
    /onenote\.com/i,
    /coda\.io/i,
    /quip\.com/i
  ],

  [INTENT_CATEGORIES.SHEETS]: [
    /docs\.google\.com\/spreadsheets/i,
    /excel\.office\.com/i,
    /airtable\.com/i,
    /smartsheet\.com/i
  ],

  [INTENT_CATEGORIES.SLIDES]: [
    /docs\.google\.com\/presentation/i,
    /powerpoint\.office\.com/i,
    /slides\.com/i,
    /prezi\.com/i,
    /pitch\.com/i
  ],

  [INTENT_CATEGORIES.DESIGN]: [
    /figma\.com\/design/i,
    /figma\.com\/file/i,
    /canva\.com/i,
    /miro\.com/i,
    /sketch\.com/i,
    /invision\.com/i,
    /adobe\.com/i,
    /dribbble\.com/i,
    /behance\.net/i
  ],

  [INTENT_CATEGORIES.AI]: [
    /claude\.ai/i,
    /chatgpt\.com/i,
    /chat\.openai\.com/i,
    /bard\.google\.com/i,
    /gemini\.google\.com/i,
    /copilot\.microsoft\.com/i,
    /perplexity\.ai/i,
    /you\.com\/search/i,
    /poe\.com/i,
    /character\.ai/i,
    /huggingface\.co\/chat/i,
    /anthropic\.com/i
  ],

  [INTENT_CATEGORIES.ENTERTAINMENT]: [
    /youtube\.com/i,
    /youtu\.be/i,
    /netflix\.com/i,
    /hotstar\.com/i,
    /disneyplus\.com/i,
    /primevideo\.com/i,
    /amazon\..+\/prime/i,
    /vimeo\.com/i,
    /twitch\.tv/i,
    /hulu\.com/i,
    /max\.com/i,
    /peacocktv\.com/i,
    /paramountplus\.com/i,
    /apple\.com\/tv/i,
    /spotify\.com/i,
    /music\.youtube\.com/i,
    /soundcloud\.com/i,
    /loom\.com\/share/i
  ],

  [INTENT_CATEGORIES.SOCIAL]: [
    /twitter\.com/i,
    /x\.com/i,
    /linkedin\.com/i,
    /facebook\.com/i,
    /instagram\.com/i,
    /reddit\.com/i,
    /discord\.com/i,
    /slack\.com/i,
    /telegram\.org/i
  ],

  [INTENT_CATEGORIES.EMAIL]: [
    /mail\.google\.com/i,
    /outlook\.live\.com/i,
    /outlook\.office\.com/i,
    /yahoo\.com\/mail/i,
    /protonmail\.com/i
  ],

  [INTENT_CATEGORIES.SHOPPING]: [
    /flipkart\.com/i,
    /amazon\.com\/.*\/dp\//i,
    /amazon\.in/i,
    /amazon\.com\/gp\/product/i,
    /ebay\.com\/itm/i,
    /etsy\.com\/listing/i,
    /aliexpress\.com\/item/i,
    /myntra\.com/i,
    /ajio\.com/i,
    /meesho\.com/i,
    /snapdeal\.com/i,
    /\/cart/i,
    /\/checkout/i,
    /shopify\.com\/.*\/products/i
  ],

  [INTENT_CATEGORIES.DEV_TOOLS]: [
    /console\.cloud\.google\.com/i,
    /console\.aws\.amazon\.com/i,
    /portal\.azure\.com/i,
    /app\.datadog\.com/i,
    /sentry\.io/i,
    /vercel\.com/i,
    /netlify\.com/i,
    /heroku\.com/i,
    /railway\.app/i,
    /render\.com/i
  ],

  [INTENT_CATEGORIES.READ]: [
    /medium\.com/i,
    /substack\.com/i,
    /news\.ycombinator\.com/i,
    /stackoverflow\.com/i,
    /dev\.to/i,
    /hashnode\.com/i,
    /wikipedia\.org/i,
    /arxiv\.org/i,
    /\/blog\//i,
    /\/article\//i,
    /\/post\//i,
    /\/documentation\//i,
    /\/docs\//i,
    /readme/i
  ]
};

/**
 * Classify a URL into an intent category
 * @param {string} url - URL to classify
 * @returns {string} Intent category
 */
export function classifyIntent(url) {
  if (!url) {
    return INTENT_CATEGORIES.GENERAL;
  }

  // Check each intent category in order of specificity
  for (const [category, patterns] of Object.entries(INTENT_PATTERNS)) {
    for (const pattern of patterns) {
      if (pattern.test(url)) {
        return category;
      }
    }
  }

  return INTENT_CATEGORIES.GENERAL;
}

/**
 * Get a human-readable label for an intent category
 * @param {string} category - Intent category
 * @returns {string} Human-readable label
 */
export function getIntentLabel(category) {
  const labels = {
    [INTENT_CATEGORIES.CODE]: 'Code',
    [INTENT_CATEGORIES.DOCS]: 'Docs',
    [INTENT_CATEGORIES.SHEETS]: 'Sheets',
    [INTENT_CATEGORIES.SLIDES]: 'Slides',
    [INTENT_CATEGORIES.DESIGN]: 'Design',
    [INTENT_CATEGORIES.ENTERTAINMENT]: 'Entertainment',
    [INTENT_CATEGORIES.AI]: 'AI',
    [INTENT_CATEGORIES.SOCIAL]: 'Social',
    [INTENT_CATEGORIES.EMAIL]: 'Email',
    [INTENT_CATEGORIES.SHOPPING]: 'Shopping',
    [INTENT_CATEGORIES.DEV_TOOLS]: 'Dev Tools',
    [INTENT_CATEGORIES.READ]: 'Read',
    [INTENT_CATEGORIES.GENERAL]: 'General'
  };

  return labels[category] || 'General';
}

/**
 * Get all intent categories
 * @returns {Array<string>} Array of intent categories
 */
export function getAllIntentCategories() {
  return Object.values(INTENT_CATEGORIES);
}
