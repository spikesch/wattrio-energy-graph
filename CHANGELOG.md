# Changelog

## 0.2.0 – 2026-12-08

**Deutsch**
- Klick auf einen Bezugsbalken geht jetzt vom Kauf aus: gekaufte Energie, ungefähre Kosten in 5-Minuten-Schritten mit dem jeweils gültigen Preis, und wohin der Kauf ging (ins Haus, in die Akkus je Akku, nicht zuordenbar)
- Darunter der Verbrauch im Haus je Verbraucher, egal ob aus Netz, PV oder Akku
- Hinweis bei den Kosten: ungefähre Werte, keine Abrechnung, nicht als Nachweis gegenüber dem Energieversorger

**English**
- Clicking a grid-import bar now starts from the purchase: energy bought, approximate cost in 5-minute steps at the price then valid, and where it went (house, each battery, unassigned)
- Below that, house consumption per consumer, whether from grid, PV or battery
- Cost note: approximate values, not a bill, not valid as proof towards the energy supplier

## 0.1.0 – 2026-12-08

**Deutsch**
- Erste Version: Strompreis nach Preisstufe, Akkustände, Netzbezug je Stunde (hohle Balken) und PV in einem Grafen, aktuelle Werte an der Jetzt-Linie
- Übernimmt Akkus, PV, Netzbezug und Strompreis automatisch aus Wattrio Energiefluss; ohne Wattrio Sensoren im Karteneditor eintragen
- Preisquellen: Tibber Prices (mit Preisstufe), Tibber, Nordpool, beliebiger Preis-Sensor
- Klick auf einen Bezugsbalken: Verbraucher dieser Stunde mit kWh, Hausverbrauch und „nicht erfasst“; die in die Akkus geladene Energie steht getrennt darunter und zählt nicht zum Hausverbrauch
- Farbwelten `wattrio` und `neon`

**English**
- First release: price by level, battery SoC, hourly grid import (hollow bars) and PV in one graph, current values at the "now" line
- Takes batteries, PV, grid import and price from Wattrio Energiefluss automatically; without Wattrio set the sensors in the card editor
- Price sources: Tibber Prices (with levels), Tibber, Nordpool, any price sensor
- Click a grid-import bar: consumers of that hour in kWh, house consumption and unmeasured rest; energy charged into the batteries is listed separately and not counted as consumption
- Themes `wattrio` and `neon`
