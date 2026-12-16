/**
 * Short, plain lessons for the Invest tab's "Tip of the day". General knowledge only; any figure
 * here must match a source in invest-guide.ts. Order matters: tip n shows on day n (see tipIndex).
 */
export interface Tip {
  title: string
  text: string
}

export const TIPS: Tip[] = [
  { title: 'What inflation is', text: 'Prices go up over time. Rs 100 today buys less next year. In November 2026 prices were 9.7% higher than a year before.' },
  { title: 'Beat inflation', text: 'Your money must grow faster than prices, or it shrinks in real terms. Cash in a drawer earns 0%.' },
  { title: 'Profit makes profit', text: 'Rs 1,000 at 10% becomes Rs 1,100. Next year the 10% is on Rs 1,100, not Rs 1,000. This is compounding, and time makes it big.' },
  { title: 'Emergency money first', text: 'Keep 3 months of spending somewhere safe before taking risks. Then a surprise bill never forces you to sell at a bad time.' },
  { title: 'Spend less than you earn', text: 'The gap between what comes in and what goes out is the only money you can grow. Track it every month.' },
  { title: 'What tax is', text: "Tax is the government's share of what you earn. It is taken from salary, bank profit, fund profit, dividends and share gains." },
  { title: 'Tax cut at the source', text: 'Withholding tax is cut before money reaches you. Your bank or fund takes it from your profit and sends it to FBR.' },
  { title: 'What a filer is', text: "A filer is on FBR's Active Taxpayers List. Non-filers pay double the tax on bank profit, so filing saves money." },
  { title: 'Becoming a filer', text: "File your income tax return on FBR's IRIS website each year. Filing on time keeps you on the Active Taxpayers List." },
  { title: 'Real return', text: 'Real return is profit minus inflation. 12% profit with 9.7% inflation is only about 2.3% real growth.' },
  { title: 'Risk and return', text: 'Higher possible profit always comes with higher risk. Anyone promising high profit with no risk is not telling the truth.' },
  { title: 'What a mutual fund is', text: "A fund pools many people's money and experts invest it. You own units, and each unit's price (NAV) goes up or down." },
  { title: 'Money market funds', text: 'They lend to the government and banks for short periods. Low risk, daily profit, and you can usually take money out within a few working days.' },
  { title: 'Shariah options', text: 'Shariah funds and accounts avoid interest and businesses like alcohol and gambling. A Shariah board checks them.' },
  { title: 'What a share is', text: 'A share is a small piece of a company. If the company does well, the price can rise and it may pay you a dividend.' },
  { title: 'What a dividend is', text: "Part of a company's profit paid to its shareholders, usually in cash. Tax is cut from it before you get it." },
  { title: 'What a capital gain is', text: 'Profit when you sell something for more than you paid. Tax is cut from it when you sell.' },
  { title: 'Index funds', text: 'An index fund buys many big companies at once, like the KMI-30. One bad company can’t sink you.' },
  { title: "Don't put all eggs in one basket", text: 'Spread money across companies and kinds of investment. When one falls, the others hold you up.' },
  { title: 'Shares swing', text: 'A share fund can fall 20% or more in a year. Only put in money you won’t need for 5 years.' },
  { title: 'Same amount every month', text: 'Invest a fixed amount monthly. When prices are low you get more units. No need to guess the best day.' },
  { title: 'Fees eat profit', text: 'Funds take a yearly fee from the fund, and some charge when you buy. Compare fees before you choose.' },
  { title: 'Expensive debt first', text: 'A credit card or loan can cost more than any fund pays. Paying it off is a sure return.' },
  { title: 'Sahulat account', text: 'Buy shares with your CNIC and a simple form, up to Rs 3 million. One per broker.' },
  { title: 'Check the broker', text: "Use only a broker licensed by SECP and listed on PSX. Pay only into the broker's own account, never a person's." },
  { title: 'No big cash', text: 'Brokers may not take more than Rs 25,000 from you in cash. Pay by bank transfer or cheque.' },
  { title: 'Check every trade', text: 'Your broker must send a contract note within 1 trading day of each trade. Read it and match it to what you asked for.' },
  { title: 'Pension funds cut tax', text: 'Money in a voluntary pension fund (VPS) can earn a tax credit, on up to 20% of your taxable income.' },
  { title: 'National Savings', text: 'Government savings schemes like the Sarwa account and short-term certificates. Low risk, at National Savings centres.' },
  { title: 'Sure-shot tips', text: 'Paid "signals" and sure-shot tips are how scammers earn: from your money, not the market.' },
]

/** which tip shows on `iso`: a new one each day, round and round the list */
export function tipIndex(iso: string, count = TIPS.length): number {
  const [y, m, d] = iso.split('-').map(Number)
  const day = Math.floor(Date.UTC(y, m - 1, d) / 86400000)
  return ((day % count) + count) % count
}
