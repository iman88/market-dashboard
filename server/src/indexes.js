// Curated index definitions with constituent tickers. Index membership isn't
// exposed by any free data source used here, so component lists are hand
// maintained; the broad-market indexes (S&P 500, Nasdaq 100) list a large-cap
// subset rather than every member (fetching hundreds of individual quotes
// per refresh isn't practical without a paid batch-quote API).

export const INDEXES = {
  dji: {
    symbol: "^DJI",
    name: "Dow Jones Industrial Average",
    region: "us",
    description:
      "A price-weighted index of 30 large, well-established U.S. companies spanning most sectors except transportation and utilities. One of the oldest and most widely cited U.S. market benchmarks.",
    components: [
      "AAPL", "MSFT", "AMZN", "NVDA", "V", "WMT", "JPM", "UNH", "HD", "PG",
      "JNJ", "CRM", "CVX", "KO", "MRK", "CSCO", "MCD", "AXP", "IBM", "DIS",
      "GS", "CAT", "VZ", "HON", "AMGN", "BA", "NKE", "SHW", "TRV", "MMM",
    ],
  },
  spx: {
    symbol: "^GSPC",
    name: "S&P 500",
    region: "us",
    description:
      "A market-cap-weighted index of roughly 500 large U.S. companies across all sectors, widely regarded as the leading gauge of the overall U.S. stock market.",
    componentsNote: "Largest constituents shown, not all 500 members.",
    components: [
      "AAPL", "MSFT", "NVDA", "AMZN", "GOOGL", "GOOG", "META", "BRK-B", "LLY", "AVGO",
      "TSLA", "JPM", "WMT", "V", "XOM", "UNH", "MA", "PG", "JNJ", "HD",
      "COST", "MRK", "ABBV", "CVX", "CRM", "BAC", "KO", "AMD", "PEP", "NFLX",
      "TMO", "LIN", "ADBE", "MCD", "CSCO", "ABT", "WFC", "DIS", "ORCL", "DHR",
      "INTU", "TXN", "PM", "AMAT", "GE", "CAT", "VZ", "IBM", "NOW", "QCOM",
      "UNP", "AMGN", "SPGI", "BKNG", "NEE", "LOW", "HON", "PFE", "RTX", "UPS",
    ],
  },
  ndx: {
    symbol: "^NDX",
    name: "Nasdaq 100",
    region: "us",
    description:
      "A market-cap-weighted index of the 100 largest non-financial companies listed on the Nasdaq exchange, heavily concentrated in technology.",
    componentsNote: "Largest constituents shown, not all 100 members.",
    components: [
      "AAPL", "MSFT", "NVDA", "AMZN", "GOOGL", "GOOG", "META", "AVGO", "TSLA", "COST",
      "NFLX", "AMD", "PEP", "ADBE", "CSCO", "TMUS", "INTC", "CMCSA", "INTU", "QCOM",
      "AMAT", "TXN", "HON", "AMGN", "BKNG", "ISRG", "VRTX", "SBUX", "GILD", "MDLZ",
      "ADP", "REGN", "PANW", "LRCX", "MU", "PYPL", "SNPS", "CDNS", "KLAC", "MELI",
    ],
  },
  ixic: {
    symbol: "^IXIC",
    name: "Nasdaq Composite",
    region: "us",
    description:
      "A market-cap-weighted index of virtually every stock listed on the Nasdaq exchange (~3,000 companies), heavily weighted toward technology given Nasdaq's listing base.",
    componentsNote: "Largest constituents shown, not all ~3,000 members.",
    components: [
      "AAPL", "MSFT", "NVDA", "AMZN", "GOOGL", "GOOG", "META", "AVGO", "TSLA", "COST",
      "NFLX", "AMD", "PEP", "ADBE", "CSCO", "TMUS", "INTC", "CMCSA", "INTU", "QCOM",
      "AMAT", "TXN", "HON", "AMGN", "BKNG", "ISRG", "VRTX", "SBUX", "GILD", "MDLZ",
    ],
  },
  nya: {
    symbol: "^NYA",
    name: "NYSE Composite",
    region: "us",
    description:
      "A market-cap-weighted index of virtually every stock listed on the New York Stock Exchange, spanning all sectors and including many of the largest U.S. companies.",
    componentsNote: "Largest constituents shown, not all NYSE-listed members.",
    components: [
      "BRK-B", "JPM", "XOM", "WMT", "JNJ", "V", "PG", "HD", "BAC", "KO",
      "CVX", "UNH", "MA", "DIS", "GE", "T", "VZ", "PFE", "MRK", "ABBV",
      "CAT", "GS", "MS", "LOW", "HON", "RTX", "SPGI", "IBM", "NOW", "CRM",
    ],
  },
  rut: {
    symbol: "^RUT",
    name: "Russell 2000",
    region: "us",
    description:
      "A market-cap-weighted index of roughly 2,000 small-cap U.S. companies, the standard benchmark for small-cap stock performance.",
    componentsNote:
      "Illustrative small-cap names only, not verified current constituents — unlike this app's other indexes, no free data source exposes real, up-to-date Russell 2000 membership, so treat this list as approximate rather than authoritative.",
    components: [
      "SFM", "FN", "INSM", "FIX", "EXPO", "RBA", "AIT", "SPSC", "ELF", "CRS",
      "ATRO", "GTLS", "KNSL",
    ],
  },
  dax: {
    symbol: "^GDAXI",
    name: "DAX",
    region: "eu",
    description:
      "Germany's blue-chip stock index, tracking the 40 largest and most liquid companies listed on the Frankfurt Stock Exchange.",
    componentsNote: "Largest constituents shown, not all 40 members.",
    components: [
      "SAP.DE", "SIE.DE", "ALV.DE", "DTE.DE", "MBG.DE", "BAS.DE", "BAYN.DE", "BMW.DE",
      "VOW3.DE", "ADS.DE", "MUV2.DE", "IFX.DE", "DBK.DE", "DHL.DE", "RWE.DE", "EOAN.DE",
      "HEN3.DE", "FRE.DE", "HEI.DE", "CON.DE", "MTX.DE", "SY1.DE", "BEI.DE", "VNA.DE",
      "ZAL.DE", "QIA.DE", "SRT3.DE", "1COV.DE", "RHM.DE", "BNR.DE", "ENR.DE", "CBK.DE",
    ],
  },
  cac: {
    symbol: "^FCHI",
    name: "CAC 40",
    region: "eu",
    description:
      "France's benchmark stock index, tracking the 40 largest and most actively traded companies listed on Euronext Paris.",
    componentsNote: "Largest constituents shown, not all 40 members.",
    components: [
      "MC.PA", "OR.PA", "SAN.PA", "AIR.PA", "BNP.PA", "GLE.PA", "DG.PA", "SU.PA",
      "CS.PA", "EL.PA", "RMS.PA", "KER.PA", "TTE.PA", "BN.PA", "CAP.PA", "SGO.PA",
      "ML.PA", "PUB.PA", "ENGI.PA", "VIE.PA", "ACA.PA", "RI.PA", "LR.PA", "WLN.PA",
      "URW.PA", "EDEN.PA", "ORA.PA", "DSY.PA", "HO.PA", "TEP.PA",
    ],
  },
  ukx: {
    symbol: "^FTSE",
    name: "FTSE 100",
    region: "eu",
    description:
      "The UK's leading stock index, tracking the 100 largest companies by market capitalization listed on the London Stock Exchange.",
    componentsNote: "Largest constituents shown, not all 100 members.",
    components: [
      "AZN.L", "SHEL.L", "HSBA.L", "ULVR.L", "BP.L", "DGE.L", "GSK.L", "RIO.L",
      "BATS.L", "REL.L", "NG.L", "LSEG.L", "BA.L", "GLEN.L", "AAL.L", "VOD.L",
      "PRU.L", "CPG.L", "RKT.L", "III.L", "LLOY.L", "BARC.L", "NWG.L", "STAN.L",
      "TSCO.L", "IMB.L", "FLTR.L", "WPP.L", "ANTO.L", "SSE.L",
    ],
  },
  sx5e: {
    symbol: "^STOXX50E",
    name: "Euro Stoxx 50",
    region: "eu",
    description:
      "A pan-European blue-chip index of 50 large companies across the Eurozone, spanning multiple countries and sectors — the region's equivalent of the S&P 500.",
    componentsNote: "Largest constituents shown, not all 50 members.",
    components: [
      "ASML.AS", "SAP.DE", "MC.PA", "SIE.DE", "AIR.PA", "OR.PA", "SAN.PA", "ALV.DE",
      "IBE.MC", "ITX.MC", "ENEL.MI", "ENI.MI", "BAS.DE", "BAYN.DE", "BMW.DE", "ADS.DE",
      "DTE.DE", "INGA.AS", "PHIA.AS", "BNP.PA", "DG.PA", "SU.PA", "CS.PA", "KER.PA",
      "RMS.PA", "VOW3.DE", "MUV2.DE", "STLAM.MI", "AD.AS", "HEIA.AS",
    ],
  },
  ftmib: {
    symbol: "FTSEMIB.MI",
    name: "FTSE MIB",
    region: "eu",
    description:
      "Italy's benchmark stock index, tracking the 40 largest and most liquid companies listed on the Borsa Italiana (Milan exchange).",
    componentsNote: "Largest constituents shown, not all 40 members.",
    components: [
      "ENEL.MI", "ENI.MI", "STLAM.MI", "ISP.MI", "UCG.MI", "G.MI", "RACE.MI", "TIT.MI",
      "PRY.MI", "MB.MI", "TEN.MI", "SRG.MI", "TRN.MI", "REC.MI", "MONC.MI", "CPR.MI",
      "LDO.MI", "BAMI.MI", "AMP.MI", "IG.MI", "NEXI.MI", "BMED.MI", "FBK.MI",
    ],
  },
  ibex: {
    symbol: "^IBEX",
    name: "IBEX 35",
    region: "eu",
    description:
      "Spain's benchmark stock index, tracking the 35 most liquid companies listed on the Bolsa de Madrid.",
    componentsNote: "Largest constituents shown, not all 35 members.",
    components: [
      "IBE.MC", "ITX.MC", "SAN.MC", "BBVA.MC", "TEF.MC", "REP.MC", "AMS.MC", "FER.MC",
      "ACS.MC", "AENA.MC", "CLNX.MC", "NTGY.MC", "MAP.MC", "ELE.MC", "CABK.MC", "SAB.MC",
      "GRF.MC", "RED.MC", "ANA.MC", "ACX.MC",
    ],
  },
  stoxx600: {
    symbol: "^STOXX",
    name: "Stoxx Europe 600",
    region: "eu",
    description:
      "A broad pan-European index of 600 companies across 17 countries, spanning large-, mid-, and small-cap stocks — the widest-coverage European benchmark tracked here.",
    componentsNote: "Largest constituents shown, not all 600 members.",
    components: [
      "ASML.AS", "SAP.DE", "MC.PA", "SIE.DE", "AIR.PA", "OR.PA", "SAN.PA", "ALV.DE",
      "IBE.MC", "ITX.MC", "ENEL.MI", "ENI.MI", "BAS.DE", "BAYN.DE", "BMW.DE", "ADS.DE",
      "AZN.L", "SHEL.L", "HSBA.L", "ULVR.L", "BP.L", "DGE.L", "GSK.L", "RIO.L",
      "SAN.MC", "BBVA.MC", "ISP.MI", "UCG.MI", "RACE.MI",
      "NESN.SW", "NOVN.SW", "RO.SW", "UBSG.SW",
    ],
  },
  nikkei: {
    symbol: "^N225",
    name: "Nikkei 225",
    region: "asia",
    description:
      "Japan's leading stock index, a price-weighted average of 225 large companies listed on the Tokyo Stock Exchange.",
    componentsNote: "A small representative subset shown, not all 225 members.",
    components: [
      "7203.T", "6758.T", "9984.T", "8306.T", "6861.T", "7974.T",
      "9983.T", "8035.T", "7267.T", "6501.T", "4063.T", "9433.T",
    ],
  },
  hangseng: {
    symbol: "^HSI",
    name: "Hang Seng Index",
    region: "asia",
    description:
      "Hong Kong's benchmark stock index, tracking the largest and most liquid companies listed on the Hong Kong Stock Exchange, including major mainland Chinese firms.",
    componentsNote: "A small representative subset shown, not all ~80 members.",
    components: ["0700.HK", "9988.HK", "0005.HK", "1299.HK", "9618.HK", "3690.HK", "1810.HK", "2318.HK"],
  },
  sensex: {
    symbol: "^BSESN",
    name: "BSE Sensex",
    region: "asia",
    description:
      "India's benchmark stock index, tracking 30 large, financially sound companies listed on the Bombay Stock Exchange.",
    componentsNote: "Largest constituents shown, not all 30 members.",
    components: ["RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "INFY.NS", "ICICIBANK.NS"],
  },
  kospi: {
    symbol: "^KS11",
    name: "KOSPI",
    region: "asia",
    description:
      "South Korea's benchmark stock index, tracking companies listed on the Korea Exchange's main board — heavily weighted toward Samsung Electronics and other semiconductor/electronics majors.",
    componentsNote: "Largest constituents shown, not all members.",
    components: ["005930.KS", "000660.KS", "005380.KS", "035420.KS", "207940.KS", "373220.KS", "105560.KS"],
  },
  twii: {
    symbol: "^TWII",
    name: "Taiwan Weighted",
    region: "asia",
    description:
      "Taiwan's benchmark stock index (TAIEX), dominated by TSMC and the island's semiconductor and electronics manufacturing sector.",
    componentsNote: "Largest constituents shown, not all members.",
    components: ["2330.TW", "2317.TW", "2454.TW", "2308.TW", "2881.TW", "2882.TW"],
  },
};

export function getIndex(key) {
  return INDEXES[key] || null;
}
