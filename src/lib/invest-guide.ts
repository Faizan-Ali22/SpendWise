/**
 * The Invest tab's content: general information with sources, read on `asOf`.
 * Plain text only, no personal data. When you update a figure, update `asOf` and the source's `read` date.
 * See wiki/pages/invest.md.
 */

export interface Source {
  label: string
  url: string
  /** date the source was read, YYYY-MM-DD */
  read: string
}

export type Risk = 'low' | 'medium' | 'high'

export interface Option {
  id: string
  name: string
  /** one line under the name */
  line: string
  risk: Risk
  /** 'yes' = Shariah compliant, 'both' = conventional and Shariah versions exist */
  shariah: 'yes' | 'no' | 'both'
  minimum: string
  returns: string
  what: string
  goodFor: string
  watchOut: string
  steps: string[]
  tax: string
  sources: Source[]
}

export interface Rate {
  id: string
  label: string
  pct: number
  optionId?: string
}

const READ = '2026-12-16'

const S = {
  sbp: { label: 'State Bank of Pakistan', url: 'https://www.sbp.org.pk/', read: READ },
  brPolicy: { label: 'Business Recorder: SBP keeps policy rate at 12%', url: 'https://www.brecorder.com/news/40453679/sbp-maintains-key-policy-rate-at-12pc', read: READ },
  brCpi: { label: 'Business Recorder: November inflation 9.7% (PBS data)', url: 'https://www.brecorder.com/news/40451681/nov-consumer-price-inflation-rises-97pc-yoy', read: READ },
  mufap: { label: 'MUFAP fund performance summary', url: 'https://www.mufap.com.pk/Industry/IndustryStatDaily?tab=1', read: READ },
  nssRates: { label: 'National Savings: latest profit rates', url: 'https://savings.gov.pk/latest-profit-rates/', read: READ },
  nssNews: { label: 'ProPakistani: National Savings rates of 18 Nov 2026', url: 'https://propakistani.pk/2026/11/18/new-profit-rates-announced-for-several-national-savings-schemes/', read: READ },
  nssProducts: { label: 'National Savings: products', url: 'https://savings.gov.pk/products/', read: READ },
  stsc: { label: 'National Savings: Short Term Savings Certificates', url: 'https://savings.gov.pk/short-term-savings-certificates/', read: READ },
  nbp: { label: 'NBP Funds: open an account', url: 'https://www.nbpfunds.com/invest-online/new-investor/', read: READ },
  sahulat: { label: 'PSX: Sahulat account', url: 'https://www.psx.com.pk/psx/resources-and-tools/investors/sahulat-account', read: READ },
  sahulatLimit: { label: 'PSX notice of 2 Apr 2026: Sahulat limit Rs 3 million', url: 'https://dps.psx.com.pk/download/attachment/273439-1.pdf', read: READ },
  psxGuide: { label: 'PSX investor awareness guide', url: 'https://www.psx.com.pk/psx/themes/psx/uploads/investor-awareness-guide.pdf', read: READ },
  psxDos: { label: 'PSX: investor do’s and don’ts', url: 'https://www.psx.com.pk/psx/resources-and-tools/investors/investor-dos-and-donts', read: READ },
  finMif: { label: 'FinHisaab: Meezan Islamic Fund (MUFAP data, 14 Dec 2026)', url: 'https://finhisaab.com/mutual-funds/meezan-islamic-fund', read: READ },
  finMcf: { label: 'FinHisaab: Meezan Cash Fund (MUFAP data, 14 Dec 2026)', url: 'https://finhisaab.com/mutual-funds/meezan-cash-fund', read: READ },
  fmrOct: { label: 'Al Meezan fund manager report, October 2026', url: 'https://www.almeezangroup.com/assets/uploads/2026/02/FMR-October-2026.pdf', read: READ },
  fmrEtf: { label: 'Meezan Pakistan ETF fund manager report, November 2026', url: 'https://dps.psx.com.pk/download/document/290749.pdf', read: READ },
  sbpPr: { label: 'SBP monetary policy statement, 14 Dec 2026', url: 'https://www.sbp.org.pk/assets/documents/press-release/PR-14-December-2026.pdf', read: READ },
  etf: { label: 'PSX data portal: Meezan Pakistan ETF', url: 'https://dps.psx.com.pk/etf/MZNPETF', read: READ },
  fbr: { label: 'FBR Circular 01 of 2025-26 (Finance Act 2025)', url: 'https://download1.fbr.gov.pk/Docs/2025841183918948CircularNo01of2025-26IncomeTax.pdf', read: READ },
  kpmg: { label: 'KPMG brief on Finance Act 2025', url: 'https://assets.kpmg.com/content/dam/kpmgsites/pk/pdf/2025/07/A-Brief-on-Finance-Act-2025.pdf.coredownload.inline.pdf', read: READ },
  vps: { label: 'HBL Asset Management: pension tax credit', url: 'https://hblasset.com/wp-content/uploads/2026/06/VPS-Tax-2025.pdf', read: READ },
  secpBrokers: { label: 'SECP, 9 Dec 2025: fake platforms copying licensed brokers', url: 'https://www.secp.gov.pk/wp-content/uploads/2025/12/Press-Release-SECP-Warns-Public-against-Fraudulent-Trading-Platforms-Impersonating-Licensed-Brokers.pdf', read: READ },
  secpApps: { label: 'SECP, 22 May 2025: unlicensed trading apps', url: 'https://www.secp.gov.pk/media-center/press-releases/secp-warns-public-against-fraudulent-online-trading-platforms-and-investment-schemes/', read: READ },
  secpOffshore: { label: 'SECP, 9 Apr 2025: unauthorised trading platforms', url: 'https://www.secp.gov.pk/media-center/press-releases/secp-cautions-public-against-illegal-offshore-trading-and-investment-platforms/', read: READ },
} satisfies Record<string, Source>

const OPTIONS: Option[] = [
  {
    id: 'mmf',
    name: 'Money market fund',
    line: 'The lowest-risk kind of mutual fund',
    risk: 'low',
    shariah: 'both',
    minimum: 'From Rs 1,000 at NBP Funds, opened online. Other fund companies set their own minimum.',
    returns: 'Last 12 months: about 9.7% to 11.5% a year. Shariah versions: about 9.9% to 11.2% (MUFAP, 16 Dec 2026).',
    what: 'Pools money into short-term government papers and bank deposits. Run by fund companies licensed by SECP.',
    goodFor: 'Emergency money, and anything you may need within a year.',
    watchOut: 'Returns follow the State Bank policy rate (12% now), so they drop when it is cut. It is not a bank deposit.',
    steps: [
      'Pick a fund company licensed by SECP and its money market fund. For halal, pick one marked Shariah compliant.',
      'Open an account on its website or app with your CNIC. NBP Funds starts at Rs 1,000 with no lock-in.',
      'Send money from a bank account in your own name.',
      'Add a fixed amount each month that you can keep up.',
    ],
    tax: 'For filers, 25% of dividends from debt funds like these goes to tax, and 15% of gains when you sell units. Non-filers pay more.',
    sources: [S.mufap, S.nbp, S.kpmg],
  },
  {
    id: 'sisa',
    name: 'Sarwa Islamic Savings Account',
    line: 'National Savings, Shariah compliant, from Rs 100',
    risk: 'low',
    shariah: 'yes',
    minimum: 'Rs 100, no maximum.',
    returns: 'Expected 12.04% a year from 18 Nov 2026.',
    what: 'A savings account with National Savings, which the Government of Pakistan runs.',
    goodFor: 'Emergency money if you want a Shariah compliant, government option.',
    watchOut: 'The rate is revised often by the government. You open it at a National Savings Centre, not online.',
    steps: [
      'Take your CNIC to a National Savings Centre.',
      'Fill in the account form and make your first deposit (Rs 100 or more).',
      'Add money whenever you can.',
    ],
    tax: 'Tax is taken from the profit before you get it, and non-filers pay double the filer rate.',
    sources: [S.nssProducts, S.nssRates, S.nssNews, S.fbr],
  },
  {
    id: 'stsc',
    name: 'Short Term Savings Certificates',
    line: 'National Savings, for 3, 6 or 12 months',
    risk: 'low',
    shariah: 'no',
    minimum: 'Rs 10,000, no maximum.',
    returns: 'From 18 Nov 2026: 11.56% for 3 months, 11.90% for 6 months, 12.14% for 1 year.',
    what: 'A government certificate you buy for a set time. Profit is paid at the end.',
    goodFor: 'Money you can leave alone for 3 to 12 months once you have Rs 10,000.',
    watchOut: "You can't cash it in during the first month, and profit only comes at the end.",
    steps: [
      'Take your CNIC to a National Savings Centre.',
      'Fill in form SC-1 (free) and pick 3, 6 or 12 months.',
      'Pay in cash or by cheque. A cheque counts once it clears.',
    ],
    tax: 'Tax is taken from the profit before you get it, and non-filers pay double the filer rate.',
    sources: [S.stsc, S.nssRates, S.nssNews, S.fbr],
  },
  {
    id: 'index',
    name: 'Index fund or ETF',
    line: 'A little of many big PSX companies at once',
    risk: 'high',
    shariah: 'both',
    minimum: 'One ETF unit at its market price plus broker fees. Meezan Pakistan ETF (Shariah) was Rs 17.86 on 16 Dec 2026.',
    returns: 'No fixed rate. Over the last 12 months most equity funds returned between -8% and +4% (MUFAP, 16 Dec 2026). Meezan Pakistan ETF moved between Rs 16.24 and Rs 25.29 in a year.',
    what: 'Follows a stock market index, so one company doing badly hurts less than owning that company alone.',
    goodFor: 'Money you will not need for at least 5 years, after your emergency money is in place.',
    watchOut: 'Prices can fall a lot and stay down for years. Never use money you may need soon.',
    steps: [
      'Check the broker on the PSX broker list and SECP before you sign up.',
      'Open a Sahulat account with that broker: CNIC and a short form, up to Rs 3 million.',
      'Send money from a bank account in your own name.',
      'Buy ETF units, or invest in an index fund through a fund company.',
      'Many people add the same amount every month instead of guessing the right time.',
    ],
    tax: 'For filers, 15% of dividends goes to tax. Gains on units sold within a year are taxed at 15%, less the longer you hold, and nothing after 6 years.',
    sources: [S.mufap, S.etf, S.sahulat, S.sahulatLimit, S.kpmg],
  },
  {
    id: 'dividend',
    name: 'Dividend shares',
    line: 'Shares of companies that pay out part of their profit',
    risk: 'high',
    shariah: 'both',
    minimum: 'The price of the shares you buy, plus broker fees. A Sahulat account allows up to Rs 3 million.',
    returns: 'No fixed rate. A company can cut its dividend, and its share price can fall.',
    what: 'You own part of a listed company and get a share of the profit it pays out.',
    goodFor: 'Long-term money, once you understand the companies you buy.',
    watchOut: 'Picking single shares is the riskiest option here: one company’s bad news hits you in full. Spread money across several.',
    steps: [
      'Check the broker on the PSX broker list and SECP before you sign up.',
      'Open a Sahulat account with that broker: CNIC and a short form.',
      'Pay only into the broker’s own account, in your own name.',
      'Check every contract note and your CDC alerts. Report a wrong one within one trading day.',
    ],
    tax: 'For filers, 15% of dividends goes to tax. Non-filers pay more.',
    sources: [S.sahulat, S.sahulatLimit, S.psxGuide, S.kpmg],
  },
  {
    id: 'vps',
    name: 'Voluntary pension scheme',
    line: 'Retirement savings with a tax credit',
    risk: 'medium',
    shariah: 'both',
    minimum: 'Set by each fund company.',
    returns: 'Depends on the mix you choose between money market, debt and shares.',
    what: 'A pension account with a fund company licensed by SECP. You choose how much goes into each kind of fund.',
    goodFor: 'People who pay income tax: you get a tax credit on contributions up to 20% of taxable income.',
    watchOut: 'The money is meant to stay until you retire, at an age you pick from 60 to 70. Taking it out early is taxed.',
    steps: [
      'Compare pension funds from fund companies licensed by SECP.',
      'Open an account with your CNIC and pick a mix.',
      'Claim the tax credit when you file your income tax return.',
    ],
    tax: 'At retirement, half can be taken out tax-free. The other half is taxed at your average rate of the last three years.',
    sources: [S.vps],
  },
]

export const GUIDE = {
  asOf: READ,
  facts: [
    { label: 'Policy rate', value: '12%', note: 'Kept on 14 Dec 2026', source: S.brPolicy },
    { label: 'Inflation', value: '9.7%', note: 'November 2026, year on year', source: S.brCpi },
  ],
  /** used by the growth calculator: yearly rate before tax */
  inflationPct: 9.7,
  rates: [
    { id: 'cash', label: 'Kept as cash', pct: 0 },
    { id: 'mmf', label: 'Money market fund', pct: 10.5, optionId: 'mmf' },
    { id: 'sisa', label: 'Sarwa savings', pct: 12.04, optionId: 'sisa' },
  ] satisfies Rate[],
  steps: [
    { title: 'Become a filer', text: "Being on FBR's Active Taxpayers List halves the tax taken from your profit." },
    { title: 'Build emergency money', text: 'Three months of spending in a money market fund or the Sarwa account, before anything risky.' },
    { title: 'Then invest for the long run', text: 'A fixed amount each month into an index fund or ETF, for money you won’t touch for 5 years.' },
  ],
  /** real past results, total change before tax; a lesson in time and swings, not a forecast */
  past: {
    asOf: '2026-12-14',
    amount: 100000,
    target: 1000000,
    rows: [
      { id: 'mcf', name: 'Meezan Cash Fund', kind: 'Shariah money market fund', years: 10, pct: 173.35, perYear: 10.58, sources: [S.finMcf] },
      { id: 'mif', name: 'Meezan Islamic Fund', kind: 'Shariah share fund', years: 10, pct: 157.9, perYear: 9.94, sources: [S.finMif, S.fmrOct] },
      { id: 'mif5', name: 'Meezan Islamic Fund', kind: 'same fund, last 5 years', years: 5, pct: 210.68, perYear: 25.45, sources: [S.finMif] },
      { id: 'etf5', name: 'Meezan Pakistan ETF', kind: 'Shariah index ETF, last 5 years to 30 Nov', years: 5, pct: 201.53, perYear: 24.7, sources: [S.fmrEtf] },
    ],
    lessons: [
      'Over 10 years the low-risk cash fund did slightly better than the share fund.',
      'Over the last 5 years the share fund tripled, more than the cash fund’s 93%.',
      'The difference is timing: the share fund lost 17% in 2017-18 and 24% in 2018-19, then rose 73% in 2023-24.',
      'Over the last 12 months the share fund is down about 4%. Nobody could have picked these years in advance.',
    ],
  },
  /** what today's conditions usually mean; how things tend to work, not a forecast */
  ahead: {
    now: 'SBP kept the policy rate at 12% on 14 Dec 2026. It expects inflation of 9.7% to fall toward 5 to 7% by June 2027, and gave no hint of the next move.',
    lines: [
      { title: 'If inflation falls and SBP cuts rates', text: 'Money market and Sarwa returns fall with it, a few months later. Certificates keep the rate you bought at for their term.' },
      { title: 'Shares usually like lower rates', text: 'Cheaper loans help companies, and savers move from bank profit into shares. Shares rose sharply while SBP cut rates in 2024 and 2025. It can reverse if inflation comes back.' },
      { title: 'Today money still earns above inflation', text: 'At 12% with 9.7% inflation, a fund earning about 10.5% keeps your money ahead of rising prices only slightly.' },
      { title: 'What no one knows', text: 'Which share will jump, and when. A fixed amount every month into an index fund avoids having to guess.' },
    ],
    sources: [S.sbpPr, S.brCpi],
  },
  options: OPTIONS,
  scams: {
    flags: [
      'Promises of guaranteed or risk-free profit, or returns far above the 12% policy rate.',
      'Tips or paid "signals" in Facebook or WhatsApp groups and on social media, even ones using a real broker’s or official’s name.',
      'Apps and websites not licensed by SECP, or ones that copy a real platform’s look.',
      'Small early withdrawals that work, then a blocked account when you ask for more back.',
      'Paying an agent in cash, or into anyone’s account other than the broker’s or fund’s own.',
      'Online forex and quick-profit trading platforms that SECP has not approved.',
    ],
    check: 'Check any broker on the PSX and SECP lists, and call only the number on its official website.',
    sources: [S.secpBrokers, S.secpApps, S.secpOffshore, S.psxGuide, S.psxDos],
  },
  more: [S.sbp, S.fbr],
}
