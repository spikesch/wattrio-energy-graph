# Changelog

## 0.3.1 – 2026-12-19

**Deutsch**
- Farbwelt Wattrio: Netzbezug-Balken in Glasoptik, wie in der SmartFlow Preisampel (Neon bleibt bei den hohlen Balken)

**English**
- Wattrio theme: grid import bars in a glass look, as in SmartFlow Preisampel (Neon keeps the hollow bars)

## 0.3.0 – 2026-12-09

**Deutsch**
- Zurückblättern zeigt jetzt genau den gewählten Tag von 0 bis 24 Uhr; die aktuelle Ansicht bleibt bei 24 Stunden zurück und allen bekannten Preisen nach vorn
- Behoben: in früheren Tagen erschien am rechten Rand ein Balken für die laufende Stunde

**English**
- Paging back now shows exactly the selected day from midnight to midnight; the live view keeps 24 hours back and all known prices ahead
- Fixed: earlier days showed a bar for the current hour at the right edge

## 0.2.9 – 2026-12-09

**Deutsch**
- Tippen unten auf die Balken (auch daneben in derselben Stunde) öffnet Kauf und Verbraucher der Stunde; weiter oben zeigt es nur die Werte wie beim Darüberfahren mit der Maus
- Tippen außerhalb des Grafen blendet diese Werte wieder aus; das Wertefenster bleibt innerhalb des Grafen

**English**
- Tapping low on the bars (anywhere in that hour) opens the hour's purchase and consumers; higher up it only shows the values as on mouse hover
- Tapping outside the graph hides those values again; the value box stays inside the graph

## 0.2.8 – 2026-12-09

**Deutsch**
- Billigste Zeit: die beste Preisperiode von Tibber Prices erscheint als grünes Band über die ganze Höhe, wie in der bisherigen Preiskarte
- Handy: Tippen irgendwo in die Spalte einer Stunde öffnet ihre Details; die schmalen Balken muss man nicht mehr treffen
- Hochformat: rechts ist nur noch Platz für die Prozent-Achse; die Werte an der Jetzt-Linie weichen nach links aus, wenn rechts kein Platz ist

**English**
- Cheapest time: Tibber Prices' best price period is shown as a full-height green band, as in the previous price card
- Phones: tapping anywhere in an hour's column opens its details; no need to hit the narrow bars
- Portrait: the right margin only holds the percent axis; the values at the now line move to the left when there is no room on the right

## 0.2.7 – 2026-12-08

**Deutsch**
- Zurückblättern: mit ‹ und › neben dem Titel tageweise in die Vergangenheit, „heute“ springt zurück zur aktuellen Ansicht
- Ältere Preise kommen bei Tibber Prices über den Dienst `get_price`, sonst aus dem Verlauf des Preis-Sensors

**English**
- Paging: ‹ and › next to the title go back day by day, "heute" returns to the live view
- Older prices come from Tibber Prices' `get_price` service, otherwise from the price sensor's history

## 0.2.6 – 2026-12-08

**Deutsch**
- Netzbezug-Balken zeigen ihren Wert (kWh) jetzt immer: schmale Balken senkrecht darüber, breite waagerecht wie bisher
- Balkenwerte liegen über PV-Fläche und Akkulinien und werden nicht mehr verdeckt

**English**
- Grid import bars now always show their value (kWh): vertically above narrow bars, horizontally on wide ones as before
- Bar values sit above the PV area and battery lines and are no longer hidden

## 0.2.5 – 2026-12-08

**Deutsch**
- Titel in Glasbuchstaben eine Stufe kleiner, passend zum Schriftzug „Wattrio Energiefluss“

**English**
- Glass-letter title one step smaller, matching the "Wattrio Energiefluss" wordmark

## 0.2.4 – 2026-12-08

**Deutsch**
- Standardtitel ist jetzt „Wattrio Energie & Preise“ (eigener Titel weiter über `title`)

**English**
- Default title is now "Wattrio Energie & Preise" (own title still via `title`)

## 0.2.3 – 2026-12-08

**Deutsch**
- Fünf Akkus mit fünf eigenen Farben (neu: Orange), keine Farbe wiederholt sich mehr
- Der Tagesname am rechten Rand entfällt, wenn er die Prozent-Achse treffen würde
- Bilder in der README (erfundene Beispieldaten), HACS-Prüfung als GitHub Action

**English**
- Five batteries get five colours of their own (new: orange), no colour repeats
- The day name at the right edge is left out when it would hit the percent axis
- Screenshots in the README (made-up data), HACS validation as a GitHub Action

## 0.2.2 – 2026-12-08

**Deutsch**
- Farbwelt `wattrio`: Der Titel steht in Glasbuchstaben wie der Wattrio-Schriftzug und wächst mit der Kartenbreite
- Wattrio Energiefluss ab 0.8.2 zeigt die Karte auf seiner eigenen Seite unter dem Energiefluss, sobald sie als Dashboard-Ressource installiert ist

**English**
- Theme `wattrio`: the title is set in glass letters like the Wattrio wordmark and grows with the card's width
- Wattrio Energiefluss 0.8.2 and later shows the card on its own page below the energy flow once it is installed as a dashboard resource

## 0.2.1 – 2026-12-08

**Deutsch**
- Lädt schneller: PV kommt als 5-Minuten-Mittel aus der Langzeitstatistik statt als tausende Einzelwerte aus dem Verlauf (Rückfall auf den Verlauf, wenn der Sensor keine Statistik hat)
- Die Quellen (Wattrio, Tibber Prices) werden nur beim ersten Laden ermittelt, nicht bei jeder Aktualisierung
- Ladezeiten je Abfrage stehen in der Browser-Konsole (Stufe „Debug“)

**English**
- Loads faster: PV comes as 5-minute means from long-term statistics instead of thousands of single values from history (falls back to history if the sensor has no statistics)
- Sources (Wattrio, Tibber Prices) are looked up on the first load only, not on every refresh
- Load times per query are logged to the browser console (level "debug")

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
