// SI factors: NIST SP 811 Appendix B.8; derived factors use exact definitions where possible.
export const NIST = 'https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b8';
export const TAIPEI = 'https://w3.land.gov.taipei/calareacnvr/';
export const TAINAN = 'https://dnland.tainan.gov.tw/News_Content.aspx?n=30458&s=7817345';
const u = (id, label, factor, aliases = '', source = NIST) => Object.freeze({id,label,factor,aliases,source});
const lb = 0.45359237, g = 9.80665, ft = 0.3048, inch = 0.0254, gal = 0.003785411784, lbf = lb*g, btu = 1055.05585262;
const c = (id,label,en,base,units,pair,note,negative=false) => Object.freeze({id,label,en,base,units:Object.freeze(units),pair:Object.freeze(pair),note,negative});
export const CATEGORIES = Object.freeze([
 c('pressure','壓力','Pressure','Pa',[u('Pa','Pa',1),u('kPa','kPa',1e3),u('MPa','MPa',1e6),u('bar','bar',1e5),u('psi','psi',lbf/inch**2),u('mmH2O','mmH₂O（約定）',g,'mmH2O mmAq 水柱'),u('inH2O','inH₂O（約定）',g*25.4,'inH2O inWC 水柱'),u('kgfcm2','kgf/cm²',g*1e4,'kgf/cm2'),u('atm','atm',101325)],['mmH2O','Pa'],'只換單位，不改變表壓／絕對壓力／差壓基準。水柱使用約定值；絕對壓力不可為負。',true),
 c('flow','體積流量／風量','Volume flow','m³/s',[u('CFM','CFM',ft**3/60,'ft3/min'),u('CMM','CMM',1/60,'m3/min'),u('CMH','CMH',1/3600,'m3/h'),u('Ls','L/s',.001),u('Lmin','L/min',.001/60),u('GPM','GPM（美制）',gal/60,'US gpm')],['CFM','CMH'],'僅換算相同狀態下的體積流量；不做 SCFM、Nm³/h 或氣體溫壓修正。GPM 採 US liquid gallon。'),
 c('velocity','流速','Velocity','m/s',[u('ms','m/s',1),u('fts','ft/s',ft),u('ftmin','ft/min',ft/60),u('kmh','km/h',1/3.6)],['ms','ftmin'],'允許負值表示指定方向的速度分量；不是速度大小。',true),
 c('cooling','冷凍能力','Cooling capacity','W',[u('RT','RT',12000*btu/3600),u('kW','kW',1000),u('BTUh','BTU(IT)/h',btu/3600,'BTU/h'),u('kcalh','kcal(IT)/h',4186.8/3600,'kcal/h')],['RT','kW'],'此處為熱功率，不是設備電力消耗；RT = 12,000 BTU(IT)/h。'),
 c('temperature','溫度','Temperature','K',[u('C','°C',1,'Celsius 攝氏'),u('F','°F',5/9,'Fahrenheit 華氏'),u('K','K',1,'Kelvin')],['C','F'],'僅實際溫度，不適用溫差；不可低於絕對零度。',true),
 c('length','長度','Length','m',[u('mm','mm',.001),u('cm','cm',.01),u('m','m',1),u('km','km',1000),u('in','in',inch),u('ft','ft',ft)],['in','mm'],'英尺採 international foot，不採 US survey foot。'),
 c('area','面積','Area','m²',[u('mm2','mm²',1e-6,'mm2'),u('cm2','cm²',1e-4,'cm2'),u('m2','m²',1,'m2'),u('ft2','ft²',ft**2,'ft2'),u('ping','坪',400/121,'ping',TAINAN)],['m2','ping'],'坪以 1 m² = 0.3025 坪換算；地政官方頁面顯示值有四捨五入。'),
 c('volume','體積','Volume','m³',[u('m3','m³',1,'m3'),u('cm3','cm³',1e-6,'cm3'),u('L','L',.001),u('mL','mL',1e-6),u('ft3','ft³',ft**3,'ft3'),u('gal','US gal',gal,'gallon 美制加侖')],['m3','L'],'加侖採美制液量，不採英制。'),
 c('mass','質量','Mass','kg',[u('mg','mg',1e-6),u('g','g',.001),u('kg','kg',1),u('t','t',1000,'tonne 公噸'),u('lb','lb',lb),u('oz','oz',lb/16)],['kg','lb'],'t 為公噸；lb、oz 採 avoirdupois 質量。'),
 c('power','功率','Power','W',[u('W','W',1),u('kW','kW',1000),u('MW','MW',1e6),u('hp','hp（機械）',550*ft*lbf,'horsepower 馬力')],['hp','kW'],'hp 採機械馬力，不是公制或電氣馬力。'),
 c('energy','能量','Energy','J',[u('J','J',1),u('kJ','kJ',1000),u('MJ','MJ',1e6),u('Wh','Wh',3600),u('kWh','kWh',3600000),u('BTU','BTU(IT)',btu),u('kcal','kcal(IT)',4186.8)],['kWh','MJ'],'BTU 與 kcal 採 International Table 定義。'),
 c('force','力','Force','N',[u('N','N',1),u('kN','kN',1000),u('kgf','kgf',g),u('lbf','lbf',lbf)],['kgf','N'],'以力的大小換算；kgf 不等於 kg。')
]);
export const DEFAULT_PINNED = Object.freeze(['pressure','flow','velocity','cooling','temperature']);
export const categoryById = id => CATEGORIES.find(c=>c.id===id);
export const unitById = (category,id) => categoryById(category)?.units.find(u=>u.id===id);
