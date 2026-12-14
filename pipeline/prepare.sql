-- Each PSA row has one geography and one period. Period 0 is a published annual total.
-- Keep the country rows separate from the regions. Do not sum rows of different grains.
WITH paired AS (
 SELECT r, y, p AS q,
 MAX(CASE WHEN metric='prod' AND item='rice' THEN value END) AS rice,
 MAX(CASE WHEN metric='prod' AND item='corn' THEN value END) AS corn,
 MAX(CASE WHEN metric='area' AND item='rice' THEN value END) AS riceHa,
 MAX(CASE WHEN metric='area' AND item='corn' THEN value END) AS cornHa
 FROM records WHERE metric IN ('prod','area') GROUP BY r,y,p
)
SELECT *, ROUND(rice / NULLIF(riceHa,0), 4) AS riceYield,
          ROUND(corn / NULLIF(cornHa,0), 4) AS cornYield
FROM paired WHERE rice IS NOT NULL OR corn IS NOT NULL ORDER BY r,y,q;
