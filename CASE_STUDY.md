# Why Philippine rice and corn output rose in 2025

Both crops produced more in 2025. **Rice farmers harvested more land. Corn farmers harvested less land but produced more per hectare.** The distinction matters when deciding whether to investigate changes in planted area or growing conditions.

![SAKA overview with quarterly production, a regional map and farmgate prices](docs/overview.png)

## What changed

The Philippines produced 19.67 million tonnes of palay and 8.32 million tonnes of corn in 2025. The two crops added about 768,000 tonnes compared with 2024.

| National measure | Rice (palay) | Corn |
|---|---:|---:|
| 2024 production, tonnes | 19,087,135.43 | 8,138,177.93 |
| 2025 production, tonnes | 19,674,389.99 | 8,318,911.75 |
| Change | +3.08% | +2.22% |
| Change in harvested hectares | +102,963.17 | −17,385.37 |
| Output change from area, tonnes | +423,010 | −57,596 |
| Output change from yield, tonnes | +164,244 | +238,330 |

For palay, the area change accounts for about 72% of the increase. For corn, applying the previous year's yield to the smaller harvested area would have reduced production by roughly 57,600 tonnes. Higher yield more than offset that decrease.

A regional analyst could next examine where corn yield improved and whether those improvements lasted across multiple seasons. SAKA separates national and regional totals and flags changes to reporting boundaries. This comparison alone cannot explain why yield improved.

## Can last year's harvest predict the next one?

The app tests ridge regression one quarter at a time against the same quarter a year earlier. Across the 20 national rice tests ending in 2026 Q3, the seasonal baseline missed by 209,645 tonnes on average. Regression missed by 215,171 tonnes. The baseline also had a smaller mean absolute error for corn.

**Keep the seasonal estimate as a benchmark for planning.** The model had a smaller root mean squared error for rice, so the choice depends on how much unusually large misses cost. For dry palay prices, the regression slightly improved monthly mean absolute error over carrying the last price forward, from ₱0.85 to ₱0.79 per kg. These results may change as PSA revises data.

## Reproduce the comparison

1. Open Overview, choose Rice & corn, All regions and 2025. Select Export report and download the Excel workbook.
2. In Annual harvests, compare the Philippines rows for 2024 and 2025. Divide unrounded production by harvested hectares for each year.
3. Multiply the change in hectares by 2024 yield. Then multiply the change in yield by 2025 hectares. The two effects sum to the volume change before rounding. This convention assigns the interaction to yield.
4. Check the Harvest change sheet or run `python pipeline/case_study.py` with the included snapshot. Use Forecasts to inspect the prediction errors.

This analysis uses the December 14, 2026 extract of [PSA production](https://openstat.psa.gov.ph/PXWeb/pxweb/en/DB/DB__2E__CS/0012E4EVCP0.px/), [harvested area](https://openstat.psa.gov.ph/PXWeb/pxweb/en/DB/DB__2E__CS/0022E4EAHC0.px/) and [farmgate prices](https://openstat.psa.gov.ph/PXWeb/pxweb/en/DB/DB__2M__NFG/0032M4AFN01.px/). The forecast tests use revised historical data. Recent quarters may be preliminary. Harvested area counts repeat harvests, so it can exceed the physical area farmed.
