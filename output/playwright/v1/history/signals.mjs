const r=await fetch('https://www.jutland1916.com/signals_timeline/signals_json_final_1916-05-31.json')
const {events}=await r.json()
console.log(events.length)
const ids=new Set([277,279,297,305,348,403,404,413,426,497,499,504,511,515,518,626,627,628,634,640,657,664,670,675,680,685,978,1055,1082,1710,1724,1738,1741,1744,1749,1751,1783,1804,1816,1832,1840,1847,1853,1859,1860,1861,1862,1872,1876,1881,1898,1899,1900,1923,1924,1926,1933,1937,1938])
for(const v of events){const id=+v.id.split('-').at(-1);if(ids.has(id)||(id>=989&&id<1014))console.log(id,v.start.slice(11,16),v.title,v.description.split('<br')[0].slice(0,200))}
