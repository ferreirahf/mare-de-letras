import re,json,itertools
freq={s.split()[0]:i for i,s in enumerate(open('freq')) if s.split()}
d=set()
for line in open('pt_PT.dic'):
 w=re.split(r'[/\s]',line)[0]
 if w in freq and re.fullmatch('[a-záàâãéêíóôõúç]{3,9}',w) and not re.search('CAT=(np|abrev)',line) and w not in "cu puta cona foda caralho foder merda porra pila cagar mijo cabrão cabra idiota buceta sexo pinto pau gozar rabo foda foder pênis pénis droga bosta".split():d.add(w)
words=sorted(d)
print(len(d))
json.dump([w.upper() for w in words],open('app/dist/lexico.json','w'),ensure_ascii=False)
from collections import defaultdict
idx=defaultdict(list)
for i,w in enumerate(words):idx[''.join(sorted(w))].append(i)
groups={}
for n in range(4,10):
 groups[n]=[]
 for k,v in idx.items():
  if len(k)!=n:continue
  sub=sorted(set(i for l in range(3,n+1) for c in itertools.combinations(k,l) for i in idx.get(''.join(c),[])))
  if len(sub)>=2*n-5 and len(sub)>=4:groups[n].append([v[0]]+[i for i in sub if i!=v[0]])
 groups[n].sort(key=lambda row:freq[words[row[0]]])
 print(n,len(groups[n]),[words[row[0]] for row in groups[n][:10]])
json.dump(groups,open('app/dist/grupos.json','w'),separators=(',',':'))
