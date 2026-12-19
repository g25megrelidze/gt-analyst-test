import json,os,sys
R=sys.argv[1]; OUT=sys.argv[2]; os.makedirs(OUT,exist_ok=True)
L=lambda n: json.load(open(os.path.join(R,n+'.json')))
CAT={'Motor vehicles':'ავტოსატრანსპორტო საშუალებები','Waste containers and bins':'ნარჩენების კონტეინერები','Earth-moving machinery':'მიწის სამუშაო ტექნიკა','Harvesting machinery':'სამკალი ტექნიკა','Tractors':'ტრაქტორები','Parts of farm machinery':'სასოფლო ტექნიკის ნაწილები','Construction machinery':'სამშენებლო ტექნიკა','Ships and boats':'გემები და ნავები','Specialist farm machinery':'სპეციალური სასოფლო ტექნიკა','Mining equipment':'სამთო მოწყობილობა','Soil-working machinery':'ნიადაგის დამამუშავებელი ტექნიკა','Mineral-processing machinery':'მინერალების გადამამუშავებელი ტექნიკა','Vehicle bodies, trailers':'ძარები და მისაბმელები','Sprayers':'შემასხურებლები','Parts of construction machinery':'სამშენებლო ტექნიკის ნაწილები'}
ST={'contract signed':'დასრულებული: ხელშეკრულება გაფორმდა','failed: no bids':'ჩაიშალა: შეთავაზება არ ყოფილა','cancelled':'შეწყვეტილი','failed: ended with a negative result':'ჩაიშალა: უარყოფითი შედეგი','announced':'გამოცხადებული','bids closed':'მიღება დაიხურა','being judged':'შეფასების პროცესში','winner chosen':'გამარჯვებული გამოვლენილია','winner chosen, contract being prepared':'გამარჯვებული გამოვლენილია, ხელშეკრულება მზადდება','bids open':'შეთავაზებების მიღება მიმდინარეობს'}
FAM={'CAR':'მსუბუქი','LCV':'მსუბუქი კომერციული','HCV':'მძიმე სატვირთო','BUS':'ავტობუსი','PSV':'სპეციალური','MUN':'მუნიციპალური','WST':'კონტეინერი','AGR':'სასოფლო','CON':'სამშენებლო','MAR':'საზღვაო','EMR':'სასწრაფო / სახანძრო','OTH':'სხვა','LUB':'ზეთები'}
OST={'won':'მოიგო','lost':'წააგო','disqualified':'დისკვალიფიცირებული','pending':'მოლოდინში','tender cancelled':'ტენდერი შეწყდა','not examined':'არ განხილულა','withdrew':'გაიწვია'}
typeL=lambda c: f"{c} · {FAM.get(c.split('-')[0],'')}".strip(' ·') if c else 'ტიპი განუსაზღვრელია'
GT='200119923'
gtn=lambda n,c: (n+' (GT Group)') if c==GT and n else n
def w(n,o): json.dump(o,open(os.path.join(OUT,n+'.json'),'w'),ensure_ascii=False,separators=(',',':'))
T=L('tenders')
for t in T:
    t['category_en']=t['category_name']; t['category']=CAT.get(t['category_name'],t['category_name'] or 'სხვა'); t['type']=typeL(t['type']); t['status']=ST.get(t['status'],t['status'])
    t['winner']=gtn(t['winner'],t['winner_code'])
w('tenders',T)
O=L('offers')
for o in O:
    o['company']=gtn(o['company'],o['company_code']); o['status_ka']=OST.get(o['status'],o['status'])
w('offers',O)
S=L('stage_sheet')
for s in S: s['category']=CAT.get(s['category_name'],s['category_name']); s['type']=typeL(s['type'])
w('stage_sheet',S)
K=L('contracts')
for k in K: k['supplier']=gtn(k['supplier'],k['supplier_code'])
w('contracts',K)
P=L('plans_research')
for p in P: p['money_gel']=p.get('money_gel_read')
w('plans_research',P)
C=L('companies')
for c in C: c['name']=gtn(c['name'],c['code'])
w('companies',C)
G=L('geostat_summary')
for g in G: g['hs']=g['hs_heading']; g['name']=g['name'].strip()
w('geostat_summary',G)
for n in ['news','cross_check','police_summary','manifest']: w(n,L(n))
print(sorted(os.listdir(OUT)))
