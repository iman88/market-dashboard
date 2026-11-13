// Default seed lists used the first time the app runs (before any user edits)
// and to backfill any new region added after a user already has persisted
// data (see store.js). Symbols use Yahoo's exchange-suffix format (e.g.
// "SAP.DE" for Xetra, "7203.T" for Tokyo). Indexes use Yahoo's
// "^"-prefixed index symbols (e.g. "^GSPC" for S&P 500).
//
// us/eu/asia are geographic regions; fx/rates/futures/crypto/etf are
// asset-class categories rather than regions, but reuse the exact same
// watchlist/movers/news mechanics (all of it is generic over "a bucket of
// Yahoo symbols").

export const DEFAULT_WATCHLISTS = {
  us: [
    "AAPL", "MSFT", "NVDA", "AMZN", "GOOGL", "GOOG", "META", "TSLA", "AVGO", "AMD", "NFLX",
    "JPM", "BAC", "WFC", "GS", "MS", "XOM", "CVX", "WMT", "COST", "KO",
    "PEP", "DIS", "INTC", "CSCO", "ORCL", "CRM", "ADBE", "PYPL", "UBER", "ABNB",
    "COIN", "PLTR", "SOFI", "F", "GM", "BA", "GE", "T", "VZ", "PFE",
    "JNJ", "UNH", "V", "MA", "HD", "NKE", "SBUX", "MCD", "QCOM", "TXN",
    "BRK-B", "LLY", "ABBV", "MRK", "TMO", "LIN", "RTX", "HON", "CAT", "LOW",
    "SPGI", "NOW", "IBM", "AMGN",
    "^GSPC", "^NDX", "^DJI"
  ],
  eu: [
    "ASML.AS", "SAP.DE", "MC.PA", "SIE.DE", "AIR.PA", "OR.PA", "SAN.PA", "ALV.DE",
    "BAS.DE", "BAYN.DE", "DTE.DE", "BMW.DE", "VOW3.DE", "ADS.DE", "IBE.MC", "ITX.MC",
    "ENEL.MI", "ENI.MI", "STLAM.MI", "ASM.AS", "PHIA.AS", "INGA.AS", "HEIA.AS", "AD.AS",
    "KER.PA", "BNP.PA", "GLE.PA", "DG.PA", "SU.PA", "CS.PA", "EL.PA", "RMS.PA", "TTE.PA",
    "NOVO-B.CO", "RHHBY", "NESN.SW", "NOVN.SW", "UBSG.SW",
    "^STOXX50E", "^GDAXI", "^FCHI"
  ],
  asia: [
    "7203.T", "6758.T", "9984.T", "7974.T", "6861.T", "8306.T",
    "005930.KS", "000660.KS", "2330.TW", "2317.TW",
    "0700.HK", "9988.HK", "0005.HK", "1299.HK", "9618.HK", "3690.HK", "1810.HK", "2318.HK",
    "RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "INFY.NS", "ICICIBANK.NS", "BIDU",
    "^N225", "^HSI", "^BSESN", "^KS11", "^TWII"
  ],
  fx: [
    "EURUSD=X", "GBPUSD=X", "USDJPY=X", "USDCHF=X", "AUDUSD=X", "USDCAD=X", "NZDUSD=X", "USDCNY=X",
    "EURGBP=X", "EURJPY=X"
  ],
  rates: [
    "^TNX", "^TYX", "^FVX", "^IRX"
  ],
  futures: [
    "ES=F", "NQ=F", "YM=F", "CL=F", "GC=F", "SI=F", "ZN=F", "NG=F",
    "HG=F", "ZC=F", "6E=F"
  ],
  crypto: [
    "BTC-USD", "ETH-USD", "SOL-USD", "XRP-USD", "ADA-USD", "DOGE-USD", "BNB-USD", "AVAX-USD",
    "DOT-USD", "LINK-USD", "LTC-USD", "MATIC-USD"
  ],
  etf: [
    "SPY", "QQQ", "VOO", "VTI", "DIA", "IWM", "IVV",
    "XLK", "XLF", "XLE", "XLV", "XLY", "XLI", "XLB", "XLU", "XLC", "SMH",
    "EEM", "VEA", "EFA", "IEMG", "VWO", "FXI",
    "GLD", "SLV", "USO", "DBC",
    "AGG", "TLT", "HYG", "LQD", "SHY", "MUB",
    "ARKK", "ARKG", "ICLN",
    "SCHD", "VYM",
    "4GLD.DE", "QDVE.DE", "VUSA.DE", "EUNL.DE", "EXS1.DE"
  ]
};
