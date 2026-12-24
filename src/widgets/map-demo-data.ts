import type { MapMarker } from '@/components/map/types'

export const markers: MapMarker[] = [
  {"id":"osm-node-39606803","point":[6.9150847,50.9491514],"name":"Burger King · Ehrenfeldgürtel 5","street":"Ehrenfeldgürtel","houseNumber":"5","postcode":"50823","city":"Köln","district":"Ehrenfeld","hours":["Sun–Thu 10:00–01:00","Fri–Sat 10:00–03:00"],"phone":"+49 221 69055090"},
  {"id":"osm-node-330141660","point":[6.9501126,50.9366296],"name":"Burger King · Schildergasse 114-118","street":"Schildergasse","houseNumber":"114-118","postcode":"50667","city":"Köln","district":"Altstadt-Nord / Neumarktviertel","hours":["Mon–Thu 08:00–22:00","Fri–Sat 08:00–02:00","Sun 10:00–24:00"],"phone":"+49 221 27260300"},
  {"id":"osm-node-504036076","point":[7.0049451,50.962115],"name":"Burger King · Wiener Platz 1","street":"Wiener Platz","houseNumber":"1","postcode":"51065","city":"Köln","district":"Mülheim","hours":["Mon–Sat 08:00–21:00"]},
  {"id":"osm-node-2419064718","point":[6.9398652,50.9389318],"name":"Burger King · Hohenzollernring 38-40","street":"Hohenzollernring","houseNumber":"38-40","postcode":"50672","city":"Köln","district":"Belgisches Viertel / Neustadt-Nord","hours":["Sun–Tue & Thu 11:00–00:30","Wed 11:00–05:00","Fri–Sat 11:00–06:00"],"phone":"+49 221 2584984"},
  {"id":"osm-node-6328301433","point":[6.9984212,50.9385324],"name":"Burger King · Kalker Hauptstraße 55","street":"Kalker Hauptstraße","houseNumber":"55","postcode":"51103","city":"Köln","district":"Kalk","hours":["Mon–Thu 10:00–20:00","Fri–Sat 10:00–21:00"],"phone":"+49 221 88045680"},
  {"id":"osm-way-31026200","point":[7.0342742,50.9677727],"name":"Burger King · Bergisch Gladbacher Straße 415","street":"Bergisch Gladbacher Straße","houseNumber":"415","postcode":"51067","city":"Köln","district":"Holweide","hours":["Mon–Thu 09:00–02:00","Fri–Sat 09:00–04:00","Sun 10:00–02:00"],"phone":"+49 221 67038620"},
  {"id":"osm-way-121712639","point":[7.0176937,50.9498043],"name":"Burger King · Frankfurter Straße 202","street":"Frankfurter Straße","houseNumber":"202","postcode":"51065","city":"Köln","district":"Buchheim","hours":["Sun–Thu 10:00–01:00","Fri–Sat 10:00–02:00"]},
  {"id":"osm-way-131467929","point":[6.9662513,50.891779],"name":"Burger King · Am Verteilerkreis 1","street":"Am Verteilerkreis","houseNumber":"1","postcode":"50968","city":"Köln","district":"Marienburg","hours":["Mon–Thu 10:30–01:00","Fri–Sat 11:30–03:00","Sun 11:00–01:00"]},
  {"id":"osm-way-1036100385","point":[6.9589522,50.9433225],"name":"Burger King · C1-Passage","street":"C1-Passage","postcode":"50667","city":"Köln","district":"Altstadt-Nord / Andreasviertel","hours":["Sun–Wed & public holidays 10:00–22:00","Thu–Sat 10:00–24:00"],"phone":"+49 221 13990038"},
]

export const station: MapMarker = {
  id: 'cologne-hbf',
  point: [6.9583, 50.9430],
  name: 'Cologne Hbf',
  street: 'Trankgasse',
  houseNumber: '11',
  postcode: '50667',
  city: 'Köln',
  district: 'Altstadt-Nord',
}
